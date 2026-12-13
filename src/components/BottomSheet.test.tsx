import React, { act } from 'react'
import { renderReact } from '../testSupport/react'
import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from 'vitest'
import { BottomSheet } from './BottomSheet'
import { _resetBodyScrollLockForTest } from '../platform/dom'
import * as platform from '../platform'
import * as detectModule from '../platform/detect'
import { HabitDialog } from './HabitDialog'
import { SettingsDialog } from './SettingsDialog'
import { SyncProvider } from '../sync/SyncProvider'
import { ConfirmDialog } from './ConfirmDialog'
function render(ui: React.ReactElement) {
  const mounted = renderReact(ui)
  return {
    ...mounted,
    getByText: (text: string) => {
      const walker = document.createTreeWalker(mounted.container, NodeFilter.SHOW_TEXT)
      let node: Node | null = null
      while ((node = walker.nextNode())) {
        if (node.textContent?.includes(text)) return node.parentElement as HTMLElement
      }
      throw new Error(`Element with text "${text}" not found`)
    }
  }
}

describe('BottomSheet component', () => {
  let hapticSpy: MockInstance

  beforeEach(() => {
    vi.restoreAllMocks()
    hapticSpy = vi.spyOn(platform, 'triggerHaptic').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
    _resetBodyScrollLockForTest()
    document.body.style.overflow = ''
  })

  it('renders title and children with fixed position overlay when open', () => {
    const { container, getByText, unmount } = render(
      <BottomSheet open={true} onClose={vi.fn()} title="测试抽屉">
        <div>抽屉内容</div>
      </BottomSheet>
    )
    expect(getByText('测试抽屉')).toBeDefined()
    expect(getByText('抽屉内容')).toBeDefined()
    const dialog = container.querySelector('[role="dialog"]') as HTMLElement
    expect(dialog).toBeDefined()
    expect(dialog.style.position).toBe('fixed')
    expect(dialog.style.zIndex).toBe('1000')
    // 回归保护：标题栏必须保留 display:flex（曾因误删导致关闭按钮被挤到标题下一行）
    const h3 = getByText('测试抽屉')
    const headerRow = h3.parentElement as HTMLElement
    expect(headerRow.style.display).toBe('flex')
    expect(h3.style.flexGrow).toBe('1')
    expect(h3.style.minWidth).toBe('0px')
    unmount()
  })

  it('does not render when open is false', () => {
    const { queryByTestId, unmount } = render(
      <BottomSheet open={false} onClose={vi.fn()} title="测试抽屉">
        <div>抽屉内容</div>
      </BottomSheet>
    )
    expect(queryByTestId('bottom-sheet-backdrop')).toBeNull()
    unmount()
  })

  it('calls onClose when backdrop is clicked', () => {
    const onClose = vi.fn()
    const { getByTestId, unmount } = render(
      <BottomSheet open={true} onClose={onClose} title="测试抽屉">
        <div>抽屉内容</div>
      </BottomSheet>
    )
    const backdrop = getByTestId('bottom-sheet-backdrop')
    act(() => {
      backdrop.click()
    })
    expect(onClose).toHaveBeenCalledTimes(1)
    unmount()
  })

  it('calls onClose when Escape key is pressed', () => {
    const onClose = vi.fn()
    const { unmount } = render(
      <BottomSheet open={true} onClose={onClose} title="测试抽屉">
        <div>抽屉内容</div>
      </BottomSheet>
    )
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    })
    expect(onClose).toHaveBeenCalledTimes(1)
    unmount()
  })

  it('calls onClose when close button is clicked', () => {
    const onClose = vi.fn()
    const { getByTestId, unmount } = render(
      <BottomSheet open={true} onClose={onClose} title="测试抽屉">
        <div>抽屉内容</div>
      </BottomSheet>
    )
    const closeBtn = getByTestId('bottom-sheet-close')
    act(() => {
      closeBtn.click()
    })
    expect(onClose).toHaveBeenCalledTimes(1)
    unmount()
  })

  it('calls onClose when drag handle is clicked', () => {
    const onClose = vi.fn()
    const { getByTestId, unmount } = render(
      <BottomSheet open={true} onClose={onClose} title="测试抽屉">
        <div>抽屉内容</div>
      </BottomSheet>
    )
    const handle = getByTestId('bottom-sheet-handle')
    act(() => {
      handle.click()
    })
    expect(onClose).toHaveBeenCalledTimes(1)
    unmount()
  })

  it('calls triggerHaptic("light") on open', () => {
    const { unmount } = render(
      <BottomSheet open={true} onClose={vi.fn()} title="测试抽屉">
        <div>抽屉内容</div>
      </BottomSheet>
    )
    expect(hapticSpy).toHaveBeenCalledWith('light')
    unmount()
  })

  it('does not call triggerHaptic when open is false', () => {
    const { unmount } = render(
      <BottomSheet open={false} onClose={vi.fn()} title="测试抽屉">
        <div>抽屉内容</div>
      </BottomSheet>
    )
    expect(hapticSpy).not.toHaveBeenCalled()
    unmount()
  })

  it('locks body scroll when open and restores on unmount/close', () => {
    document.body.style.overflow = ''
    const { rerender, unmount } = render(
      <BottomSheet open={true} onClose={vi.fn()} title="测试抽屉">
        <div>抽屉内容</div>
      </BottomSheet>
    )
    expect(document.body.style.overflow).toBe('hidden')

    rerender(
      <BottomSheet open={false} onClose={vi.fn()} title="测试抽屉">
        <div>抽屉内容</div>
      </BottomSheet>
    )
    expect(document.body.style.overflow).toBe('')

    rerender(
      <BottomSheet open={true} onClose={vi.fn()} title="测试抽屉">
        <div>抽屉内容</div>
      </BottomSheet>
    )
    expect(document.body.style.overflow).toBe('hidden')

    unmount()
    expect(document.body.style.overflow).toBe('')
  })

  it('renders HabitDialog in BottomSheet when isMobile is true and in dialog when desktop', () => {
    const detectSpy = vi.spyOn(detectModule, 'detectPlatform').mockReturnValue('mobile')
    const { queryByTestId, unmount } = render(<HabitDialog onClose={vi.fn()} />)
    expect(queryByTestId('bottom-sheet-handle')).not.toBeNull()
    unmount()

    detectSpy.mockReturnValue('desktop')
    const { queryByTestId: queryDesktop, unmount: unmountDesktop } = render(
      <HabitDialog onClose={vi.fn()} />
    )
    expect(queryDesktop('bottom-sheet-handle')).toBeNull()
    unmountDesktop()
  })

  it('renders SettingsDialog in BottomSheet when isMobile is true and in dialog when desktop', () => {
    const detectSpy = vi.spyOn(detectModule, 'detectPlatform').mockReturnValue('mobile')
    // D-20261115-074：SettingsDialog 现在从应用级 <SyncProvider> 取同步控制器
    const { queryByTestId, unmount } = render(
      <SyncProvider>
        <SettingsDialog onClose={vi.fn()} />
      </SyncProvider>
    )
    expect(queryByTestId('bottom-sheet-handle')).not.toBeNull()
    unmount()

    detectSpy.mockReturnValue('desktop')
    const { queryByTestId: queryDesktop, unmount: unmountDesktop } = render(
      <SyncProvider>
        <SettingsDialog onClose={vi.fn()} />
      </SyncProvider>
    )
    expect(queryDesktop('bottom-sheet-handle')).toBeNull()
    unmountDesktop()
  })

  it('renders ConfirmDialog in BottomSheet when isMobile is true and in dialog when desktop', () => {
    const detectSpy = vi.spyOn(detectModule, 'detectPlatform').mockReturnValue('mobile')
    const { queryByTestId, unmount } = render(
      <ConfirmDialog
        title="确认删除"
        message="此操作不可逆"
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />
    )
    expect(queryByTestId('bottom-sheet-handle')).not.toBeNull()
    unmount()

    detectSpy.mockReturnValue('desktop')
    const { queryByTestId: queryDesktop, unmount: unmountDesktop } = render(
      <ConfirmDialog
        title="确认删除"
        message="此操作不可逆"
        onCancel={vi.fn()}
        onConfirm={vi.fn()}
      />
    )
    expect(queryDesktop('bottom-sheet-handle')).toBeNull()
    unmountDesktop()
  })
  it('triggers onClose and light haptic when dragged down beyond 75px threshold', () => {
    const onClose = vi.fn()
    const { getByTestId, unmount } = render(
      <BottomSheet open={true} onClose={onClose} title="手势测试">
        <div>手势测试内容</div>
      </BottomSheet>
    )
    const handle = getByTestId('bottom-sheet-handle')

    function dispatchTouch(el: HTMLElement, eventType: string, clientY?: number) {
      const evt = new Event(eventType, { bubbles: true })
      if (clientY !== undefined) {
        Object.defineProperty(evt, 'touches', {
          configurable: true,
          value: [{ clientY }]
        })
      }
      el.dispatchEvent(evt)
    }

    // 下拉未达 75px 阈值（仅移动 30px）
    act(() => {
      dispatchTouch(handle, 'touchstart', 100)
      dispatchTouch(handle, 'touchmove', 130)
      dispatchTouch(handle, 'touchend')
    })
    expect(onClose).not.toHaveBeenCalled()

    // 下拉超过 75px 阈值（移动 100px）触发关闭与触感
    act(() => {
      dispatchTouch(handle, 'touchstart', 100)
      dispatchTouch(handle, 'touchmove', 200)
      dispatchTouch(handle, 'touchend')
    })
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(hapticSpy).toHaveBeenCalledWith('light')

    unmount()
  })
})

