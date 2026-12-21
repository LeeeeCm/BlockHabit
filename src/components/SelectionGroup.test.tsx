import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderReact } from '../testSupport/react'
import { SelectionGroup } from './SelectionGroup'

function group(index: number) {
  return (
    <SelectionGroup>
      {[0, 1, 2].map((item) => (
        <button key={item} className={item === index ? 'active' : ''}>
          {item}
        </button>
      ))}
    </SelectionGroup>
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('分段标记', () => {
  it('在布局测量可用前保留按钮选中样式', () => {
    const view = renderReact(group(1))
    try {
      expect(view.container.querySelector('.seg[data-track]')).toBeNull()
      expect(view.container.querySelector('button.active')?.textContent).toBe('1')
    } finally {
      view.unmount()
    }
  })

  it('跟随连切和重排，保持焦点与按钮身份，清除失效的标记和监听', () => {
    let resize!: () => void
    const disconnect = vi.fn()
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(sync: () => void) {
          resize = sync
        }
        observe() {}
        disconnect = disconnect
      }
    )
    const view = renderReact(group(0))
    const track = view.container.querySelector<HTMLElement>('.seg')!
    const buttons = track.querySelectorAll('button')
    try {
      buttons.forEach((button, index) => {
        Object.defineProperties(button, {
          offsetLeft: { value: 100 * index, configurable: true },
          offsetWidth: { value: 90 + index }
        })
      })
      resize()
      expect(track.hasAttribute('data-track')).toBe(true)
      buttons[0].focus()
      view.rerender(group(2))
      expect(track.style.getPropertyValue('--track-x')).toBe('200px')
      view.rerender(group(1))
      expect(track.style.getPropertyValue('--track-x')).toBe('100px')
      expect(track.style.getPropertyValue('--track-w')).toBe('91px')
      expect(document.activeElement).toBe(buttons[0])
      Object.defineProperty(buttons[1], 'offsetLeft', { value: 116 })
      resize()
      expect(track.style.getPropertyValue('--track-x')).toBe('116px')
      view.rerender(group(-1))
      expect(track.hasAttribute('data-track')).toBe(false)
    } finally {
      view.unmount()
    }
    expect(disconnect).toHaveBeenCalledOnce()
  })
})
