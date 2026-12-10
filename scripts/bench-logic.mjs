/**
 * 逻辑层性能基准（GOAL.md T-016）。
 *
 * 为什么需要：T-002 的「改前 / 改后」对比脚本放在临时目录、没有入库，数字无法复跑。
 * 这里固化「当前实现」的基准，冷 / 热两档的数字可与 GOAL.md T-002 的表格对照，回归一眼可见。
 *
 * 用法：node scripts/bench-logic.mjs            # 完整档（三档数据，每场景 7 次取最小）
 *       node scripts/bench-logic.mjs --quick    # 冒烟档（两档小数据，每场景 2 次）
 *
 * 口径（场景与数据定义在 scripts/bench-entry.ts）：
 * - 冷 = 每次换新的打卡数组引用（store 变更后的首次渲染，索引需重建）；
 * - 热 = 同一个数组（打卡未变时的重复渲染，索引命中缓存）。
 *
 * 不引入新依赖：esbuild 随 vite 安装。打包产物放系统临时目录，运行完即删，不写仓库。
 */
import { build } from 'esbuild'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MARK = '__BENCH__ '

/** 从基准输出里取出 JSON 行；没有该行即视为失败 */
export function parseBenchOutput(stdout) {
  const line = stdout
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.startsWith(MARK))
  if (!line) throw new Error('基准输出缺少结果行')
  const parsed = JSON.parse(line.slice(MARK.length))
  if (!Array.isArray(parsed.rows) || parsed.rows.length === 0) {
    throw new Error('基准结果为空')
  }
  return parsed
}

export function formatBenchTable(result) {
  const ms = (v) => (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2))
  const lines = [
    `Node ${result.node} · 冷 = 每次新数组（重建索引），热 = 同一数组（索引命中）· 数字为多次取最小值`,
    '',
    '| 场景 | 习惯 / 打卡条数 | 冷 ms | 热 ms |',
    '|---|---|---|---|'
  ]
  for (const r of result.rows) {
    lines.push(
      `| ${r.scenario} | ${r.habits} / ${r.checkIns} | ${ms(r.coldMs)} | ${ms(r.warmMs)} |`
    )
  }
  return lines.join('\n')
}

async function main() {
  const quick = process.argv.includes('--quick')
  const dir = mkdtempSync(path.join(tmpdir(), 'bh-bench-'))
  try {
    const outfile = path.join(dir, 'bench.cjs')
    await build({
      entryPoints: [path.join(ROOT, 'scripts', 'bench-entry.ts')],
      bundle: true,
      platform: 'node',
      format: 'cjs',
      outfile,
      logLevel: 'silent'
    })
    const run = spawnSync(process.execPath, quick ? [outfile, '--quick'] : [outfile], {
      encoding: 'utf8'
    })
    if (run.status !== 0)
      throw new Error((run.stderr || '').trim() || `基准进程退出码 ${run.status}`)
    process.stdout.write(formatBenchTable(parseBenchOutput(run.stdout)) + '\n')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

// 被测试文件 import 时不执行（测试会调用上面的导出函数）
if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error('[bench-logic]', err?.message || err)
    process.exit(1)
  })
}
