import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getTranslation } from '../i18n'
import { useAppStore } from '../store/appStore'
import type { Habit } from '../types'
import { HabitDialog } from './HabitDialog'

vi.mock('../platform', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../platform')>()),
  triggerHaptic: vi.fn(),
  usePlatform: () => ({ isMobile: false })
}))

const t = getTranslation('zh')
const habit: Habit = {
  id: 'habit',
  name: '阅读',
  createdAt: '2026-10-01T00:00:00.000Z',
  frequency: { type: 'daily' }
}

let host: HTMLDivElement
let root: Root
let saved: ReturnType<typeof useAppStore.getState>

beforeEach(() => {
  saved = useAppStore.getState()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  useAppStore.setState({
    habits: [],
    settings: { ...saved.settings, language: 'zh' }
  })
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  useAppStore.setState(saved)
  vi.unstubAllGlobals()
})

function mount(editing?: Habit) {
  if (editing) useAppStore.setState({ habits: [editing] })
  const onClose = vi.fn()
  act(() => root.render(<HabitDialog habit={editing} onClose={onClose} />))
  return onClose
}

function button(text: string) {
  const target = [...host.querySelectorAll('button')].find((b) => b.textContent?.trim() === text)
  if (!target) throw new Error(`Missing habit dialog button: ${text}`)
  return target
}

function click(text: string) {
  act(() => button(text).click())
}

function input(selector: string) {
  const target = host.querySelector<HTMLInputElement>(selector)
  if (!target) throw new Error(`Missing habit dialog input: ${selector}`)
  return target
}

function setInput(target: HTMLInputElement, value: string) {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(target, value)
    target.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

describe('HabitDialog validation', () => {
  it('blocks an empty weekday schedule on click and Enter, then saves the selected days in order', () => {
    const onClose = mount()
    const name = input('input[type="text"]')
    expect(button(t.common.save).disabled).toBe(true)
    setInput(name, '  阅读  ')
    click(t.habitDialog.freqCustom)
    for (const weekday of t.common.weekdaysSingle.slice(0, 5)) click(weekday)

    expect(button(t.common.save).disabled).toBe(true)
    expect(host.textContent).toContain(t.habitDialog.selectAtLeastOne)
    click(t.common.save)
    act(() => name.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })))
    expect(useAppStore.getState().habits).toEqual([])
    expect(onClose).not.toHaveBeenCalled()

    click(t.common.weekdaysSingle[6])
    click(t.common.weekdaysSingle[1])
    expect(button(t.common.save).disabled).toBe(false)
    click(t.common.save)
    expect(useAppStore.getState().habits).toMatchObject([
      { name: '阅读', frequency: { type: 'custom', days: [2, 7] } }
    ])
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('requires valid focus minutes and saves the supported upper bound', () => {
    const onClose = mount({ ...habit, kind: 'focus', targetMinutes: 25 })
    const duration = input('input[type="number"]')
    for (const invalid of ['', '0', '481']) {
      setInput(duration, invalid)
      expect(button(t.common.save).disabled).toBe(true)
    }
    expect(useAppStore.getState().habits[0].targetMinutes).toBe(25)
    expect(onClose).not.toHaveBeenCalled()

    setInput(duration, '480')
    click(t.common.save)
    expect(useAppStore.getState().habits[0].targetMinutes).toBe(480)
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('keeps an invalid reminder range from saving and permits removing it', () => {
    const onClose = mount({ ...habit, reminder: { start: '21:00', end: '20:45' } })
    expect(host.textContent).toContain(t.habitDialog.reminderEndInvalid)
    expect(button(t.common.save).disabled).toBe(true)
    click(t.common.save)
    expect(onClose).not.toHaveBeenCalled()
    expect(useAppStore.getState().habits[0].reminder?.end).toBe('20:45')

    click(t.habitDialog.reminderOff)
    expect(button(t.common.save).disabled).toBe(false)
    click(t.common.save)
    expect(useAppStore.getState().habits[0].reminder).toBeUndefined()
    expect(onClose).toHaveBeenCalledOnce()
  })
})

it('回车保存阻止还焦按钮默认激活，输入法确认不提交或拦截', () => {
  const onClose = mount()
  const name = input('input[type="text"]')
  setInput(name, '独立新建')
  const enter = (isComposing: boolean) => {
    const event = new KeyboardEvent('keydown', {
      key: 'Enter',
      bubbles: true,
      cancelable: true,
      isComposing
    })
    act(() => {
      name.dispatchEvent(event)
    })
    return event.defaultPrevented
  }
  expect(enter(true)).toBe(false)
  expect(onClose).not.toHaveBeenCalled()
  expect(useAppStore.getState().habits).toHaveLength(0)
  expect(enter(false)).toBe(true)
  expect(onClose).toHaveBeenCalledOnce()
  expect(useAppStore.getState().habits).toHaveLength(1)
  expect(useAppStore.getState().checkIns).toHaveLength(saved.checkIns.length)
})
