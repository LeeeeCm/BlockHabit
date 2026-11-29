import { describe, expect, it } from 'vitest'
import { echoDaysAgo, pickEchoEntry } from './echo'
import type { CheckIn } from '../types'

const ci = (id: string, date: string, note?: string, deletedAt?: string): CheckIn => ({
  id,
  habitId: 'h1',
  date,
  at: `${date}T08:00:00.000Z`,
  note,
  deletedAt
})

describe('echo helper（D-20261130-143）', () => {
  it('只在过去、有效、有随笔的记录中轮换', () => {
    const checkIns = [
      ci('old-1', '2025-12-30', '旧笔记一'),
      ci('old-2', '2025-12-31', '旧笔记二'),
      ci('today', '2026-01-01', '今天不选'),
      ci('deleted', '2025-12-29', '已撤销', '2025-12-29T12:00:00.000Z'),
      ci('empty', '2025-12-28')
    ]
    const picked = pickEchoEntry(checkIns, '2026-01-01', new Date(2026, 0, 1, 12))
    expect(picked?.id).toBe('old-2')
  })

  it('没有候选返回 null，距今天数至少 1', () => {
    expect(pickEchoEntry([], '2026-01-01')).toBeNull()
    expect(echoDaysAgo('2026-01-01', '2026-01-01')).toBe(1)
    expect(echoDaysAgo('2025-12-30', '2026-01-01')).toBe(2)
  })
})
