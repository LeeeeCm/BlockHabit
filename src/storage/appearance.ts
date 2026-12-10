import { normalizeAppearance } from '../platform/appearance'
import { isTauriRuntime } from '../platform/runtime'
import { isFutureContentVersionState, isRecord, SCHEMA_VERSION, STATE_KEY } from './adapter'
import { STATE_FILE_NAME } from './tauriStorage'

/** 从兼容存档读取托盘所需的外观字段，不执行迁移、清洗或恢复写入。 */
export async function loadSavedAppearance(): Promise<ReturnType<
  typeof normalizeAppearance
> | null> {
  try {
    let raw: string | null
    if (isTauriRuntime()) {
      const { readTextFile, BaseDirectory } = await import('@tauri-apps/plugin-fs')
      raw = await readTextFile(STATE_FILE_NAME, { baseDir: BaseDirectory.AppData })
    } else {
      raw = localStorage.getItem(STATE_KEY)
    }
    if (!raw) return null
    const archive: unknown = JSON.parse(raw)
    if (
      !isRecord(archive) ||
      !isRecord(archive.settings) ||
      !Array.isArray(archive.completedBlueprintIds) ||
      (typeof archive.schemaVersion === 'number' &&
        Number.isInteger(archive.schemaVersion) &&
        archive.schemaVersion > SCHEMA_VERSION) ||
      isFutureContentVersionState(archive)
    ) {
      return null
    }
    return normalizeAppearance(archive.settings.theme, archive.settings.language)
  } catch {
    return null
  }
}
