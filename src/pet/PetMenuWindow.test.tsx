import { it, expect, vi, afterEach } from 'vitest'
import { act } from 'react'
import { renderReact } from '../testSupport/react'
import { useAppStore } from '../store/appStore'
import { PetMenuWindow } from './PetMenuWindow'
import { getTranslation } from '../i18n'

const listeners = new Map<string, (e: { payload: unknown }) => void>()
vi.mock('@tauri-apps/api/event', () => ({
  listen: vi.fn(async (name, fn) => {
    listeners.set(name, fn)
    return () => listeners.delete(name)
  }),
  emitTo: vi.fn(async () => {})
}))
afterEach(() => {
  vi.unstubAllGlobals()
  useAppStore.setState(useAppStore.getInitialState(), true)
  document.documentElement.removeAttribute('lang')
  document.documentElement.removeAttribute('data-theme')
})
it('桌宠菜单与主窗语言、主题同步，卸载释放监听', async () => {
  vi.stubGlobal('__TAURI_INTERNALS__', {
    invoke: vi.fn(async () => {
      throw Error('no saved state')
    })
  })
  useAppStore.setState({ settings: { ...useAppStore.getState().settings, language: 'en' } })
  const view = renderReact(<PetMenuWindow />)
  try {
    await act(async () => vi.dynamicImportSettled())
    act(() => {
      listeners.get('language-changed')?.({ payload: 'zh' })
      listeners.get('theme-changed')?.({ payload: 'fog' })
    })
    expect(document.body.textContent).toContain(getTranslation('zh').settings.petGroupTitle)
    expect(document.documentElement.dataset.theme).toBe('fog')
  } finally {
    view.unmount()
  }
  await Promise.resolve()
  expect(listeners.size).toBe(0)
})

it('WebView 内部焦点变化保留今日操作，原生菜单隐藏才清空', async () => {
  vi.stubGlobal('__TAURI_INTERNALS__', {
    invoke: vi.fn(async () => {
      throw Error('no saved state')
    })
  })
  const view = renderReact(<PetMenuWindow />)
  try {
    await act(async () => vi.dynamicImportSettled())
    const t = getTranslation(useAppStore.getState().settings.language)
    const entry = Array.from(document.querySelectorAll('button')).find(
      (b) => b.textContent === t.reminder.quick.title
    )!
    await act(async () => {
      entry.click()
    })
    act(() => {
      window.dispatchEvent(new Event('blur'))
    })
    expect(document.querySelector('.quick-menu')).not.toBeNull()
    act(() => listeners.get('quick-reset')?.({ payload: null }))
    expect(document.querySelector('.quick-menu')).toBeNull()
  } finally {
    view.unmount()
  }
})
