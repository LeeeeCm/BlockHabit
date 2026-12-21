import { expect, it, vi } from 'vitest'
import { renderReact } from '../testSupport/react'
import { Collapse } from './Collapse'
import { Collapse as SharedCollapse } from '../../packages/ui/src/Collapse'

it.each([
  ['习惯表单', Collapse],
  ['设置分组', SharedCollapse]
] as const)('%s 先挂载零高度起始态，再请求展开帧', (_, Panel) => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {}
  }))
  const view = renderReact(<Panel open={false}>内容</Panel>)
  try {
    const initial: Array<string | undefined> = []
    vi.stubGlobal('requestAnimationFrame', () => {
      initial.push(view.container.querySelector<HTMLElement>('.collapse')?.dataset.open)
      return initial.length
    })
    view.rerender(<Panel open>内容</Panel>)
    expect(initial).toEqual(['false'])
  } finally {
    view.unmount()
    vi.unstubAllGlobals()
  }
})
