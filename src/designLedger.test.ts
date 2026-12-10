// @vitest-environment node

import { describe, expect, it, onTestFinished } from 'vitest'
import { execFileSync, spawnSync } from 'node:child_process'
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  unlinkSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'

// 设计台账守门：把 design/README.md 的纪律接进 npm test。
import {
  checkDesignLedger,
  parseFrontMatter,
  REQUIRED_HUB_FILES,
  STATUSES
} from '../scripts/design-ledger.mjs'

describe('design ledger（设计台账守门）', () => {
  it('design/ 设计中枢完整，所有记录已登记且状态合法', () => {
    const result = checkDesignLedger()
    if (!result.ok) {
      throw new Error('设计台账校验失败：\n' + result.errors.map((e) => '  - ' + e).join('\n'))
    }
    expect(result.ok).toBe(true)
    expect(result.records.length).toBeGreaterThan(0)
  })

  it('每条记录都有唯一的 D-YYYYMMDD-NNN 编号', () => {
    const { records } = checkDesignLedger()
    const ids = records.map((r) => r.id).filter(Boolean)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^D-\d{8}-\d{3}$/)
  })

  it('不存在被删除却未经人工批准的设计记录（对照 git HEAD）', () => {
    const { errors } = checkDesignLedger()
    const deletionErrors = errors.filter((e) => e.includes('未审批删除'))
    expect(deletionErrors).toEqual([])
  })

  it('front-matter 解析器能识别非法状态与缺失字段', () => {
    const ok = parseFrontMatter(
      ['---', 'id: D-20261110-999', 'status: proposed', '---', '', '正文'.repeat(80)].join('\n')
    )
    expect(ok.data?.id).toBe('D-20261110-999')
    expect(STATUSES).toContain(ok.data?.status)
    const broken = parseFrontMatter('# 没有 front-matter 的文件')
    expect(broken.error).toBeTruthy()
  })
})

const fixtureDoc = 'design/审阅 资料.md'
const fixtureGenerator = 'src/logic/blueprints/generatorsV4.ts'
const fixtureIcon = 'src-tauri/icons/example.ico'
const fixtureTheme = 'src/theme.css'

function createLedgerFixture() {
  const tempRoot = realpathSync(tmpdir())
  const root = realpathSync(mkdtempSync(join(tempRoot, 'bh-design-ledger-')))
  if (!/^bh-design-ledger-[^/\\]+$/.test(relative(tempRoot, root))) {
    throw new Error('Unexpected design ledger fixture directory')
  }
  onTestFinished(() => rmSync(root, { recursive: true, force: true }))
  const env: NodeJS.ProcessEnv = { ...process.env, GITHUB_EVENT_NAME: '', GITHUB_EVENT_PATH: '' }
  for (const key of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_COMMON_DIR'] as const) {
    delete env[key]
  }
  function git(...args: string[]) {
    return execFileSync('git', ['-C', root, ...args], { env, encoding: 'utf8' }).trim()
  }
  function write(file: string, text: string) {
    const target = join(root, file)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, text)
  }
  function commit(message: string) {
    git('add', '--all')
    git(
      '-c',
      'user.name=Design fixture',
      '-c',
      'user.email=fixture@example.test',
      '-c',
      'commit.gpgSign=false',
      '-c',
      `core.hooksPath=${join(root, 'no-hooks')}`,
      'commit',
      '-q',
      '-m',
      message
    )
    return git('rev-parse', 'HEAD')
  }

  git('init', '-q', '-b', 'main')
  mkdirSync(join(root, 'design', 'records'), { recursive: true })
  for (const name of REQUIRED_HUB_FILES) {
    write(`design/${name}`, name === 'index.json' ? '{"records":[]}' : '# Fixture')
  }
  write('design/records/.keep', '')
  write('AGENTS.md', 'Read design/README.md')
  write(fixtureDoc, '# Archived design evidence')
  write(fixtureGenerator, 'export const blueprint = []')
  write(fixtureIcon, 'Fixture icon')
  write(fixtureTheme, ':root {\n  --ink: black;\n  --surface: white;\n}\n')
  mkdirSync(join(root, 'scripts'))
  const script = join(root, 'scripts', 'design-ledger.mjs')
  copyFileSync(join(process.cwd(), 'scripts', 'design-ledger.mjs'), script)
  const base = commit('Fixture design baseline')

  return {
    base,
    commit,
    stage: () => git('add', '--all'),
    write,
    remove: (file: string) => unlinkSync(join(root, file)),
    check(event?: { name: string; payload: unknown }) {
      if (event) write('event.json', JSON.stringify(event.payload))
      const result = spawnSync(process.execPath, [script, '--json'], {
        cwd: root,
        env: {
          ...env,
          GITHUB_EVENT_NAME: event?.name ?? '',
          GITHUB_EVENT_PATH: event ? join(root, 'event.json') : ''
        },
        encoding: 'utf8'
      })
      if (result.error) throw result.error
      const report = JSON.parse(result.stdout) as { ok: boolean; errors: string[] }
      return { ...report, status: result.status }
    }
  }
}

