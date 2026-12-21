import type { Habit, CheckIn, PlacedBlock } from '../types'
import { blueprints } from './blueprints'
import { localDateKeyOfIso, parseTimestamp } from './dates'
import { completionDateOfBuilds } from './buildingArchive'
import { checkInIndexOf } from './checkInIndex'

export function growthReplay(builds: PlacedBlock[], checks: CheckIn[], habits: Habit[]) {
  const names = new Map(habits.map((h) => [h.id, h.name]))
  const years = new Set<number>()
  const checkByBlock = new Map<string, CheckIn>()
  const counts = new Map<string, number>()
  for (const list of checkInIndexOf(checks).byHabit.values())
    for (const c of list) {
      if (c.placedBlockId) checkByBlock.set(c.placedBlockId, c)
      const month = c.date.slice(0, 7)
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) continue
      years.add(Number(month.slice(0, 4)))
      counts.set(month, (counts.get(month) ?? 0) + 1)
    }
  const groups = new Map<string, PlacedBlock[]>()
  for (const b of builds) {
    if (b.deletedAt) continue
    const list = groups.get(b.blueprintId) ?? []
    list.push(b)
    groups.set(b.blueprintId, list)
  }
  const buildings = Array.from(groups, ([id, list]) => {
    const blocks = list
      .map((b) => {
        const date = localDateKeyOfIso(b.placedAt)
        if (date) years.add(Number(date.slice(0, 4)))
        const check = checkByBlock.get(b.id)
        return {
          date,
          at: parseTimestamp(b.placedAt),
          name: names.get(check?.habitId ?? b.fromHabitId),
          check,
          fullDay: b.fromHabitId === '__day__',
          id: b.id
        }
      })
      .sort((a, b) => (a.date ?? '~').localeCompare(b.date ?? '~') || a.at - b.at)
    const capacity = blueprints[id]?.blocks.length
    const complete = !!capacity && list.length >= capacity
    const completedAt =
      complete && blocks.every((b) => b.date) ? completionDateOfBuilds(list, id) : null
    return { id, blocks, capacity, complete, completedAt }
  }).sort(
    (a, b) => (a.completedAt ?? '~').localeCompare(b.completedAt ?? '~') || a.id.localeCompare(b.id)
  )
  const months = new Map<string, number>()
  let unknown = 0
  for (const { blocks } of buildings)
    for (const b of blocks) {
      if (!b.date) {
        unknown++
        continue
      }
      const key = b.date.slice(0, 7)
      months.set(key, (months.get(key) ?? 0) + 1)
    }
  return { buildings, years: [...years].sort((a, b) => b - a), counts, months, unknown }
}

export type GrowthReplay = ReturnType<typeof growthReplay>

export function replayMonths(data: GrowthReplay, year: number) {
  let total = 0
  return Array.from({ length: 12 }, (_, index) => {
    const month = year + '-' + String(index + 1).padStart(2, '0')
    const added = data.months.get(month) ?? 0
    total += added
    const models = data.buildings.flatMap((b) => {
      let count = 0
      let newBlocks = 0
      for (const block of b.blocks) {
        if (!block.date || block.date.slice(0, 7) > month) break
        count++
        if (block.date.startsWith(month)) newBlocks++
      }
      return newBlocks ? [{ id: b.id, count, newBlocks }] : []
    })
    return { month, added, total, checks: data.counts.get(month) ?? 0, models }
  })
}
