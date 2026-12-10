import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { BaseDirectory } from '@tauri-apps/api/path'
import { getTranslation } from '../i18n'
import { CORRUPT_BACKUP_KEY, STATE_KEY } from '../storage/adapter'
import { useAppStore } from '../store/appStore'
import { TrayMenu } from './TrayMenu'

vi.mock('@tauri-apps/api/event', () => ({ listen: vi.fn(async () => () => {}) }))

let root: Root | undefined

async function mount() {
  const element = document.createElement('div')
  root = createRoot(element)
  await act(async () => root?.render(<TrayMenu />))
  return element
}

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  localStorage.clear()
})

afterEach(() => {
  act(() => root?.unmount())
  root = undefined
  useAppStore.setState(useAppStore.getInitialState(), true)
  document.documentElement.removeAttribute('lang')
  document.documentElement.removeAttribute('data-theme')
  localStorage.clear()
  vi.unstubAllGlobals()
})

it('uses the language and theme from a compatible older archive', async () => {
  localStorage.setItem(
    STATE_KEY,
    JSON.stringify({
      schemaVersion: 1,
      completedBlueprintIds: [],
      settings: { theme: 'oat', language: 'en' }
    })
  )
  const element = await mount()
  expect(element.textContent).toContain(getTranslation('en').tray.openMain)
  expect(document.documentElement.dataset.theme).toBe('oat')
  expect(document.documentElement.lang).toBe('en')
})

it('keeps the tray settings read-only when the archive is damaged', async () => {
  localStorage.setItem(STATE_KEY, '{ incomplete')
  await mount()

  expect(localStorage.getItem(STATE_KEY)).toBe('{ incomplete')
  expect(localStorage.getItem(CORRUPT_BACKUP_KEY)).toBeNull()
})

it('loads desktop tray appearance with one read IPC and no other FS calls', async () => {
  const archive = JSON.stringify({
    schemaVersion: 2,
    completedBlueprintIds: [],
    settings: { theme: 'fog', language: 'en' }
  })
  const invoke = vi.fn(async () => Array.from(new TextEncoder().encode(archive)))
  vi.stubGlobal('__TAURI_INTERNALS__', { invoke })

  const element = await mount()
  await act(async () => vi.dynamicImportSettled())
  expect(element.textContent).toContain(getTranslation('en').tray.openMain)
  expect(document.documentElement.dataset.theme).toBe('fog')
  expect(invoke.mock.calls).toEqual([
    [
      'plugin:fs|read_text_file',
      { path: 'blockhabit.json', options: { baseDir: BaseDirectory.AppData } },
      undefined
    ]
  ])
})
