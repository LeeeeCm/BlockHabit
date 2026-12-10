import { beforeEach, describe, expect, it } from 'vitest'
import { useAppStore } from './appStore'
import { addDays, dateKey } from '../logic/dates'
import { currentStreak } from '../logic/streak'
import { dayCounterValue } from '../logic/checkin'
import { blueprintOrder, getBlueprint } from '../logic/blueprints'
import { serializeState } from './serializeState'
import { sanitizeState } from '../storage/adapter'
import type { CheckIn } from '../types'

describe('counter milestone and repair facts', () => {
  beforeEach(() => {
    useAppStore.setState({
      habits: [],
      checkIns: [],
      builds: [],
      activeBlueprintId: 'plant',
      completedBlueprintIds: [],
      dayClaims: [],
      deletedDayClaims: [],
      repairBricks: 0
    })
  })

  it('grants the 30-day repair milestone once through partial, recrossing and undo', () => {
    const h = useAppStore
      .getState()
      .addHabit('count', { type: 'daily' }, { kind: 'counter', targetValue: 3 })
    const entries: CheckIn[] = Array.from({ length: 29 }, (_, i) => {
      const date = dateKey(addDays(new Date(), -i - 1))
      return { id: `seed-${i}`, habitId: h.id, date, at: `${date}T12:00:00Z`, value: 3 }
    })
    useAppStore.setState({ checkIns: entries })
    useAppStore.getState().checkIn(h.id, undefined, undefined, 1)
    expect(useAppStore.getState().repairBricks).toBe(0)
    useAppStore.getState().checkIn(h.id, undefined, undefined, 2)
    expect(useAppStore.getState().repairBricks).toBe(1)
    useAppStore.getState().checkIn(h.id, undefined, undefined, -1)
    useAppStore.getState().checkIn(h.id, undefined, undefined, 1)
    expect(useAppStore.getState().repairBricks).toBe(1)
    useAppStore.getState().uncheckIn(h.id)
    useAppStore.getState().checkIn(h.id, undefined, undefined, 3)
    expect(useAppStore.getState().repairBricks).toBe(1)
  })

  it('repair restores counter streak without inventing numerical progress', () => {
    const h = useAppStore
      .getState()
      .addHabit('count', { type: 'daily' }, { kind: 'counter', targetValue: 3 })
    const date = dateKey(addDays(new Date(), -1))
    useAppStore.setState({
      habits: [{ ...h, createdAt: '2020-01-01T00:00:00Z' }],
      repairBricks: 1,
      repairBrickMonth: dateKey(new Date()).slice(0, 7)
    })
    expect(useAppStore.getState().useRepairBrick(h.id, date).ok).toBe(true)
    const entries = useAppStore.getState().checkIns
    expect(entries[0].value).toBeUndefined()
    expect(dayCounterValue(entries, h.id, date)).toBe(0)
    expect(currentStreak(h, entries, new Date())).toBe(1)
    const restored = sanitizeState(
      JSON.parse(JSON.stringify(serializeState(useAppStore.getState())))
    )!
    expect(currentStreak(h, restored.checkIns, new Date())).toBe(1)
    expect(dayCounterValue(restored.checkIns, h.id, date)).toBe(0)
    useAppStore.getState().uncheckIn(h.id, date)
    const removed = useAppStore.getState().checkIns
    expect(currentStreak(h, removed, new Date())).toBe(0)
    expect(dayCounterValue(removed, h.id, date)).toBe(0)
  })

  it('does not repeat the milestone when every blueprint is complete', () => {
    const h = useAppStore
      .getState()
      .addHabit('count', { type: 'daily' }, { kind: 'counter', targetValue: 3 })
    const entries: CheckIn[] = Array.from({ length: 29 }, (_, i) => {
      const date = dateKey(addDays(new Date(), -i - 1))
      return { id: `seed-${i}`, habitId: h.id, date, at: `${date}T12:00:00Z`, value: 3 }
    })
    const last = getBlueprint(blueprintOrder[blueprintOrder.length - 1])
    const builds = last.blocks.map((_, index) => ({
      id: `block-${index}`,
      blueprintId: last.id,
      index,
      placedAt: new Date().toISOString(),
      fromHabitId: h.id,
      bonus: false
    }))
    useAppStore.setState({ checkIns: entries, completedBlueprintIds: blueprintOrder, builds })
    expect(useAppStore.getState().checkIn(h.id, undefined, undefined, 3).placed).toBeUndefined()
    expect(useAppStore.getState().repairBricks).toBe(1)
    useAppStore.getState().checkIn(h.id, undefined, undefined, -1)
    useAppStore.getState().checkIn(h.id, undefined, undefined, 1)
    expect(useAppStore.getState().repairBricks).toBe(1)
  })
})
