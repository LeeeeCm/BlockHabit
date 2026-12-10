/**
 * 逻辑层性能基准的场景定义（GOAL.md T-016）。
 * 由 scripts/bench-logic.mjs 用 esbuild 打包后在 Node 里执行；不直接运行。
 *
 * 口径与 T-002 记录的对比基准一致，数字可与 GOAL.md 对照：
 * - 数据：H 个习惯（50% 日频 / 20% 周频×3 / 30% 自定义一三五，其中 15% 为量化习惯），
 *   每个习惯 ⌈C/H⌉ 条打卡、每天 1 条、10% 墓碑；固定种子，「今天」固定为 2026-12-06；
 * - 冷：每次用 slice() 得到新数组（store 变更后的首次渲染，索引需重建）；
 * - 热：同一个数组（打卡未变时的重复渲染，索引命中缓存）。
 *
 * 输出一行带 __BENCH__ 前缀的 JSON，由 bench-logic.mjs 排版成表格。
 */
import {
  canClaimDay,
  dayCompletionRatio,
  habitActiveOnDay,
  habitDoneOnDay,
  habitMetOnDay
} from '../src/logic/checkin'
import { bestStreak, currentStreak, currentStreakWithResilience } from '../src/logic/streak'
import { addDays, dateKey } from '../src/logic/dates'
import { mulberry32 } from '../src/testSupport/random'
import type { CheckIn, Habit } from '../src/types'

const TODAY = new Date(2026, 11, 6, 15, 30)
const DAY_KEY = dateKey(TODAY)

interface BenchData {
  habits: Habit[]
  checkIns: CheckIn[]
}

function makeData(habitCount: number, checkInCount: number): BenchData {
  const rand = mulberry32(42)
  const habits: Habit[] = []
  for (let i = 0; i < habitCount; i++) {
    const roll = rand()
    const kind: Habit['kind'] = rand() < 0.15 ? 'counter' : 'instant'
    habits.push({
      id: `h${i}`,
      name: `h${i}`,
      kind,
      createdAt: '2025-01-01T00:00:00.000Z',
      targetValue: kind === 'counter' ? 2 : undefined,
      frequency:
        roll < 0.5
          ? { type: 'daily' }
          : roll < 0.7
            ? { type: 'weekly', times: 3 }
            : { type: 'custom', days: [1, 3, 5] }
    })
  }
  const perHabit = Math.ceil(checkInCount / habitCount)
  const checkIns: CheckIn[] = []
  let n = 0
  for (const habit of habits) {
    for (let d = 0; d < perHabit; d++) {
      const date = dateKey(addDays(TODAY, -d))
      checkIns.push({
        id: `c${n++}`,
        habitId: habit.id,
        date,
        at: `${date}T08:00:00.000Z`,
        value: habit.kind === 'counter' ? 1 + Math.floor(rand() * 2) : undefined,
        deletedAt: rand() < 0.1 ? `${date}T09:00:00.000Z` : undefined
      })
    }
  }
  return { habits, checkIns }
}

type Scenario = (data: BenchData) => number

const scenarios: Array<[string, Scenario]> = [
  [
    '统计页热图（习惯 × 91 格）',
    ({ habits, checkIns }) => {
      let acc = 0
      for (const h of habits) {
        for (let i = 0; i < 91; i++) {
          const day = dateKey(addDays(TODAY, -i))
          if (habitActiveOnDay(h, day) && habitMetOnDay(h, checkIns, day)) acc++
        }
      }
      return acc
    }
  ],
  [
    '今日页（连胜 + 完成 + 简报）',
    ({ habits, checkIns }) => {
      let acc = 0
      for (const h of habits) {
        acc += currentStreakWithResilience(h, checkIns, TODAY, true).streak
        if (habitDoneOnDay(h, checkIns, DAY_KEY)) acc++
      }
      const active = habits.filter((h) => !h.archivedAt)
      acc += active.filter((h) => habitMetOnDay(h, checkIns, DAY_KEY)).length
      if (canClaimDay(habits, checkIns, [], DAY_KEY).ok) acc++
      return acc
    }
  ],
  [
    '月度海报（31 天 × 全习惯）',
    ({ habits, checkIns }) => {
      let acc = 0
      for (let i = 0; i < 31; i++) {
        acc += dayCompletionRatio(habits, checkIns, dateKey(addDays(TODAY, -i)))
      }
      for (const h of habits) acc += currentStreak(h, checkIns, TODAY) + bestStreak(h, checkIns)
      return acc
    }
  ],
  [
    '统计行（连胜 + 最佳）',
    ({ habits, checkIns }) => {
      let acc = 0
      for (const h of habits) acc += currentStreak(h, checkIns, TODAY) + bestStreak(h, checkIns)
      return acc
    }
  ]
]

const SIZES = process.argv.includes('--quick')
  ? [
      [5, 500],
      [20, 2000]
    ]
  : [
      [10, 5000],
      [20, 10000],
      [30, 50000]
    ]
const RUNS = process.argv.includes('--quick') ? 2 : 7

function time(run: () => number): { ms: number; result: number } {
  let best = Infinity
  let result = 0
  for (let i = 0; i < RUNS; i++) {
    const t0 = performance.now()
    result = run()
    best = Math.min(best, performance.now() - t0)
  }
  return { ms: best, result }
}

const rows: Array<{
  scenario: string
  habits: number
  checkIns: number
  coldMs: number
  warmMs: number
}> = []
for (const [habits, checkIns] of SIZES) {
  const source = makeData(habits, checkIns)
  for (const [name, scenario] of scenarios) {
    // 冷：每次新数组；热：同一数组
    const cold = time(() => scenario({ ...source, checkIns: source.checkIns.slice() }))
    scenario(source)
    const warm = time(() => scenario(source))
    // 缓存绝不能改变结果：冷 / 热的累加值必须一致
    if (cold.result !== warm.result) {
      throw new Error(`冷 / 热结果不一致：${name}（${habits} 习惯 / ${checkIns} 条）`)
    }
    rows.push({
      scenario: name,
      habits,
      checkIns,
      coldMs: Number(cold.ms.toFixed(3)),
      warmMs: Number(warm.ms.toFixed(3))
    })
  }
}

console.log('__BENCH__ ' + JSON.stringify({ node: process.version, rows }))
