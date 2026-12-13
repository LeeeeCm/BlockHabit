// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'

it('Skill 的目录、元数据和按需参考可独立复制', () => {
  const dir = new URL('../skills/blockhabit-ui/', import.meta.url)
  const entry = fileURLToPath(new URL('SKILL.md', dir))
  expect(existsSync(entry), '缺少可复制的 Skill 入口').toBe(true)
  const content = readFileSync(entry, 'utf8')
  expect(content).toMatch(/^---\r?\nname: blockhabit-ui\r?\ndescription: .+\r?\n---/)
  const links = [...content.matchAll(/\]\(([^)]+)\)/g)].map(([, link]) => link)
  expect(links).toContain('references/design-and-motion.md')
  expect(links).toContain('references/integration.md')
  for (const link of links) {
    const target = new URL(link, dir)
    expect(target.href.startsWith(dir.href), link).toBe(true)
    expect(existsSync(fileURLToPath(target)), link).toBe(true)
  }
})
