import type { AppState, Blueprint, CheckIn, Habit, PlacedBlock } from '../types'

export function atLocal(date: string, hour = 12, minute = 0): string {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day, hour, minute).toISOString()
}

export function checkInAtNoonUtc(habitId: string, date: string): CheckIn {
  return { id: `${habitId}-${date}`, habitId, date, at: `${date}T12:00:00.000Z` }
}

export function habitFixture(id: string, createdAt: string, fields: Partial<Habit> = {}): Habit {
  return { id, name: id, frequency: { type: 'daily' }, createdAt, ...fields }
}

export function blueprintBlocks(
  blueprint: Blueprint,
  placedAt: (index: number) => string,
  overrides: Record<number, Partial<PlacedBlock>> = {}
): PlacedBlock[] {
  return blueprint.blocks.map((_, index) => ({
    id: `${blueprint.id}-${index}`,
    blueprintId: blueprint.id,
    index,
    placedAt: placedAt(index),
    fromHabitId: 'h1',
    bonus: false,
    ...overrides[index]
  }))
}

export function emptyArchive(overrides: Partial<AppState> = {}): AppState {
  return {
    schemaVersion: 2,
    habits: [],
    checkIns: [],
    builds: [],
    activeBlueprintId: 'plant',
    completedBlueprintIds: [],
    settings: { theme: 'light', language: 'zh' },
    dayClaims: [],
    ...overrides
  }
}
