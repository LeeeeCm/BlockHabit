import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { usePlatform } from './usePlatform'
import * as detectModule from './detect'

/**
 * D-20261213-007 / T-067：usePlatform 共享单一 resize 监听。
 * 多个消费者只挂一个 window resize listener；最后一个卸载时才移除。
 */
;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function Probe({ tag }: { tag: string }) {
  const { platform } = usePlatform()
  return <output data-tag={tag}>{platform}</output>
}

describe('usePlatform 共享 resize 监听（T-067）', () => {
  let root: Root | null = null
  let container: HTMLDivElement | null = null

  afterEach(() => {
    act(() => root?.unmount())
    container?.remove()
    root = null
    container = null
    vi.restoreAllMocks()
  })

  it('多个消费者共用一个 resize 监听，全部卸载后移除', () => {
    const addSpy = vi.spyOn(window, 'addEventListener')
    const removeSpy = vi.spyOn(window, 'removeEventListener')
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    act(() => {
      root!.render(
        <>
          <Probe tag="a" />
          <Probe tag="b" />
          <Probe tag="c" />
        </>
      )
    })
    const resizeAdds = addSpy.mock.calls.filter((c) => c[0] === 'resize').length
    expect(resizeAdds).toBe(1)
    act(() => root?.unmount())
    root = null
    const resizeRemoves = removeSpy.mock.calls.filter((c) => c[0] === 'resize').length
    expect(resizeRemoves).toBe(1)
  })

  it('resize 后平台类型随 detectPlatform 切换（coarse touch 变更）', () => {
    vi.spyOn(detectModule, 'detectPlatform').mockReturnValue('desktop')
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    act(() => {
      root!.render(<Probe tag="x" />)
    })
    expect(container.textContent).toBe('desktop')
    vi.spyOn(detectModule, 'detectPlatform').mockReturnValue('mobile')
    act(() => {
      window.dispatchEvent(new Event('resize'))
    })
    expect(container.textContent).toBe('mobile')
  })
})
