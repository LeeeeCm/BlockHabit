import { afterEach, beforeEach, describe, it, expect } from 'vitest'
import { findScrollableParent, initSmoothScroll } from './smoothScroll'
import { vi } from 'vitest'

describe('smoothScroll', () => {
  it('finds scrollable parent container with overflow-y auto', () => {
    const parent = document.createElement('div')
    parent.style.overflowY = 'auto'
    Object.defineProperty(parent, 'clientHeight', { value: 200, configurable: true })
    Object.defineProperty(parent, 'scrollHeight', { value: 600, configurable: true })

    const child = document.createElement('div')
    parent.appendChild(child)
    document.body.appendChild(parent)

    const found = findScrollableParent(child)
    expect(found).toBe(parent)

    document.body.removeChild(parent)
  })

  it('returns null if element has no scrollable parent', () => {
    const nonScrollable = document.createElement('div')
    document.body.appendChild(nonScrollable)

    const found = findScrollableParent(nonScrollable)
    expect(found).toBeNull()

    document.body.removeChild(nonScrollable)
  })

  it('does not fall back to the page behind an open modal', () => {
    const content = document.createElement('div')
    content.className = 'content'
    content.style.overflowY = 'auto'
    Object.defineProperty(content, 'clientHeight', { value: 200, configurable: true })
    Object.defineProperty(content, 'scrollHeight', { value: 800, configurable: true })
    document.body.appendChild(content)

    const overlay = document.createElement('div')
    overlay.className = 'overlay'
    const dialog = document.createElement('div')
    dialog.setAttribute('role', 'dialog')
    const body = document.createElement('div')
    dialog.appendChild(body)
    overlay.appendChild(dialog)
    document.body.appendChild(overlay)

    const teardown = initSmoothScroll()
    const ev = new WheelEvent('wheel', {
      deltaY: 100,
      deltaMode: 0,
      cancelable: true,
      bubbles: true
    })
    body.dispatchEvent(ev)

    expect(findScrollableParent(body)).toBeNull()
    expect(ev.defaultPrevented).toBe(true)
    expect(content.scrollTop).toBe(0)

    teardown()
    document.body.removeChild(overlay)
    document.body.removeChild(content)
  })

  it('finds the dialog body instead of the page behind it', () => {
    const content = document.createElement('div')
    content.className = 'content'
    content.style.overflowY = 'auto'
    Object.defineProperty(content, 'clientHeight', { value: 200, configurable: true })
    Object.defineProperty(content, 'scrollHeight', { value: 800, configurable: true })
    document.body.appendChild(content)

    const overlay = document.createElement('div')
    overlay.className = 'overlay'
    const dialog = document.createElement('div')
    dialog.setAttribute('role', 'dialog')
    const dialogBody = document.createElement('div')
    dialogBody.className = 'dialog-body'
    dialogBody.style.overflowY = 'auto'
    Object.defineProperty(dialogBody, 'clientHeight', { value: 100, configurable: true })
    Object.defineProperty(dialogBody, 'scrollHeight', { value: 500, configurable: true })
    dialog.appendChild(dialogBody)
    overlay.appendChild(dialog)
    document.body.appendChild(overlay)

    expect(findScrollableParent(dialogBody)).toBe(dialogBody)

    document.body.removeChild(overlay)
    document.body.removeChild(content)
  })

  it('initializes and unregisters cleanly', () => {
    const teardown = initSmoothScroll()
    expect(typeof teardown).toBe('function')
    teardown()
  })
})

describe('滚轮分流（D-20261119-001 / D-20261213-001）', () => {
  let container: HTMLDivElement | null = null
  let teardown: (() => void) | null = null
  let matchMediaBackup: typeof window.matchMedia

  function makeScrollable() {
    const el = document.createElement('div')
    el.style.overflowY = 'auto'
    Object.defineProperty(el, 'clientHeight', { value: 200, configurable: true })
    Object.defineProperty(el, 'scrollHeight', { value: 600, configurable: true })
    el.scrollTop = 100
    document.body.appendChild(el)
    return el
  }

  function dispatchWheel(
    target: HTMLElement,
    init: { deltaX?: number; deltaY?: number; deltaMode?: number }
  ) {
    const ev = new WheelEvent('wheel', {
      deltaX: init.deltaX ?? 0,
      deltaY: init.deltaY ?? 0,
      deltaMode: init.deltaMode ?? 0,
      cancelable: true,
      bubbles: true
    })
    target.dispatchEvent(ev)
    return ev
  }

  beforeEach(() => {
    matchMediaBackup = window.matchMedia
    container = makeScrollable()
    teardown = initSmoothScroll()
  })

  afterEach(() => {
    teardown?.()
    teardown = null
    if (container) document.body.removeChild(container)
    container = null
    window.matchMedia = matchMediaBackup
  })

  it('纯横向滚轮 (80, 0)：不拦截、不步进', () => {
    const ev = dispatchWheel(container!, { deltaX: 80, deltaY: 0 })
    expect(ev.defaultPrevented).toBe(false)
    expect(container!.scrollTop).toBe(100)
  })

  it('触控板微位移 (0, 1) 像素模式：不拦截', () => {
    const ev = dispatchWheel(container!, { deltaX: 0, deltaY: 1, deltaMode: 0 })
    expect(ev.defaultPrevented).toBe(false)
  })

  it('离散鼠标滚轮 (0, 120)：拦截并归一化步进', () => {
    const ev = dispatchWheel(container!, { deltaX: 0, deltaY: 120 })
    expect(ev.defaultPrevented).toBe(true)
  })

  it('减少动态效果下 (0, 120)：不拦截', () => {
    window.matchMedia = ((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false
    })) as typeof window.matchMedia
    const ev = dispatchWheel(container!, { deltaX: 0, deltaY: 120 })
    expect(ev.defaultPrevented).toBe(false)
  })

  it('减少动态效果下弹窗内无滚动区仍拦截（滚动链守卫保留）', () => {
    window.matchMedia = ((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false
    })) as typeof window.matchMedia
    const overlay = document.createElement('div')
    overlay.className = 'overlay'
    const body = document.createElement('div')
    overlay.appendChild(body)
    document.body.appendChild(overlay)
    const ev = dispatchWheel(body, { deltaX: 0, deltaY: 120 })
    expect(ev.defaultPrevented).toBe(true)
    document.body.removeChild(overlay)
  })
})