describe('设计删除的 Git 基点', () => {
  it('在干净检出中检出已提交的设计文件、生成器、图标与令牌删除', () => {
    const fixture = createLedgerFixture()
    for (const file of [fixtureDoc, fixtureGenerator, fixtureIcon]) fixture.remove(file)
    fixture.write(fixtureTheme, ':root { --ink: black; }\n')
    fixture.commit('Delete protected assets')

    const { status, errors } = fixture.check()
    expect(status).toBe(1)
    for (const target of [fixtureDoc, fixtureGenerator, fixtureIcon, `${fixtureTheme}#--surface`]) {
      expect(errors.some((error) => error.includes(target))).toBe(true)
    }
    expect(errors.some((error) => error.includes(`${fixtureTheme}#--ink`))).toBe(false)
  }, 20000)

  it.each(['pull_request', 'push'])(
    '跨过末次提交，使用 %s 的基点检出更早的删除',
    (name) => {
      const fixture = createLedgerFixture()
      fixture.remove(fixtureDoc)
      fixture.commit('Remove design evidence')
      fixture.write('unrelated.txt', 'Follow-up')
      fixture.commit('Unrelated follow-up')
      const payload =
        name === 'push'
          ? { before: fixture.base }
          : { pull_request: { base: { sha: fixture.base } } }

      const { status, errors } = fixture.check({ name, payload })
      expect(status).toBe(1)
      expect(errors.some((error) => error.includes(fixtureDoc))).toBe(true)
    },
    20000
  )

  it('允许主题值修改和声明重排，拦截暂存的令牌删除及整个文件删除', () => {
    const fixture = createLedgerFixture()
    fixture.write(fixtureTheme, ':root { --surface: ivory; --ink: blue; }\n')
    expect(fixture.check()).toMatchObject({ ok: true, status: 0, errors: [] })
    fixture.write(fixtureTheme, ':root { --ink: black; }\n')
    fixture.stage()
    fixture.write(fixtureTheme, ':root { --ink: black; --surface: white; }\n')
    expect(
      fixture.check().errors.some((error) => error.includes(`${fixtureTheme}#--surface`))
    ).toBe(true)
    fixture.remove(fixtureTheme)
    expect(fixture.check().errors.some((error) => error.includes(fixtureTheme))).toBe(true)
  }, 20000)

  it('仅接受目标精确且状态已获批准的人工条目', () => {
    const fixture = createLedgerFixture()
    fixture.remove(fixtureDoc)
    fixture.write(
      'design/APPROVALS.md',
      `| AP-20261207-001 | delete-record | \`${fixtureDoc}\` | pending | approved in error | pending |\n`
    )
    const unapproved = fixture.check()
    expect(unapproved.errors.some((error) => error.includes(fixtureDoc))).toBe(true)

    fixture.write(
      'design/APPROVALS.md',
      `| AP-20261207-001 | delete-record | \`${fixtureDoc}\` | approved | fixture | Maintainer, 2026-12-07 |\n`
    )
    expect(fixture.check()).toMatchObject({ ok: true, status: 0, errors: [] })
  }, 20000)
})
