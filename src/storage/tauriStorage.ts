import type { AppState } from '../types'
import { SCHEMA_VERSION, loadAndMigrate, type LoadResult, type StorageAdapter } from './adapter'

export const STATE_FILE_NAME = 'blockhabit.json'
const BACKUP_PREFIX = 'blockhabit-backup-'
const BACKUP_KEEP = 5

/** 临时文件序号：并发写时保证每笔写各用各的 tmp，避免互相截断 */
let tmpSeq = 0

async function resolveStatePaths(): Promise<{ dir: string; path: string }> {
  const { appDataDir, join } = await import('@tauri-apps/api/path')
  const dir = await appDataDir()
  return { dir, path: await join(dir, STATE_FILE_NAME) }
}

/** Tauri 桌面端：状态存 appDataDir/blockhabit.json，损坏时备份后重置 */
export function createTauriStorageAdapter(): StorageAdapter {
  let recoveryFile: { sequence: number; path: string } | undefined
  let paths: ReturnType<typeof resolveStatePaths> | undefined
  let directoryReady: Promise<void> | undefined

  function statePaths() {
    return (paths ??= resolveStatePaths().catch((error) => {
      paths = undefined
      throw error
    }))
  }

  return {
    async load(): Promise<LoadResult> {
      const { exists, readTextFile } = await import('@tauri-apps/plugin-fs')
      let path: string
      try {
        path = (await statePaths()).path
      } catch (e) {
        return { state: null, loadFailed: true, detail: String(e) }
      }
      let present: boolean
      try {
        present = await exists(path)
      } catch (e) {
        // 连「文件是否存在」都问不出来（权限/路径问题）：按读取失败处理
        return { state: null, loadFailed: true, detail: String(e) }
      }
      if (!present) return { state: null }

      let raw: string
      try {
        raw = await readTextFile(path)
      } catch (e) {
        // 文件存在但读不出来（被占用 / 权限 / IO 错误）：绝不能当成「没有存档」
        return { state: null, loadFailed: true, detail: String(e) }
      }

      let parsed: unknown
      try {
        parsed = JSON.parse(raw)
      } catch {
        return backupCorrupt(path, raw)
      }
      try {
        const migrated = loadAndMigrate(parsed)
        if (migrated.state || migrated.needsUpgrade || migrated.loadFailed) return migrated
        return backupCorrupt(path, raw)
      } catch (e) {
        // 迁移异常时尝试备份，并挂起持久化以保护原件。
        await backupCorrupt(path, raw)
        return { state: null, loadFailed: true, detail: String(e) }
      }
    },

    async save(state: AppState): Promise<void> {
      // Platform-specific Tauri plugin: dynamically imported to avoid crashing in browser / web environments
      const { mkdir, writeTextFile, rename } = await import('@tauri-apps/plugin-fs')
      const { dir, path } = await statePaths()
      const prepared = (directoryReady ??= mkdir(dir, { recursive: true }).catch((error) => {
        directoryReady = undefined
        throw error
      }))
      await prepared
      // 唯一临时文件名：并发写时两笔写不会共用同一个 tmp 互相截断
      const sequence = ++tmpSeq
      const tmpPath = `${path}.${sequence}.tmp`
      const json = JSON.stringify(state)
      // 先写入临时文件，再原子重命名替换，防止进程中断或系统断电导致主存档被截断或损毁
      try {
        await writeTextFile(tmpPath, json)
      } catch (error) {
        // 运行中目录可能被移除，下一次保存重新准备目录。
        if (directoryReady === prepared) directoryReady = undefined
        throw error
      }
      try {
        await rename(tmpPath, path)
      } catch (err) {
        // 保留序号最新的完整临时文件供恢复。先写完新快照，再清理本次会话中被替代的旧快照。
        const previous = recoveryFile
        if (previous && previous.sequence > sequence) {
          await removeObsoleteTemp(tmpPath)
        } else {
          recoveryFile = { sequence, path: tmpPath }
          if (previous) await removeObsoleteTemp(previous.path)
        }
        throw err
      }
      if (recoveryFile && recoveryFile.sequence < sequence) {
        const obsolete = recoveryFile.path
        recoveryFile = undefined
        await removeObsoleteTemp(obsolete)
      }
    },

    async backup(state: AppState): Promise<void> {
      const { mkdir, writeTextFile, readDir, remove } = await import('@tauri-apps/plugin-fs')
      const { join } = await import('@tauri-apps/api/path')
      const { dir } = await statePaths()
      const stamp = new Date().toISOString().replace(/[:.]/g, '-')
      const name = `${BACKUP_PREFIX}${stamp}.json`
      await mkdir(dir, { recursive: true })
      await writeTextFile(await join(dir, name), JSON.stringify(state))
      // 清理旧副本只在写入成功后进行。即使时钟回拨也保留本次快照。
      try {
        const entries = await readDir(dir)
        const names = entries
          .map((e) => e.name)
          .filter(
            (n): n is string => typeof n === 'string' && n.startsWith(BACKUP_PREFIX) && n !== name
          )
          .sort()
        while (names.length >= BACKUP_KEEP) {
          const oldest = names.shift()
          if (oldest) await remove(await join(dir, oldest))
        }
      } catch {
        // 已完成快照，下次备份再清理多余的旧副本。
      }
    }
  }
}

async function removeObsoleteTemp(path: string): Promise<void> {
  try {
    const { remove } = await import('@tauri-apps/plugin-fs')
    await remove(path)
  } catch {
    // 暂存清理是尽力操作，保留主档替换的原始结果。
  }
}

async function backupCorrupt(path: string, raw: string): Promise<LoadResult> {
  try {
    const { writeTextFile } = await import('@tauri-apps/plugin-fs')
    await writeTextFile(`${path}.corrupt-backup`, raw)
    return { state: null, corruptRecovered: true }
  } catch (error) {
    return { state: null, loadFailed: true, detail: String(error) }
  }
}

export { SCHEMA_VERSION }
