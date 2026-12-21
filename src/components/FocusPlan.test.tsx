import { TimerWatcher } from '../app/TimerWatcher'
vi.mock('../platform/notify', () => ({ notify: vi.fn(async () => false) }))
import { act } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { renderReact } from '../testSupport/react'
import { habitFixture } from '../testSupport/fixtures'
import { FocusRest } from '../app/FocusRest'
import { useTimerStore, readFocusSessions } from '../store/timerStore'
import { useAppStore } from '../store/appStore'
import { HabitRow } from './HabitRow'
import { getTranslation } from '../i18n'

const day = '2026-12-21'
const h = habitFixture('timer', day, { kind: 'focus', targetMinutes: 25 })
const t = getTranslation('zh')
const min = 60000
let view: ReturnType<typeof renderReact>
beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 21, 10))
  useTimerStore.setState({ sessions: {} })
  useAppStore.setState({
    habits: [h],
    checkIns: [],
    builds: [],
    dayClaims: [],
    activeBlueprintId: 'plant',
    completedBlueprintIds: [],
    settings: { language: 'zh', theme: 'light' }
  })
  view = renderReact(
    <>
      <HabitRow habit={h} day={day} done={false} streak={0} />
      <FocusRest />
    </>
  )
})
afterEach(() => {
  view.unmount()
  useTimerStore.setState({ sessions: {} })
  useAppStore.setState(useAppStore.getInitialState(), true)
  localStorage.clear()
  vi.useRealTimers()
})
function click(label: string) {
  const button = Array.from(document.querySelectorAll('button')).find(
    (b) => b.textContent === label
  )
  expect(button, label).toBeTruthy()
  act(() => button!.click())
}
function move(ms: number) {
  vi.setSystemTime(Date.now() + ms - 500)
  act(() => vi.advanceTimersByTime(500))
}
it('按计划计时，恢复两轮，含延长，跳过休息，确认只落一块', () => {
  click(t.growth.plan)
  click('15')
  click('2')
  click(t.growth.begin(30))
  expect(useTimerStore.getState().sessions.timer.targetMs).toBe(15 * min)
  move(15 * min)
  click('+' + t.common.timeMinutes(5))
  move(5 * min)
  click(t.growth.nextRound)
  const stored = readFocusSessions()
  expect(stored.timer.plan?.confirmedMs).toBe(20 * min)
  act(() => useTimerStore.setState({ sessions: stored }))
  move(2 * min)
  expect(useAppStore.getState().checkIns).toHaveLength(0)
  click(t.common.skip)
  move(15 * min)
  click(t.common.complete)
  expect(useAppStore.getState().checkIns.map((c) => c.actualMinutes)).toEqual([35])
  expect(useAppStore.getState().builds).toHaveLength(1)
  expect(readFocusSessions()).toEqual({})
  expect(document.querySelector('.growth-rest')).toBeTruthy()
  act(() => {
    useAppStore.getState().uncheckIn(h.id, day)
  })
  expect(document.querySelector('.growth-rest')).toBeNull()
})
it('退出计划不启动计时，不改习惯预设，重复开始保持原会话', () => {
  click(t.growth.plan)
  click('45')
  click(t.common.cancel)
  expect(useTimerStore.getState().sessions).toEqual({})
  act(() => useTimerStore.getState().start(h.id, 25 * min))
  const before = useTimerStore.getState().sessions.timer
  act(() => useTimerStore.getState().start(h.id, 15 * min))
  expect(useTimerStore.getState().sessions.timer).toBe(before)
  expect(h.targetMinutes).toBe(25)
})

it('多会话时延长原会话收回到点提示，不等待旧消息超时', () => {
  useAppStore.setState({ hydrated: true, habits: [h, habitFixture('other', day)] })
  act(() => {
    const timer = useTimerStore.getState()
    timer.start('other', 25 * min)
    timer.start(h.id, min)
  })
  view.rerender(<TimerWatcher />)
  act(() => vi.advanceTimersByTime(min))
  expect(view.container.querySelector('[role=status]')).toBeTruthy()
  act(() => {
    useTimerStore.getState().extend(h.id)
  })
  expect(view.container.querySelector('[role=status]')).toBeNull()
})
