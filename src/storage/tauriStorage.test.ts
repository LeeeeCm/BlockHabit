import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@tauri-apps/plugin-fs', () => ({
  exists: vi.fn(),
  readTextFile: vi.fn(),
  writeTextFile: vi.fn(),
  rename: vi.fn(),
  remove: vi.fn(),
  mkdir: vi.fn(),
  readDir: vi.fn()
}))
vi.mock('@tauri-apps/api/path', () => ({
  appDataDir: vi.fn(async () => 'C:/appdata'),
  join: vi.fn(async (...parts: string[]) => parts.join('/'))
}))

import * as fsPlugin from '@tauri-apps/plugin-fs'
import * as pathApi from '@tauri-apps/api/path'
import { createTauriStorageAdapter } from './tauriStorage'

const exists = vi.mocked(fsPlugin.exists)
const readTextFile = vi.mocked(fsPlugin.readTextFile)
const writeTextFile = vi.mocked(fsPlugin.writeTextFile)
const rename = vi.mocked(fsPlugin.rename)

const MAIN = 'C:/appdata/blockhabit.json'

function validArchive() {
  return JSON.stringify({
    schemaVersion: 2,
    habits: [],
    checkIns: [],
    builds: [],
    activeBlueprintId: 'plant',
    completedBlueprintIds: [],
    settings: { theme: 'light', language: 'zh' }
  })
}

function adapterState() {
  return JSON.parse(validArchive())
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(fsPlugin.mkdir).mockResolvedValue(undefined)
  exists.mockResolvedValue(true)
  readTextFile.mockResolvedValue(validArchive())
  writeTextFile.mockResolvedValue(undefined)
  rename.mockResolvedValue(undefined)
})

describe('tauriStorage.load', () => {
  it('桌面启动遇到退役的 v1 档时挂起持久化并保护原件', async () => {
    readTextFile.mockResolvedValue(JSON.stringify({ ...adapterState(), schemaVersion: 1 }))
    const result = await createTauriStorageAdapter().load()
    expect(result).toMatchObject({ state: null, loadFailed: true })
    expect(writeTextFile).not.toHaveBeenCalled()
    expect(rename).not.toHaveBeenCalled()
  })

  it('文件不存在 → 无存档，且不算读取失败', async () => {
    exists.mockResolvedValue(false)
    const res = await createTauriStorageAdapter().load()
    expect(res.state).toBeNull()
    expect(res.loadFailed).toBeFalsy()
  })

  it('文件存在但读取失败（被占用/权限）→ loadFailed，而不是"没有存档"', async () => {
    readTextFile.mockRejectedValue(new Error('EBUSY: resource busy'))
    const res = await createTauriStorageAdapter().load()
    expect(res.state).toBeNull()
    expect(res.loadFailed).toBe(true)
    expect(res.detail).toContain('EBUSY')
  })

  it('exists 自身抛错 → loadFailed', async () => {
    exists.mockRejectedValue(new Error('EACCES'))
    const res = await createTauriStorageAdapter().load()
    expect(res.loadFailed).toBe(true)
  })

  it('JSON 损坏 → 备份原文后返回无存档（不标记读取失败，但标记 corruptRecovered）', async () => {
    readTextFile.mockResolvedValue('{ not json')
    const res = await createTauriStorageAdapter().load()
    expect(res.state).toBeNull()
    expect(res.loadFailed).toBeFalsy()
    expect(res.corruptRecovered).toBe(true)
    expect(writeTextFile).toHaveBeenCalledWith(`${MAIN}.corrupt-backup`, '{ not json')
  })

  it('正常档 → 返回迁移后的状态', async () => {
    const res = await createTauriStorageAdapter().load()
    expect(res.state).not.toBeNull()
    expect(res.state?.activeBlueprintId).toBe('plant')
    expect(res.loadFailed).toBeFalsy()
  })

  it.each(['{ damaged JSON', 'null'])(
    'flags load failure when the raw backup cannot be written (%s)',
    async (raw) => {
      readTextFile.mockResolvedValue(raw)
      writeTextFile.mockRejectedValueOnce(new Error('disk full'))
      const loaded = await createTauriStorageAdapter().load()
      expect(loaded).toMatchObject({ state: null, loadFailed: true })
      expect(loaded.corruptRecovered).toBeUndefined()
      expect(writeTextFile).toHaveBeenCalledWith(`${MAIN}.corrupt-backup`, raw)
    }
  )
})

