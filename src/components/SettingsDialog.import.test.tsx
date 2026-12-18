import { act } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { renderReact } from '../testSupport/react'
import { useAppStore } from '../store/appStore'
import { SyncProvider } from '../sync/SyncProvider'
import { pickAdapter, createLocalStorageAdapter } from '../storage'
import { SettingsDialog } from './SettingsDialog'

vi.mock('../storage', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../storage')>()),
  pickAdapter: vi.fn()
}))
const initial = useAppStore.getState()
let clean: (() => void) | undefined
afterEach(() => {
  clean?.()
  useAppStore.setState(initial, true)
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
const modal = () => document.querySelector<HTMLElement>('[aria-labelledby="confirm-dialog-title"]')!
const button = (i = 1) => modal().querySelectorAll<HTMLButtonElement>('.dialog-footer button')[i]
async function open(backup?: () => Promise<void>) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const importData = vi.fn(() => true)
  useAppStore.setState({
    settings: { ...initial.settings, language: 'zh' },
    hydrated: true,
    importData
  })
  vi.mocked(pickAdapter).mockReturnValue({ ...createLocalStorageAdapter(), backup })
  const { container, unmount } = renderReact(
    <SyncProvider>
      <SettingsDialog onClose={() => {}} />
    </SyncProvider>
  )
  clean = unmount
  const title = Array.from(container.querySelectorAll<HTMLElement>('.apple-group-title')).find(
    (el) => el.textContent?.includes('数据与同步')
  )!
  await act(async () => title.click())
  const input = container.querySelector('input[accept="application/json,.json"]')!
  Object.defineProperty(input, 'files', { value: [{ text: async () => initial.exportData() }] })
  await act(async () => {
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
  expect(modal()).toBeTruthy()
  return importData
}
it('无备份接口明确警告再确认，取消不导入', async () => {
  const apply = await open()
  expect(modal().textContent).toContain('不支持备份')
  await act(async () => button(0).click())
  expect(apply).not.toHaveBeenCalled()
})
it('自动快照失败保留候选，用户重试后只导入一次', async () => {
  const backup = vi.fn().mockRejectedValueOnce(new Error('quota')).mockResolvedValue(undefined)
  const apply = await open(backup)
  await act(async () => button().click())
  expect(apply).not.toHaveBeenCalled()
  expect(modal().querySelector('[role=alert]')?.textContent).toContain('备份失败')
  await act(async () => button().click())
  expect(backup).toHaveBeenCalledTimes(2)
  expect(apply).toHaveBeenCalledTimes(1)
})
it('慢写期间重复确认只发一次，取消后迟到的成功不覆盖', async () => {
  let finish!: () => void
  const backup = vi.fn(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve
      })
  )
  const apply = await open(backup)
  const target = button()
  await act(async () => {
    target.click()
    target.click()
  })
  expect(backup).toHaveBeenCalledTimes(1)
  expect(modal()).toBeTruthy()
  await act(async () => button(0).click())
  await act(async () => finish())
  expect(apply).not.toHaveBeenCalled()
})
it('备份期间有新修改时保留新数据，重试重新快照', async () => {
  const backup = vi.fn(async () => {
    useAppStore.setState({ repairBricks: 4 })
  })
  const apply = await open(backup)
  await act(async () => button().click())
  expect(apply).not.toHaveBeenCalled()
  expect(modal().querySelector('[role=alert]')?.textContent).toContain('已变化')
  await act(async () => button().click())
  expect(backup).toHaveBeenCalledTimes(2)
  expect(apply).toHaveBeenCalledTimes(1)
})

it('无接口时警告后显式确认可以导入', async () => {
  const apply = await open()
  expect(modal().textContent).toContain('无法撤销')
  expect(apply).not.toHaveBeenCalled()
  await act(async () => button().click())
  expect(apply).toHaveBeenCalledTimes(1)
})
it('慢写期间卸载设置不再导入', async () => {
  let finish!: () => void
  const apply = await open(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve
      })
  )
  await act(async () => button().click())
  clean?.()
  clean = undefined
  await act(async () => finish())
  expect(apply).not.toHaveBeenCalled()
})

it('再次选择导入时清掉上次成功提示，快照失败只显示本次错误', async () => {
  const backup = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('quota'))
  const apply = await open(backup)
  await act(async () => button().click())
  expect(document.querySelector('.toast')?.textContent).toContain('导入成功')
  const input = document.querySelector('input[accept="application/json,.json"]')!
  await act(async () => {
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await act(async () => button().click())
  expect(apply).toHaveBeenCalledTimes(1)
  expect(modal().querySelector('[role=alert]')?.textContent).toContain('备份失败')
  expect(document.querySelector('.toast')).toBeNull()
})
