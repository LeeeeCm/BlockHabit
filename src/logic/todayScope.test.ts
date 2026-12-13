import { describe, expect, it } from 'vitest'
import { buildTodayScope } from './todayScope'
import type { Habit } from '../types'

/** 2026-12-12 是周六 */
const SATURDAY = '2026-12-12'

function habit(id: string, over: Partial<Habit> = {}): Habit {
  return {
    id,
    name: id,
    frequency: { type: 'daily' },
    createdAt: '2026-01-01T00:00:00.000Z',
    ...over
  }
}

const mondayFocus = habit('h-mon', {
  kind: 'focus',
  targetMinutes: 25,
  category: '学习',
  frequency: { type: 'custom', days: [1] }
})
const daily1 = habit('h-a', { category: '健康' })
const daily2 = habit('h-b', { category: '健康' })
const daily3 = habit('h-c', { category: '工作' })

function scope(over: Partial<Parameters<typeof buildTodayScope>[0]> = {}) {
  return buildTodayScope({
    active: [daily1, daily2, daily3, mondayFocus],
    checkIns: [],
    day: SATURDAY,
    selectedCategory: null,
    runningHabitIds: new Set(),
    ...over
  })
}

describe('buildTodayScope', () => {
  it('周六：3 个每天习惯应做，周一专注习惯不应做', () => {
    const s = scope()
    expect(s.due.map((h) => h.id)).toEqual(['h-a', 'h-b', 'h-c'])
    expect(s.metCount).toBe(0)
    expect(s.allCount).toBe(3)
    expect(s.restingCount).toBe(1)
  })

  it('分类胶囊不含只含休息项的分类（学习不出现）', () => {
    const s = scope()
    expect(s.categories.map((c) => c.name)).toEqual(['健康', '工作'])
    expect(s.categories.find((c) => c.name === '健康')?.count).toBe(2)
  })

  it('筛选只含休息项的分类时回退为全部（effectiveCategory null）', () => {
    const s = scope({ selectedCategory: '学习' })
    expect(s.effectiveCategory).toBeNull()
    expect(s.listed.length).toBe(3)
  })

  it('有效分类筛选：listed 只含该分类', () => {
    const s = scope({ selectedCategory: '健康' })
    expect(s.effectiveCategory).toBe('健康')
    expect(s.listed.map((h) => h.id)).toEqual(['h-a', 'h-b'])
  })

  it('正在计时的周一习惯留在列表，其分类出现，即使今日休息', () => {
    const s = scope({ runningHabitIds: new Set(['h-mon']) })
    expect(s.listed.map((h) => h.id)).toContain('h-mon')
    expect(s.categories.map((c) => c.name)).toContain('学习')
    expect(s.allCount).toBe(4)
    // 分母不变：它今日仍不应做
    expect(s.due.length).toBe(3)
  })

  it('全部休息时：due 0、listed 0、restingCount 4', () => {
    const s = scope({
      active: [
        habit('x1', { frequency: { type: 'custom', days: [1] } }),
        habit('x2', { frequency: { type: 'custom', days: [2] } }),
        habit('x3', { frequency: { type: 'custom', days: [3] } }),
        habit('x4', { frequency: { type: 'custom', days: [4] } })
      ]
    })
    expect(s.due.length).toBe(0)
    expect(s.listed.length).toBe(0)
    expect(s.metCount).toBe(0)
    expect(s.restingCount).toBe(4)
    expect(s.categories).toEqual([])
  })

  it('metCount 只数应做且达标的习惯', () => {
    const s = scope({
      checkIns: [{ id: 'c1', habitId: 'h-a', date: SATURDAY, at: `${SATURDAY}T08:00:00.000Z` }]
    })
    expect(s.metCount).toBe(1)
  })
})