describe('tauriStorage.save', () => {
  it('先写唯一 tmp 再原子 rename', async () => {
    await createTauriStorageAdapter().save(adapterState())
    const written = writeTextFile.mock.calls.map((c) => c[0] as string)
    expect(written).toHaveLength(1)
    expect(written[0]).toMatch(/blockhabit\.json\.\d+\.tmp$/)
    expect(rename).toHaveBeenCalledWith(written[0], MAIN)
  })

  it('并发写使用不同的 tmp 名，互不覆盖', async () => {
    const adapter = createTauriStorageAdapter()
    await adapter.save(adapterState())
    await adapter.save(adapterState())
    const written = writeTextFile.mock.calls.map((c) => c[0] as string)
    expect(written).toHaveLength(2)
    expect(written[0]).not.toBe(written[1])
  })

  it('shares the resolved path and one successful mkdir across saves', async () => {
    const adapter = createTauriStorageAdapter()
    await adapter.save(adapterState())
    await adapter.save(adapterState())
    await adapter.save(adapterState())

    expect.soft(pathApi.appDataDir).toHaveBeenCalledTimes(1)
    expect.soft(pathApi.join).toHaveBeenCalledTimes(1)
    expect.soft(fsPlugin.mkdir).toHaveBeenCalledTimes(1)
    expect(writeTextFile).toHaveBeenCalledTimes(3)
    expect(rename).toHaveBeenCalledTimes(3)
    const unique = new Set(writeTextFile.mock.calls.map(([path]) => path))
    expect(unique.size).toBe(3)
  })

  it('prepares the directory again after a temporary write fails', async () => {
    const adapter = createTauriStorageAdapter()
    await adapter.save(adapterState())
    writeTextFile.mockRejectedValueOnce(new Error('directory removed'))
    await expect(adapter.save(adapterState())).rejects.toThrow('directory removed')
    await adapter.save(adapterState())

    expect(fsPlugin.mkdir).toHaveBeenCalledTimes(2)
    expect(rename).toHaveBeenCalledTimes(2)
  })

  it('rename 失败时抛出，且绝不回退直接覆盖主档', async () => {
    rename.mockRejectedValue(new Error('EPERM'))
    await expect(createTauriStorageAdapter().save(adapterState())).rejects.toThrow('EPERM')
    const written = writeTextFile.mock.calls.map((c) => c[0] as string)
    // 只有 tmp 写入，没有任何一次直写主档（非原子写会产生半截 JSON）
    expect(written.every((p) => p !== MAIN)).toBe(true)
  })

  it('连续替换失败时保留最新的完整快照，成功替换后清理该快照', async () => {
    const remove = vi.mocked(fsPlugin.remove).mockResolvedValue(undefined)
    rename
      .mockRejectedValueOnce(new Error('first EPERM'))
      .mockRejectedValueOnce(new Error('second EPERM'))
    const adapter = createTauriStorageAdapter()
    await expect(adapter.save(adapterState())).rejects.toThrow('first EPERM')
    expect(remove).not.toHaveBeenCalled()

    await expect(adapter.save(adapterState())).rejects.toThrow('second EPERM')
    const [first, second] = writeTextFile.mock.calls.map(([path]) => path)
    expect(remove.mock.calls.map(([path]) => path)).toEqual([first])

    await adapter.save(adapterState())
    expect(remove.mock.calls.map(([path]) => path)).toEqual([first, second])
  })
})

describe('覆盖前自动快照', () => {
  it('只拒绝快照写入时拒绝继续，且不清理旧备份', async () => {
    writeTextFile.mockRejectedValueOnce(new Error('ENOSPC'))
    await expect(createTauriStorageAdapter().backup!(adapterState())).rejects.toThrow('ENOSPC')
    expect(writeTextFile.mock.calls[0][0]).toContain('/blockhabit-backup-')
    expect(fsPlugin.readDir).not.toHaveBeenCalled()
    expect(fsPlugin.remove).not.toHaveBeenCalled()
  })
  it('快照已写成时，清理列表不可读不影响快照成功', async () => {
    vi.mocked(fsPlugin.readDir).mockRejectedValueOnce(new Error('list'))
    await expect(createTauriStorageAdapter().backup!(adapterState())).resolves.toBeUndefined()
    expect(writeTextFile).toHaveBeenCalledWith(
      expect.stringContaining('/blockhabit-backup-'),
      validArchive()
    )
  })
  it('系统时钟回拨时仍保留刚生成的快照', async () => {
    const future = Array.from({ length: 5 }, (_, i) => ({
      name: 'blockhabit-backup-2999-01-0' + (i + 1) + 'T00-00-00-000Z.json',
      isFile: true,
      isSymlink: false,
      isDirectory: false
    }))
    vi.mocked(fsPlugin.readDir).mockImplementationOnce(async () => [
      ...future,
      { ...future[0], name: String(writeTextFile.mock.calls[0][0]).split('/').pop()! }
    ])
    await createTauriStorageAdapter().backup!(adapterState())
    expect(fsPlugin.remove).toHaveBeenCalledWith('C:/appdata/' + future[0].name)
  })
})
