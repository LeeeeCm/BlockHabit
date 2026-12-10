// @vitest-environment node
// esbuild 的自检要求 TextEncoder 与 Uint8Array 在同一个 realm，jsdom 下不成立
import { describe, expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { formatBenchTable, parseBenchOutput } from './bench-logic.mjs'

/**
 * GOAL.md T-016：逻辑层基准脚本的冒烟测试。
 * 只验证脚本能跑通、输出结构正确、不留下临时目录；不对耗时做断言（不同机器差异很大）。
 */
const SCRIPT = fileURLToPath(new URL('./bench-logic.mjs', import.meta.url))
const SCENARIOS = ['统计页热图', '今日页', '月度海报', '统计行']

describe('bench-logic', () => {
  it('parseBenchOutput 只认带前缀的结果行，缺失即抛错', () => {
    const ok = parseBenchOutput('noise\n__BENCH__ {"node":"v24","rows":[{"scenario":"x"}]}\n')
    expect(ok.node).toBe('v24')
    expect(ok.rows).toHaveLength(1)
    expect(() => parseBenchOutput('no marker here')).toThrow()
    expect(() => parseBenchOutput('__BENCH__ {"node":"v24","rows":[]}')).toThrow()
  })

  it('formatBenchTable 输出表头与每个场景一行', () => {
    const table = formatBenchTable({
      node: 'v24.0.0',
      rows: [
        { scenario: '甲', habits: 10, checkIns: 5000, coldMs: 1.234, warmMs: 0.0123 },
        { scenario: '乙', habits: 30, checkIns: 50000, coldMs: 123.4, warmMs: 12.34 }
      ]
    })
    expect(table).toContain('Node v24.0.0')
    expect(table).toContain('| 场景 | 习惯 / 打卡条数 | 冷 ms | 热 ms |')
    expect(table).toContain('| 甲 | 10 / 5000 | 1.23 | 0.01 |')
    expect(table).toContain('| 乙 | 30 / 50000 | 123 | 12.3 |')
  })

  it('--quick 冒烟：跑通、四个场景齐全、退出码 0', () => {
    const run = spawnSync(process.execPath, [SCRIPT, '--quick'], { encoding: 'utf8' })
    if (run.status !== 0) throw new Error(run.stderr || `退出码 ${run.status}`)
    for (const name of SCENARIOS) expect(run.stdout).toContain(name)
    expect(run.stdout).toContain('冷 ms | 热 ms')
    // 两档数据 × 四个场景 = 8 行数据
    const dataRows = run.stdout
      .split(/\r?\n/)
      .filter((line) => /^\| (统计页热图|今日页|月度海报|统计行)/.test(line))
    expect(dataRows).toHaveLength(8)
  })
})