describe('插值移交原生时的清理（D-20261213-001 复核）', () => {
  function setupScrollable() {
    const content = document.createElement('div')
    content.className = 'content'
    content.style.overflowY = 'auto'
    Object.defineProperty(content, 'clientHeight', { value: 200, configurable: true })
    Object.defineProperty(content, 'scrollHeight', { value: 800, configurable: true })
    document.body.appendChild(content)
    return content
  }

  function wheelOn(el: HTMLElement, init: WheelEventInit) {
    const ev = new WheelEvent('wheel', { cancelable: true, bubbles: true, ...init })
    el.dispatchEvent(ev)
    return ev
  }

  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
    document.body.replaceChildren()
  })

  it('减少动态在插值进行中开启：取消未决 rAF，原生滚动不被拉扯', () => {
    const content = setupScrollable()
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame')
    const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame')
    const teardown = initSmoothScroll()

    // 离散滚轮步进启动插值
    wheelOn(content, { deltaY: 100, deltaMode: 1 })
    expect(rafSpy).toHaveBeenCalled()

    // 用户中途打开减少动态：下一次滚轮输入走原生，且必须取消未决帧
    const originalMatchMedia = window.matchMedia
    window.matchMedia = ((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      onchange: null,
      dispatchEvent: vi.fn()
    })) as unknown as typeof window.matchMedia
    try {
      wheelOn(content, { deltaY: 100, deltaMode: 1 })
      expect(cancelSpy).toHaveBeenCalled()
    } finally {
      window.matchMedia = originalMatchMedia
    }

    teardown()
    rafSpy.mockRestore()
    cancelSpy.mockRestore()
  })

  it('触控板微位移（像素模式 < 40）移交原生：取消未决 rAF', () => {
    const content = setupScrollable()
    const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame')
    const teardown = initSmoothScroll()

    // 先离散滚轮启动插值
    wheelOn(content, { deltaY: 100, deltaMode: 1 })
    cancelSpy.mockClear()

    // 紧接触控板微位移：插值被取消，浏览器原生接管
    wheelOn(content, { deltaY: 12, deltaMode: 0 })
    expect(cancelSpy).toHaveBeenCalled()

    teardown()
    cancelSpy.mockRestore()
  })

  it('teardown 取消未决 rAF 且清空状态（后续 wheel 不再写陈旧插值）', () => {
    const content = setupScrollable()
    const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame')
    const teardown = initSmoothScroll()
    wheelOn(content, { deltaY: 100, deltaMode: 1 })
    teardown()
    expect(cancelSpy).toHaveBeenCalled()
    cancelSpy.mockRestore()
  })
})

describe('插值中途切换减少动态效果（D-20261213-008）', () => {
  it('reduce 中途开启：下一帧取消活动插值且 scrollTop 不再变化（无需新滚轮输入）', () => {
    let reduced = false
    const matchMediaBackup = window.matchMedia
    window.matchMedia = ((query: string) => ({
      matches: query.includes('prefers-reduced-motion') ? reduced : false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false
    })) as typeof window.matchMedia

    // 手动接管 rAF：捕获帧回调而不自动执行
    const pending: FrameRequestCallback[] = []
    const rafBackup = window.requestAnimationFrame
    const cafBackup = window.cancelAnimationFrame
    let nextId = 1
    const ids = new Map<number, FrameRequestCallback>()
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      const id = nextId++
      ids.set(id, cb)
      pending.push(cb)
      return id
    })
    vi.stubGlobal('cancelAnimationFrame', (id: number) => {
      ids.delete(id)
    })

    const el = document.createElement('div')
    el.style.overflowY = 'auto'
    Object.defineProperty(el, 'clientHeight', { value: 200, configurable: true })
    Object.defineProperty(el, 'scrollHeight', { value: 600, configurable: true })
    el.scrollTop = 100
    document.body.appendChild(el)

    const teardown = initSmoothScroll()
    try {
      // 非 reduce：滚轮被拦截，插值开始
      const ev = new WheelEvent('wheel', {
        deltaY: 120,
        deltaMode: 0,
        cancelable: true,
        bubbles: true
      })
      el.dispatchEvent(ev)
      expect(ev.defaultPrevented).toBe(true)
      expect(pending.length).toBe(1)

      // 执行第一帧：scrollTop 向目标推进
      const before1 = el.scrollTop
      pending.shift()!(16)
      const afterFirst = el.scrollTop
      expect(afterFirst).not.toBe(before1)

      // 中途开启 reduce，无任何新输入；下一帧必须取消插值且不再移动
      reduced = true
      const mid = el.scrollTop
      const next = pending.shift()
      expect(next).toBeDefined()
      next!(16)
      expect(el.scrollTop).toBe(mid)
      // 已取消：不应再排新帧
      expect(pending.length).toBe(0)
    } finally {
      teardown()
      vi.stubGlobal('requestAnimationFrame', rafBackup)
      vi.stubGlobal('cancelAnimationFrame', cafBackup)
      window.matchMedia = matchMediaBackup
      document.body.removeChild(el)
    }
  })
})
