import { act } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { getTranslation, type Language } from '../i18n'
import { addDays, dateKey } from '../logic/dates'
import { monthKeyOf } from '../logic/repairBricks'
import * as platform from '../platform/detect'
import { useAppStore } from '../store/appStore'
import { renderReact } from '../testSupport/react'
import Stats from './Stats'

const original = useAppStore.getState()
let view: ReturnType<typeof renderReact> | undefined
const yesterday = dateKey(addDays(new Date(), -1))
const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')
const toast = () => document.querySelector('.toast')

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  view?.unmount()
  view = undefined
  useAppStore.setState(original, true)
  vi.restoreAllMocks()
  vi.useRealTimers()
})

function openRepair(language: Language, daysOld = 7) {
  useAppStore.setState({
    habits: [
      {
        id: 'reading',
        name: '阅读',
        kind: 'instant',
        frequency: { type: 'daily' },
        createdAt: addDays(new Date(), -daysOld).toISOString()
      }
    ],
    checkIns: [],
    repairBricks: 2,
    repairBrickMonth: monthKeyOf(),
    settings: { ...original.settings, language }
  })
  view = renderReact(<Stats />)
  const cell = view.container.querySelector<HTMLButtonElement>(`[data-heatmap-day="${yesterday}"]`)!
  act(() => {
    cell.focus()
    cell.click()
  })
  expect(dialog()?.textContent).toContain(getTranslation(language).stats.repairDialogTitle)
  return cell
}

function choose(selector: string) {
  const button = dialog()!.querySelector<HTMLButtonElement>(selector)!
  act(() => button.click())
}

it.each([
  ['desktop', 'zh'],
  ['mobile', 'en']
] as const)('%s 补签后关闭确认框、还焦并显示成功回执', (layout, lang) => {
  vi.spyOn(platform, 'detectPlatform').mockReturnValue(layout)
  const cell = openRepair(lang)
  expect(document.querySelector(layout === 'mobile' ? '.sheet-panel' : '.overlay')).not.toBeNull()
  choose('.btn.primary')
  expect(dialog()).toBeNull()
  expect(document.activeElement).toBe(cell)
  expect(cell.getAttribute('aria-disabled')).toBe('true')
  expect(useAppStore.getState().checkIns).toEqual([
    expect.objectContaining({ habitId: 'reading', date: yesterday, streakRepair: true })
  ])
  expect(useAppStore.getState().repairBricks).toBe(1)
  expect(toast()?.textContent).toBe(getTranslation(lang).stats.repairSuccessToast('阅读'))
  expect(toast()?.getAttribute('role')).toBe('status')
  act(() => {
    vi.advanceTimersByTime(2500)
  })
  expect(toast()).toBeNull()
})

it('确认无法补签的日期后关闭弹窗，提示具体原因且不消耗积木', () => {
  openRepair('zh', 0)
  choose('.btn.primary')
  expect(dialog()).toBeNull()
  expect(toast()?.textContent).toBe(getTranslation('zh').stats.repairBeforeCreationToast)
  expect(useAppStore.getState().repairBricks).toBe(2)
  expect(useAppStore.getState().checkIns).toHaveLength(0)
})

it('取消补签时不扣除积木，也不显示回执', () => {
  openRepair('zh')
  choose('.btn.ghost')
  expect(dialog()).toBeNull()
  expect(toast()).toBeNull()
  expect(useAppStore.getState().repairBricks).toBe(2)
  expect(useAppStore.getState().checkIns).toHaveLength(0)
})
