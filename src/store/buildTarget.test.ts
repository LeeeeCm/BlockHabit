import { beforeEach, describe, expect, it } from 'vitest'
import { useAppStore } from './appStore'
import { blueprintOrder, getBlueprint } from '../logic/blueprints'
import { dateKey } from '../logic/dates'

const first = blueprintOrder[0]
const second = blueprintOrder[1]
const third = blueprintOrder[2]

function reset() {
  useAppStore.setState({
    schemaVersion: 2,
    habits: [],
    checkIns: [],
    builds: [],
    activeBlueprintId: first,
    completedBlueprintIds: [],
    settings: { theme: 'light', language: 'zh' },
    dayClaims: [],
    deletedDayClaims: []
  })
}

describe('建造目标与图鉴查看解耦（D-20261129-136）', () => {
  beforeEach(reset)

  it('查看已完成蓝图时，打卡仍落到第一座未完成建筑', () => {
    const store = useAppStore.getState()
    const habit = store.addHabit('读书', { type: 'daily' })
    useAppStore.setState({
      activeBlueprintId: first,
      completedBlueprintIds: [first]
    })

    store.checkIn(habit.id)

    const after = useAppStore.getState()
    expect(after.builds).toHaveLength(1)
    expect(after.builds[0].blueprintId).toBe(second)
    // 图鉴当前查看的已完成建筑不被打卡强行切走
    expect(after.activeBlueprintId).toBe(first)
  })

  it('当前施工目标完成后顺延到下一座', () => {
    const store = useAppStore.getState()
    const habit = store.addHabit('跑步', { type: 'daily' })
    const secondBp = getBlueprint(second)
    const dummyBuilds = secondBp.blocks.slice(0, secondBp.blocks.length - 1).map((_, i) => ({
      id: `dummy-${i}`,
      blueprintId: second,
      index: i,
      placedAt: '2026-01-01T00:00:00.000Z',
      fromHabitId: 'seed',
      bonus: false
    }))
    useAppStore.setState({
      activeBlueprintId: second,
      completedBlueprintIds: [first],
      builds: dummyBuilds
    })

    store.checkIn(habit.id)

    const after = useAppStore.getState()
    expect(after.completedBlueprintIds).toContain(second)
    expect(after.activeBlueprintId).toBe(third)
  })

  it('全勤领块也使用第一座未完成建筑', () => {
    const store = useAppStore.getState()
    const habit = store.addHabit('冥想', { type: 'daily' })
    const day = dateKey(new Date())
    useAppStore.setState({
      activeBlueprintId: first,
      completedBlueprintIds: [first],
      checkIns: [{ id: 'seed', habitId: habit.id, date: day, at: new Date().toISOString() }]
    })

    const res = store.checkInDay()

    const after = useAppStore.getState()
    expect(res.placed).toBeDefined()
    expect(after.builds[0].blueprintId).toBe(second)
    expect(after.dayClaims[0].blueprintId).toBe(second)
  })
})
