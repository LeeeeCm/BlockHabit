import { expect, it, vi } from 'vitest'
import { renderReact } from './react'

it('共享渲染工具能在 jsdom 内挂载、更新和卸载，React 不报告 act 环境错误', () => {
  const errors = vi.spyOn(console, 'error')
  try {
    const view = renderReact('初始')
    try {
      view.rerender('更新')
      expect(view.container.textContent).toBe('更新')
    } finally {
      view.unmount()
    }
    expect(errors).not.toHaveBeenCalled()
  } finally {
    errors.mockRestore()
  }
})
