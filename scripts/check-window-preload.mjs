// 生产包结构回归。node scripts/check-window-preload.mjs [outDir]
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { runInNewContext } from 'node:vm'

const dir = process.argv[2] ?? 'dist'
const html = readFileSync(join(dir, 'index.html'), 'utf8')
const main = readdirSync(join(dir, 'assets')).find((file) => /^MainWindow-.*\.js$/.test(file))
assert(main, '主窗必须保留独立 chunk')
const hint = html.match(/<script async src="([^"]*window-preload-[^"]+\.js)"/)
assert(hint, '入口执行前应有独立异步预加载提示')
assert(hint.index < html.indexOf('<script type="module"'))
assert(!html.includes(main), '禁止所有窗口无条件下载主窗')
const imports = [
  ...readFileSync(join(dir, 'assets', main), 'utf8').matchAll(/from\s*["']\.\/([^"']+\.js)["']/g)
]
const critical = [
  main,
  ...imports.map((m) => m[1]).filter((file) => !html.includes('/assets/' + file))
]
const code = readFileSync(join(dir, hint[1]), 'utf8')
for (const [label, search, expected] of [
  ['main', '', true],
  [undefined, '', true],
  [undefined, '?pet-preview', false],
  ['tray-menu', '', false],
  ['pet-menu', '', false],
  ['pet', '', false]
]) {
  const links = []
  const window = label ? { __TAURI_INTERNALS__: { metadata: { currentWindow: { label } } } } : {}
  const document = { createElement: () => ({}), head: { append: (el) => links.push(el) } }
  runInNewContext(code, { document, window, location: { search }, URLSearchParams })
  assert.deepEqual(
    links.map((link) => link.href),
    expected ? critical.map((file) => '/assets/' + file) : []
  )
  if (expected) {
    assert(links.every((link) => link.rel === 'modulepreload'))
    assert.equal(links[0].href, '/assets/' + main)
  }
}
console.log('窗口预加载检查通过')
