import { expect, it, vi } from 'vitest'
import { forceFlush, initPersistence, persistenceReady, useAppStore } from './appStore'
import type { StorageAdapter } from '../storage/adapter'

it('suspends persistence and allows import recovery when adapter.load rejects', async () => {
  const save = vi.fn<StorageAdapter['save']>(async () => {})
  const adapter: StorageAdapter = {
    async load() {
      throw new Error('archive read unavailable')
    },
    save
  }
  const previousArchive = useAppStore.getState().exportData()

  await expect(initPersistence(adapter)).resolves.toBeUndefined()
  await persistenceReady
  expect(useAppStore.getState()).toMatchObject({ hydrated: true, loadFailed: true })

  useAppStore.getState().addHabit('unsaved preview', { type: 'daily' })
  await forceFlush()
  expect(save).not.toHaveBeenCalled()

  expect(useAppStore.getState().importData(previousArchive)).toBe(true)
  await forceFlush()
  expect(save).toHaveBeenCalledTimes(1)
  expect(useAppStore.getState().loadFailed).toBe(false)
})
