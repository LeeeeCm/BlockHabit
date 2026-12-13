import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const boot = vi.hoisted(() => ({
  desktop: false,
  label: '',
  createRoot: vi.fn(),
  render: vi.fn(),
  getCurrentWindow: vi.fn(),
  installErrorHandlers: vi.fn(),
  applyAppearance: vi.fn(),
  smoothScroll: vi.fn(),
  markDemo: vi.fn(),
  seedDemo: vi.fn(),
  store: {},
  App: () => null,
  TrayMenu: () => null,
  PetWindow: () => null,
  PetMenuWindow: () => null,
  SyncProvider: () => null,
  ErrorBoundary: () => null
}))

vi.mock('react-dom/client', () => ({ default: { createRoot: boot.createRoot } }))
vi.mock('@tauri-apps/api/window', () => ({ getCurrentWindow: boot.getCurrentWindow }))
vi.mock('./platform/runtime', () => ({
  get inTauri() {
    return boot.desktop
  }
}))
vi.mock('./App', () => ({ default: boot.App }))
vi.mock('./components/TrayMenu', () => ({ TrayMenu: boot.TrayMenu }))
vi.mock('./pet/PetWindow', () => ({ PetWindow: boot.PetWindow }))
vi.mock('./pet/PetMenuWindow', () => ({ PetMenuWindow: boot.PetMenuWindow }))
vi.mock('./sync/SyncProvider', () => ({ SyncProvider: boot.SyncProvider }))
vi.mock('./components/ErrorBoundary', () => ({ ErrorBoundary: boot.ErrorBoundary }))
vi.mock('./platform/appearance', () => ({ applyCachedAppearance: boot.applyAppearance }))
vi.mock('./platform/errorLog', () => ({ installGlobalErrorHandlers: boot.installErrorHandlers }))
vi.mock('./platform/smoothScroll', () => ({ initSmoothScroll: boot.smoothScroll }))
vi.mock('./store/appStore', () => ({
  markDemoMode: boot.markDemo,
  applyDemoCastleState: boot.seedDemo,
  useAppStore: boot.store
}))

interface View {
  type: unknown
  props: { children?: ReactNode; variant?: string; preview?: boolean }
}

function mountedView() {
  expect(boot.createRoot).toHaveBeenCalledExactlyOnceWith(document.getElementById('root'))
  expect(boot.render).toHaveBeenCalledOnce()
  const boundary = boot.render.mock.calls[0][0] as View
  const strictMode = boundary.props.children as View
  return { boundary, screen: strictMode.props.children as View }
}

beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  boot.desktop = false
  boot.label = ''
  boot.getCurrentWindow.mockImplementation(() => ({ label: boot.label }))
  boot.createRoot.mockReturnValue({ render: boot.render })
  document.body.innerHTML = '<div id="root"></div>'
  history.replaceState(null, '', '/')
  delete document.documentElement.dataset.win
})

afterEach(() => {
  document.body.replaceChildren()
  delete document.documentElement.dataset.win
  Reflect.deleteProperty(window, '__blockhabitStore')
  history.replaceState(null, '', '/')
})

describe('application startup', () => {
  it.each([
    { label: 'tray-menu', variant: 'tray', win: 'tray-menu', screen: boot.TrayMenu },
    { label: 'pet', variant: 'full', win: 'pet', screen: boot.PetWindow },
    { label: 'pet-menu', variant: 'full', win: 'pet-menu', screen: boot.PetMenuWindow },
    { label: 'main', variant: 'full', win: undefined, screen: boot.SyncProvider }
  ])('routes the $label Tauri window', async ({ label, variant, win, screen }) => {
    boot.desktop = true
    boot.label = label
    await import('./main')
    await vi.dynamicImportSettled()

    const app = mountedView()
    expect(boot.getCurrentWindow).toHaveBeenCalledOnce()
    expect(app.boundary.type).toBe(boot.ErrorBoundary)
    expect(app.boundary.props.variant).toBe(variant)
    expect(app.screen.type).toBe(screen)
    expect(document.documentElement.dataset.win).toBe(win)
    if (label === 'main') {
      expect((app.screen.props.children as View).type).toBe(boot.App)
      expect(boot.smoothScroll).toHaveBeenCalledOnce()
    } else {
      expect(boot.smoothScroll).not.toHaveBeenCalled()
    }
    if (label === 'pet') expect(app.screen.props.preview).toBe(false)
  })

  it('boots the browser pet preview without a Tauri API call', async () => {
    history.replaceState(null, '', '/?pet-preview=1')
    await import('./main')
    await vi.dynamicImportSettled()
    const { screen } = mountedView()

    expect(boot.getCurrentWindow).not.toHaveBeenCalled()
    expect(screen.type).toBe(boot.PetWindow)
    expect(screen.props.preview).toBe(true)
    expect(document.documentElement.dataset.win).toBe('pet')
  })

  it('installs error capture and appearance before mounting the browser demo', async () => {
    history.replaceState(null, '', '/?demo-castle=1')
    await import('./main')
    await vi.dynamicImportSettled()
    const { screen } = mountedView()

    expect(screen.type).toBe(boot.SyncProvider)
    expect(boot.installErrorHandlers).toHaveBeenCalledBefore(boot.applyAppearance)
    expect(boot.applyAppearance).toHaveBeenCalledBefore(boot.render)
    expect(boot.markDemo).toHaveBeenCalledExactlyOnceWith()
    expect(boot.markDemo).toHaveBeenCalledBefore(boot.seedDemo)
    expect(boot.seedDemo).toHaveBeenCalledBefore(boot.render)
    expect(boot.getCurrentWindow).not.toHaveBeenCalled()
  })
})
