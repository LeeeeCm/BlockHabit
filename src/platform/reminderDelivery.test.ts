import { afterEach, beforeEach, it, vi, expect } from 'vitest'
import { habitFixture } from '../testSupport/fixtures'
import { useAppStore } from '../store/appStore'
import { invoke } from '@tauri-apps/api/core'
import { notify } from './notify'
import { useDelivery } from './delivery'
import { createReminderDelivery } from './reminderDelivery'
import { useReminderStore } from '../store/reminderStore'
import { freshTrack } from '../logic/reminderScheduler'
import { todayKey } from '../logic/dates'
const events = vi.hoisted(() => new Map<string, (e: { payload: unknown }) => void>())
vi.mock('./runtime', () => ({ inTauri: true, isTauriRuntime: () => true }))
vi.mock('./notify', () => ({ notify: vi.fn() }))
vi.mock('@tauri-apps/api/event', () => ({
  emitTo: vi.fn(async () => {}),
  listen: vi.fn(async (k, fn) => {
    events.set(k, fn)
    return () => events.delete(k)
  })
}))
vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn(async () => true) }))
let delivery: ReturnType<typeof createReminderDelivery>
const now = +new Date(2026, 11, 29, 9)
const item = {
  habitId: 'water',
  name: 'private',
  stage: 'start' as const,
  start: '09:00',
  firedAt: now
}
beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(now)
  useReminderStore.setState({
    pending: [item],
    tracks: { water: freshTrack(todayKey(new Date())) }
  })
  useDelivery.setState({ channel: 'card' })
  delivery = createReminderDelivery(vi.fn())
})
afterEach(() => {
  delivery.dispose()
  useAppStore.setState(useAppStore.getInitialState(), true)
  useReminderStore.setState(useReminderStore.getInitialState(), true)
  useDelivery.setState(useDelivery.getInitialState(), true)
  vi.clearAllMocks()
  vi.useRealTimers()
})
it('匿名卡片不叠加系统通知，操作只能消费一次', async () => {
  await delivery.dispatch([item], 'summary', false)
  const args = vi.mocked(invoke).mock.calls.find(([cmd]) => cmd === 'open_reminder_card')?.[1] as {
    batch: string
    later: boolean
  }
  expect(args.later).toBe(true)
  expect(JSON.stringify(args)).not.toContain('private')
  expect(notify).not.toHaveBeenCalled()
  for (let i = 0; i < 2; i++)
    events.get('card-action')!({ payload: { batch: args.batch, action: 'later' } })
  expect(useReminderStore.getState().tracks.water.snoozeCount).toBe(1)
  expect(useReminderStore.getState().pending).toHaveLength(0)
})
it('拒绝打扰时既不创建窗口也不回退其他主动渠道', async () => {
  vi.mocked(invoke).mockResolvedValueOnce(false)
  await delivery.dispatch([item], 'summary', false)
  expect(invoke).toHaveBeenCalledTimes(1)
  expect(notify).not.toHaveBeenCalled()
})
it('原生检查期间已经完成，迟到结果不会弹出', async () => {
  const sent = delivery.dispatch([item], 'summary', false)
  useReminderStore.getState().dismiss('water')
  await sent
  expect(invoke).not.toHaveBeenCalledWith('open_reminder_card', expect.anything())
})
it('已打开卡片在待办撤回时关闭', async () => {
  await delivery.dispatch([item], 'summary', false)
  useReminderStore.getState().dismiss('water')
  expect(invoke).toHaveBeenCalledWith('dismiss_reminder_card', { batch: expect.any(String) })
})
it('静默时不发送系统摘要；切回系统只投递一次', async () => {
  useDelivery.setState({ channel: 'silent' })
  await delivery.dispatch([item], 'summary', false)
  expect(notify).not.toHaveBeenCalled()
  vi.mocked(invoke).mockResolvedValue(false)
  useDelivery.setState({ channel: 'system' })
  await delivery.dispatch([item], 'summary', false)
  expect(notify).toHaveBeenCalledTimes(1)
})

it('智能模式在桌宠关闭时仅提交系统摘要', async () => {
  useDelivery.setState({ channel: 'smart' })
  const state = useAppStore.getState()
  useAppStore.setState({ settings: { ...state.settings, enablePet: false } })
  await delivery.dispatch([item], 'summary', false)
  expect(notify).toHaveBeenCalledTimes(1)
})
it.each(['instant', 'focus', 'counter'] as const)(
  '卡片只有主动查看的单个即时习惯可以打卡：%s',
  async (kind) => {
    vi.mocked(invoke).mockResolvedValue(true)
    const habit = habitFixture('water', todayKey(), {
      name: 'private',
      kind,
      reminder: { start: '09:00' }
    })
    useAppStore.setState({ hydrated: true, habits: [habit], checkIns: [] })
    await delivery.dispatch([item], 'summary', false)
    const args = vi
      .mocked(invoke)
      .mock.calls.find(([cmd]) => cmd === 'open_reminder_card')?.[1] as { batch: string }
    const send = (action: string) =>
      events.get('card-action')!({ payload: { batch: args.batch, action } })
    expect(JSON.stringify(args)).not.toContain('private')
    send('reveal')
    expect(useAppStore.getState().checkIns).toHaveLength(0)
    send('check')
    send('check')
    expect(useAppStore.getState().checkIns).toHaveLength(kind === 'instant' ? 1 : 0)
  }
)

it('撤回指定批次，不误关快速重开的卡片', async () => {
  vi.mocked(invoke).mockResolvedValue(true)
  await delivery.dispatch([item], 'summary', false)
  const args = vi.mocked(invoke).mock.calls.find(([cmd]) => cmd === 'open_reminder_card')?.[1] as {
    batch: string
  }
  useDelivery.setState({ channel: 'silent' })
  expect(invoke).toHaveBeenCalledWith('dismiss_reminder_card', { batch: args.batch })
})
