import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useTimerStore } from './timerStore'

/** T-056 / D-20261213-002：start 幂等 —— 重复调用不得重置进行中的会话。 */
describe('timerStore.start 幂等', () => {
  beforeEach(() => {
    localStorage.clear()
    useTimerStore.setState({ sessions: {} })
  })

  it('无会话时正常开始', () => {
    useTimerStore.getState().start('h1', 25 * 60_000)
    expect(useTimerStore.getState().sessions.h1).toBeTruthy()
    expect(useTimerStore.getState().sessions.h1.targetMs).toBe(25 * 60_000)
  })

  it('已有会话时再次 start 不覆盖 startedAt / targetMs', () => {
    vi.useFakeTimers()
    vi.setSystemTime(1_000_000)
    useTimerStore.getState().start('h1', 25 * 60_000)
    const first = useTimerStore.getState().sessions.h1
    vi.setSystemTime(1_000_000 + 10 * 60_000)
    useTimerStore.getState().start('h1', 99 * 60_000)
    const after = useTimerStore.getState().sessions.h1
    expect(after.startedAt).toBe(first.startedAt)
    expect(after.targetMs).toBe(first.targetMs)
    vi.useRealTimers()
  })

  it('取消后可以重新开始', () => {
    useTimerStore.getState().start('h1', 25 * 60_000)
    useTimerStore.getState().cancel('h1')
    useTimerStore.getState().start('h1', 30 * 60_000)
    expect(useTimerStore.getState().sessions.h1.targetMs).toBe(30 * 60_000)
  })
})
