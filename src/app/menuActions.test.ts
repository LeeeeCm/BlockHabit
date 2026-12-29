import { it, expect, afterEach, beforeEach, vi } from 'vitest'
import { habitFixture } from '../testSupport/fixtures'
import { useAppStore as app } from '../store/appStore'
import { useTimerStore as timer, FOCUS_SESSIONS_STORAGE_KEY } from '../store/timerStore'
import { createMenuHandler } from './menuActions'
const day = '2026-12-29'
const ask = { target: 'pet-menu', request: 'one' } as const
beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 29, 9))
  app.setState({
    hydrated: true,
    habits: [habitFixture('h', day, { kind: 'counter', targetValue: 2, step: 1 })],
    checkIns: [],
    builds: []
  })
})
afterEach(() => {
  app.setState(app.getInitialState(), true)
  timer.setState(timer.getInitialState(), true)
  localStorage.removeItem(FOCUS_SESSIONS_STORAGE_KEY)
  vi.useRealTimers()
})
it('同一增量重试、另一窗口旧命令都不提前发奖', () => {
  const run = createMenuHandler()
  const a = run(ask).snapshot!.items[0].token
  const b = run({ ...ask, target: 'tray-menu' }).snapshot!.items[0].token
  expect(run({ ...ask, token: a, action: 'step' }).stale).toBe(false)
  expect(run({ ...ask, token: a, action: 'step' }).stale).toBe(true)
  expect(run({ ...ask, target: 'tray-menu', token: b, action: 'step' }).stale).toBe(true)
  expect(app.getState().checkIns).toHaveLength(1)
  expect(app.getState().builds).toHaveLength(0)
  const token = run(ask).snapshot!.items[0].token
  expect(run({ ...ask, token, action: 'step' }).snapshot?.done).toBe(1)
  expect(app.getState().builds).toHaveLength(1)
})
it('专注到点前拒绝完成，延长后仅确认才打卡', () => {
  app.setState({ habits: [habitFixture('h', day, { kind: 'focus', targetMinutes: 5 })] })
  const run = createMenuHandler()
  const act = (action: 'start' | 'extend' | 'finish') =>
    run({ ...ask, action, token: run(ask).snapshot!.items[0].token })
  act('start')
  expect(act('finish').stale).toBe(true)
  vi.advanceTimersByTime(300000)
  act('extend')
  expect(app.getState().checkIns).toHaveLength(0)
  vi.advanceTimersByTime(300000)
  expect(act('finish').snapshot?.done).toBe(1)
  expect(app.getState().checkIns[0].actualMinutes).toBe(10)
  expect(timer.getState().sessions).toEqual({})
})
it('跨天、改名、归档和存档挂起不允许旧快照写入', () => {
  const run = createMenuHandler()
  const token = run(ask).snapshot!.items[0].token
  vi.advanceTimersByTime(86400000)
  expect(run({ ...ask, token, action: 'step' }).stale).toBe(true)
  const current = run(ask).snapshot!.items[0].token
  app.setState({ habits: [{ ...app.getState().habits[0], name: 'new' }] })
  expect(run({ ...ask, token: current, action: 'step' }).stale).toBe(true)
  const old = run(ask).snapshot!.items[0].token
  app.setState({ habits: [] })
  expect(run({ ...ask, token: old, action: 'step' }).stale).toBe(true)
  app.setState({ loadFailed: true })
  expect(run(ask).snapshot).toBeUndefined()
  expect(app.getState().checkIns).toHaveLength(0)
})

it('计数成功后回执包含真实步进值，避免用户误判未生效', () => {
  const run = createMenuHandler()
  const token = run(ask).snapshot!.items[0].token
  expect(run({ ...ask, token, action: 'step' }).snapshot?.items[0]).toMatchObject({
    counter: { value: 1, target: 2 }
  })
})

it('迟到的旧步进不能废掉上次成功回执里的下一步', () => {
  const run = createMenuHandler()
  const first = run(ask).snapshot!.items[0].token
  const step = { ...ask, request: 'step1', token: first, action: 'step' as const }
  const second = run(step).snapshot!.items[0].token
  expect(run(step).stale).toBe(true)
  expect(app.getState().checkIns).toHaveLength(1)
  const reply = run({ ...step, request: 'step2', token: second })
  expect(reply.stale).toBe(false)
  expect(reply.snapshot?.done).toBe(1)
  expect(app.getState().checkIns).toHaveLength(2)
  expect(app.getState().builds).toHaveLength(1)
})

it('旧窗口令牌不能作废新窗口已展示的快捷操作', () => {
  const run = createMenuHandler()
  const token = run(ask).snapshot!.items[0].token
  expect(run({ ...ask, token: 'previous-window', action: 'step' }).stale).toBe(true)
  expect(run({ ...ask, token, action: 'step' }).stale).toBe(false)
  expect(app.getState().checkIns).toHaveLength(1)
})
