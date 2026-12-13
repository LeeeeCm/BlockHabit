// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'
import { build } from 'vite'
import { beforeAll, expect, it } from 'vitest'

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url))
let files, css

beforeAll(async () => {
  const configFile = path('../vite.config.mjs')
  expect(existsSync(configFile), '缺少独立库构建配置').toBe(true)
  const output = await build({ configFile, build: { write: false }, logLevel: 'silent' })
  files = Array.isArray(output) ? output.flatMap((part) => part.output) : output.output
  const asset = files.find((file) => file.fileName === 'styles.css')
  expect(asset?.type).toBe('asset')
  css = String(asset?.source)
})

it('打包作用域主题和动效，不带入字体、应用 reset 或业务样式', () => {
  for (const theme of ['dark', 'oat', 'fog']) {
    expect(css).toMatch(new RegExp(`\\[data-bh-theme=["']?${theme}["']?\\]`))
  }
  expect(css).toMatch(/:where\(\[data-bh-ui\]\)\s+\.btn\s*\{/)
  expect(css).toMatch(/--dur-md:\s*220ms/)
  expect(css).toMatch(/prefers-reduced-motion:\s*reduce/)
  expect(css).toMatch(/@keyframes\s+bh-ui-pop-in/)
  expect(css).toMatch(/\.select-menu-panel/)
  expect(css).toMatch(/\.collapse/)
  expect(css).toMatch(/transform:\s*scale\(0\.97\)/)
  expect(css).toMatch(/bottom:\s*calc\(54px \+ 16px\)/)
  expect(css).not.toMatch(/@font-face|:root|#root|body:has|--block-top|--r-pill|\.habit-card/)
  const js = files.find((file) => file.fileName === 'index.js')
  expect(js?.type).toBe('chunk')
  expect(js?.imports).toContain('react')
  expect(js?.code).not.toMatch(/@tauri-apps|zustand|localStorage|blockhabit\.json/)
})

it('生成的控件样式不重置 UiTheme 内的宿主按钮', () => {
  const dom = new JSDOM(`
    <style>${css}</style>
    <div data-bh-ui><button class="host-action">Apply</button></div>
  `)
  const { window } = dom
  try {
    // jsdom parses @layer but does not apply its declarations. Inspect rules that
    // would override a host's layered utilities instead of mocking the cascade.
    const host = window.document.querySelector('.host-action')
    const overrides = Array.from(window.document.styleSheets[0].cssRules)
      .filter((rule) => rule instanceof window.CSSStyleRule && host.matches(rule.selectorText))
      .flatMap((rule) => Array.from(rule.style))
      .filter((property) => /^(background|border|color|font|cursor)(-|$)/.test(property))
    expect(overrides).toEqual([])
  } finally {
    window.close()
  }
})

it('分段禁用反馈与普通按钮一致且不越过主题作用域', () => {
  const dom = new JSDOM(`
    <style>${css}</style>
    <div data-bh-ui>
      <button class="btn" disabled>Apply</button>
      <div class="seg"><button class="active" disabled>Paper</button><button>Ink</button></div>
    </div>
    <div class="seg"><button disabled>Host</button></div>
  `)
  const { window } = dom
  const styleFor = (selector) => window.getComputedStyle(window.document.querySelector(selector))
  try {
    const button = styleFor('.btn:disabled')
    const segment = styleFor('[data-bh-ui] .seg button:disabled')
    const enabled = styleFor('[data-bh-ui] .seg button:enabled')
    const outside = styleFor('body > .seg button:disabled')
    expect(button.opacity).toBe('0.35')
    expect(segment.opacity).toBe(button.opacity)
    expect(segment.cursor).toBe('not-allowed')
    expect(enabled.opacity).not.toBe(button.opacity)
    expect(outside.opacity).not.toBe(button.opacity)
    expect(outside.cursor).not.toBe('not-allowed')
  } finally {
    window.close()
  }
})

it('安装清单声明公开的 JS、类型入口、单独 CSS 与 React peer 依赖', () => {
  const manifest = path('../package.json')
  expect(existsSync(manifest), '缺少独立包清单').toBe(true)
  const pkg = JSON.parse(readFileSync(manifest, 'utf8'))
  expect(pkg.exports['.']).toMatchObject({ types: './dist/index.d.ts', import: './dist/index.js' })
  expect(pkg.exports['./styles.css']).toBe('./dist/styles.css')
  expect(pkg.peerDependencies).toEqual({ react: '^19.0.0', 'react-dom': '^19.0.0' })
  expect(pkg.dependencies ?? {}).toEqual({})
})
