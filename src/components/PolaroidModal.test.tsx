import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PolaroidModal } from './PolaroidModal'
import { getBlueprint } from '../logic/blueprints'
import { useAppStore } from '../store/appStore'
import { getTranslation } from '../i18n'

const zh = getTranslation('zh')

;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | null = null
let container: HTMLDivElement | null = null

beforeEach(() => {
  useAppStore.setState({
    habits: [],
    checkIns: [],
    builds: [],
    foundationNotes: {},
    settings: { theme: 'light', language: 'zh' }
  })
})

afterEach(() => {
  act(() => root?.unmount())
  container?.remove()
  root = null
  container = null
})

function renderModal() {
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  act(() => {
    root!.render(<PolaroidModal blueprint={getBlueprint('plant')} onClose={vi.fn()} />)
  })
  return container
}

describe('PolaroidModal 双面翻转（D-20261129-137）', () => {
  it('正面/背面两张画布，点击翻转按钮切换 3D 状态', () => {
    const view = renderModal()
    expect(view.querySelectorAll('.polaroid-face')).toHaveLength(2)
    const inner = view.querySelector('.polaroid-flip-inner')
    expect(inner?.classList.contains('is-flipped')).toBe(false)

    const flip = [...view.querySelectorAll('button')].find((b) =>
      b.textContent?.includes(zh.polaroid.viewBack)
    )
    expect(flip).toBeTruthy()
    act(() => (flip as HTMLButtonElement).click())
    expect(inner?.classList.contains('is-flipped')).toBe(true)
  })
})
