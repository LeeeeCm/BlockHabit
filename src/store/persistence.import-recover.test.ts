import { describe, it, expect, vi } from 'vitest'
import { initPersistence, useAppStore } from './appStore'
import type { StorageAdapter } from '../storage/adapter'

/**
 * D-20261130-142：读档失败后持久化挂起，用户导入备份必须能恢复保存，
 * 否则 UI 提示导入成功、重启却丢失。独立文件：initPersistence 是模块级单例。
 */
describe('import recovery after load failure', () => {
  it('成功导入后安装保存并立即落盘', async () => {
    const saveSpy = vi.fn((_state: unknown) => Promise.resolve())
    const adapter: StorageAdapter = {
      load: async () => ({ state: null, loadFailed: true, detail: 'EBUSY' }),
      save: saveSpy
    }
    await initPersistence(adapter)
    useAppStore.setState({ hydrated: true })

    expect(useAppStore.getState().importData('{')).toBe(false)
    useAppStore.setState({ hydrated: true })
    await new Promise((resolve) => setTimeout(resolve, 200))
    expect(saveSpy).not.toHaveBeenCalled()
    expect(useAppStore.getState().loadFailed).toBe(true)

    const archive = JSON.stringify({
      schemaVersion: 2,
      habits: [
        {
          id: 'h-imported',
          name: '导入恢复',
          frequency: { type: 'daily' },
          createdAt: '2026-01-01T00:00:00.000Z'
        }
      ],
      checkIns: [],
      builds: [],
      activeBlueprintId: 'plant',
      completedBlueprintIds: [],
      settings: { theme: 'light', language: 'zh' },
      dayClaims: []
    })

    expect(useAppStore.getState().importData(archive)).toBe(true)
    await new Promise((r) => setTimeout(r, 50))

    expect(saveSpy).toHaveBeenCalledTimes(1)
    const saved = saveSpy.mock.calls[0][0] as { habits: Array<{ id: string }> }
    expect(saved.habits.find((h) => h.id === 'h-imported')).toBeTruthy()
    expect(useAppStore.getState().loadFailed).toBe(false)
  })
})
