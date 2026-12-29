import { act } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { renderReact } from '../testSupport/react'
import { usePageTab } from './usePageTab'

function Pages() {
  const { tab, setTab, enter } = usePageTab(() => 'today')
  return (
    <main data-page={tab} data-enter={enter}>
      {(['today', 'build', 'stats'] as const).map((page) => (
        <button key={page} onClick={() => setTab(page)}>
          {page}
        </button>
      ))}
    </main>
  )
}

const original = Object.getOwnPropertyDescriptor(document, 'startViewTransition')
afterEach(() => {
  vi.unstubAllGlobals()
  if (original) Object.defineProperty(document, 'startViewTransition', original)
  else Reflect.deleteProperty(document, 'startViewTransition')
})

function mockTransitions() {
  const jobs: Array<{ update: () => void; finish: () => void; skipTransition: () => void }> = []
  Object.defineProperty(document, 'startViewTransition', {
    configurable: true,
    value(update: () => void) {
      let finish!: () => void
      const finished = new Promise<void>((resolve) => {
        finish = resolve
      })
      const job = { update, finish, skipTransition: vi.fn(finish) }
      jobs.push(job)
      return { ...job, finished, ready: Promise.resolve() }
    }
  })
  return jobs
}

it('首屏、重复点击不动，连切的过期回调不覆盖最后意图', async () => {
  const jobs = mockTransitions()
  const view = renderReact(<Pages />)
  const main = view.container.querySelector('main')!
  const click = (i: number) => act(() => main.querySelectorAll('button')[i].click())
  try {
    click(0)
    expect(jobs).toHaveLength(0)
    click(1)
    expect(document.documentElement.dataset.pageMotion).toBe('forward')
    click(0)
    expect(jobs[0].skipTransition).toHaveBeenCalledOnce()
    expect(document.documentElement.dataset.pageMotion).toBe('back')
    click(2)
    act(() => {
      jobs[2].update()
      jobs[0].update()
      jobs[1].update()
    })
    expect(main.dataset.page).toBe('stats')
    expect(main.dataset.enter).toBe('false')
    await act(async () => jobs[2].finish())
    expect(document.documentElement.dataset.pageMotion).toBeUndefined()
  } finally {
    view.unmount()
  }
})

it('系统减动直接切换，缺少视图过渡接口时只进入新内容', () => {
  const jobs = mockTransitions()
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  const view = renderReact(<Pages />)
  const main = view.container.querySelector('main')!
  try {
    act(() => main.querySelectorAll('button')[1].click())
    expect(main.dataset.page).toBe('build')
    expect(main.dataset.enter).toBe('false')
    expect(jobs).toHaveLength(0)
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    Object.defineProperty(document, 'startViewTransition', { value: undefined })
    act(() => main.querySelectorAll('button')[2].click())
    expect(main.dataset.page).toBe('stats')
    expect(main.dataset.enter).toBe('true')
  } finally {
    view.unmount()
  }
})

it('Windows 原生窗不等待快照，连切直接提交最后页面并保留内容入场', () => {
  vi.stubGlobal('__TAURI_INTERNALS__', {})
  vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' })
  const jobs = mockTransitions()
  const view = renderReact(<Pages />)
  const main = view.container.querySelector('main')!
  try {
    act(() => main.querySelectorAll('button')[1].click())
    expect(main.dataset.page).toBe('build')
    expect(main.dataset.enter).toBe('true')
    act(() => main.querySelectorAll('button')[0].click())
    expect(main.dataset.page).toBe('today')
    expect(jobs).toHaveLength(0)
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    act(() => main.querySelectorAll('button')[2].click())
    expect(main.dataset.enter).toBe('false')
  } finally {
    view.unmount()
  }
})