describe('BottomSheet 焦点管理（useDialogA11y，D-20261213-008）', () => {
  beforeEach(() => {
    vi.spyOn(platform, 'triggerHaptic').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.restoreAllMocks()
    _resetBodyScrollLockForTest()
    document.body.style.overflow = ''
  })

  it('移动端 HabitDialog：打开聚焦名称输入框，Esc 关闭一次，卸载后焦点归还打开者', () => {
    vi.spyOn(detectModule, 'detectPlatform').mockReturnValue('mobile')
    const opener = document.createElement('button')
    document.body.appendChild(opener)
    opener.focus()
    expect(document.activeElement).toBe(opener)

    const onClose = vi.fn()
    const { container, unmount } = render(<HabitDialog onClose={onClose} />)
    const dialog = container.querySelector('[role="dialog"]') as HTMLElement
    expect(dialog).toBeDefined()
    const nameInput = dialog.querySelector('input[type="text"]') as HTMLInputElement
    expect(document.activeElement).toBe(nameInput)

    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    })
    expect(onClose).toHaveBeenCalledTimes(1)
    unmount()
    expect(document.activeElement).toBe(opener)
    opener.remove()
  })

  it('escEnabled=false 时 Esc 不关闭父抽屉（嵌套子弹窗场景）', () => {
    const onClose = vi.fn()
    const { unmount } = render(
      <BottomSheet open={true} onClose={onClose} title="父抽屉" escEnabled={false}>
        <div>内容</div>
      </BottomSheet>
    )
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    })
    expect(onClose).not.toHaveBeenCalled()
    unmount()
  })

  it('escEnabled=true 时 Esc 关闭', () => {
    const onClose = vi.fn()
    const { unmount } = render(
      <BottomSheet open={true} onClose={onClose} title="抽屉">
        <div>内容</div>
      </BottomSheet>
    )
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    })
    expect(onClose).toHaveBeenCalledTimes(1)
    unmount()
  })

  it('嵌套抽屉 aria-labelledby 唯一（不共用固定 bottom-sheet-title id）', () => {
    const { container, unmount } = render(
      <>
        <BottomSheet open={true} onClose={vi.fn()} title="外层">
          <div>外</div>
        </BottomSheet>
        <BottomSheet open={true} onClose={vi.fn()} title="内层">
          <div>内</div>
        </BottomSheet>
      </>
    )
    const dialogs = container.querySelectorAll('[role="dialog"]')
    expect(dialogs.length).toBe(2)
    const ids = [...dialogs].map((d) => d.getAttribute('aria-labelledby'))
    expect(ids[0]).toBeTruthy()
    expect(ids[1]).toBeTruthy()
    expect(ids[0]).not.toBe(ids[1])
    unmount()
  })
})
