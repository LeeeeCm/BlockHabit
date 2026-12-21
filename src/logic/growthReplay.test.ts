import { expect, it } from 'vitest'
import { growthReplay, replayMonths } from './growthReplay'
import { blueprints } from './blueprints'
import { atLocal, blueprintBlocks, habitFixture, checkInAtNoonUtc } from '../testSupport/fixtures'
it('按当地时间复原跨年建筑，来源只认存活打卡，回放不写入原数据', () => {
  const blocks = blueprintBlocks(blueprints.plant, (i) => atLocal(i ? '2024-02-29' : '2023-12-31'))
  const snapshot = JSON.stringify(blocks)
  const record = { ...checkInAtNoonUtc('h1', '2024-02-29'), placedBlockId: blocks[1].id }
  const data = growthReplay(blocks, [record], [habitFixture('h1', '2023-01-01')])
  expect(data.years).toEqual([2024, 2023])
  expect(data.buildings[0].blocks[1].check).toBe(record)
  expect(data.buildings[0].completedAt).toBe('2024-02-29')
  const frames = replayMonths(data, 2024)
  expect(frames[0].total).toBe(0)
  expect(frames[1].models[0].count).toBe(blocks.length)
  expect(frames[11].total).toBe(blocks.length - 1)
  expect(JSON.stringify(blocks)).toBe(snapshot)
  const after = growthReplay(
    blocks.map((b, i) => (i ? b : { ...b, deletedAt: '2024-03-01' })),
    [{ ...record, deletedAt: '2024-03-01' }],
    []
  )
  expect(after.buildings[0].complete).toBe(false)
  expect(after.buildings[0].blocks[0].check).toBeUndefined()
})
it('时间不可考的档案不能假设落成年份，空记录不生成积木', () => {
  const blocks = blueprintBlocks(blueprints.plant, () => 'unknown')
  const data = growthReplay(blocks, [], [])
  expect(data.unknown).toBe(blocks.length)
  expect(data.buildings[0].completedAt).toBeNull()
  expect(data.years).toEqual([])
  expect(replayMonths(growthReplay([], [], []), 2026).every((m) => !m.total)).toBe(true)
})
