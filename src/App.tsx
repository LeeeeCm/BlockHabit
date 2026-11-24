import { clearCubeSpriteCache } from './render/isoCube'
import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from 'react'
import { useTransient } from './platform/useTransient'
import { inTauri } from './app/inTauri'
import { TimerWatcher } from './app/TimerWatcher'
import { TitleBar } from './app/TitleBar'
import { TraySync } from './app/TraySync'
import { usePetPanelWindow } from './app/usePetPanelWindow'
import {
  currentMonitor,
  getCurrentWindow,
  LogicalPosition,
  LogicalSize,
  primaryMonitor
} from '@tauri-apps/api/window'
import { listen } from '@tauri-apps/api/event'
import {
  initPersistence,
  useAppStore,
  forceFlush,
  persistenceReady,
  isDemoMode
} from './store/appStore'
import { cacheAppearance } from './platform/appearance'
import { pickAdapter } from './storage'
import { setSoundMuted, setVolume } from './audio/sound'
import { getBlueprint } from './logic/blueprints'
import { useI18n } from './i18n'
import Today from './pages/Today'
import Build from './pages/Build'
import Showcase from './pages/Showcase'
import Stats from './pages/Stats'

// D-20261110-056 追加修正：页面用 React.lazy 会带来首次切页 ~300ms 的 Suspense 延迟提交
// （见 .tmp-perf/report.md §5）；改为静态 import，换取切页即时。只有迷你摆件仍懒加载
// （它只在迷你模式出现，且静态依赖 BuildScene）。
const MiniDeskToy = lazy(() =>
  import('./components/MiniDeskToy').then((m) => ({ default: m.MiniDeskToy }))
)
import { SettingsDialog } from './components/SettingsDialog'
import { ReminderWatcher } from './components/ReminderWatcher'
import { ReminderDialog } from './components/ReminderDialog'
import { IconBuild, IconSettings, IconShowcase, IconStats, IconToday } from './components/Icons'
import logoUrl from './assets/logo-mark.svg'
import { usePlatform } from './platform'
import { BottomTabBar, type MobileTab } from './components/BottomTabBar'
import { habitMetOnDay } from './logic/checkin'
import { useTodayKey } from './logic/useTodayKey'
import {
  PET_FLOAT_PRESET,
  clampMiniPosition,
  defaultMiniPosition,
  loadWindowLayout,
  saveWindowLayout,
  type MiniSize
} from './platform/miniWindow'

type Tab = MobileTab

export default function App() {
  const { t } = useI18n()
  const [tab, setTab] = useState<Tab>(() => {
    const tParam =
      typeof location !== 'undefined' ? new URLSearchParams(location.search).get('tab') : null
    return tParam === 'build' || tParam === 'showcase' || tParam === 'stats' ? tParam : 'today'
  })
  const [settingsOpen, setSettingsOpen] = useState<'general' | 'pet' | null>(null)
  const [petGalleryRequest, setPetGalleryRequest] = useState(0)
  const [miniMode, setMiniMode] = useState(false)
  // 提醒「开始打卡」：跳到 Today 并高亮该习惯卡片
  const [focusHabitId, setFocusHabitId] = useState<string | null>(null)
  const [reminderToast, showReminderToast] = useTransient<string>(2400)
  const { isMobile } = usePlatform()
  const hydrated = useAppStore((s) => s.hydrated)
  const miniWidgetSize = useAppStore((s) => s.settings.miniWidgetSize ?? 'standard')
  const miniWidgetAlwaysOnTop = useAppStore((s) => s.settings.miniWidgetAlwaysOnTop === true)
  const updateSettings = useAppStore((s) => s.updateSettings)
  // 演示模式没有磁盘存档，main.tsx 已同步注入内存态，视作已就绪
  const ready = hydrated || isDemoMode()
  const habits = useAppStore((s) => s.habits)
  const checkIns = useAppStore((s) => s.checkIns)
  const builds = useAppStore((s) => s.builds)
  const activeBlueprintId = useAppStore((s) => s.activeBlueprintId)

  const day = useTodayKey()
  const activeHabits = habits.filter((h) => !h.archivedAt)
  const hasUnfinishedToday =
    activeHabits.length > 0 && activeHabits.some((h) => !habitMetOnDay(h, checkIns, day))

  const bp = getBlueprint(activeBlueprintId)
  const placedCount = builds.filter((b) => b.blueprintId === activeBlueprintId).length
  const buildProgressPercent =
    bp.blocks.length > 0 ? Math.round((placedCount / bp.blocks.length) * 100) : 0

  const {
    layout: petPanel,
    setOpen: setPetPanelOpen,
    isTemporary: isPetPanelTemporary
  } = usePetPanelWindow(PET_FLOAT_PRESET)
  const miniModeRef = useRef(false)
  const miniWindowQueue = useRef<Promise<void>>(Promise.resolve())
  const pendingMiniModes = useRef(0)

  function toggleMini(enable: boolean, sizeOverride?: MiniSize): Promise<void> {
    pendingMiniModes.current += 1
    const task = miniWindowQueue.current
      .catch(() => {})
      .then(async () => {
        if (enable === miniModeRef.current) return
        if (!enable) await setPetPanelOpen(false)
        await applyMiniWindow(enable, sizeOverride)
        // 原生窗口先就位，再让桌宠菜单可交互，避免两套尺寸写入互相覆盖。
        miniModeRef.current = enable
        setMiniMode(enable)
      })
      .finally(() => {
        pendingMiniModes.current -= 1
      })
    miniWindowQueue.current = task
    return task
  }

  /** 三档 preset + 显式最小尺寸 + 位置钳制（D-20261110-059）。 */
  async function applyMiniWindow(enable: boolean, sizeOverride?: MiniSize): Promise<void> {
    const size = sizeOverride ?? useAppStore.getState().settings.miniWidgetSize ?? 'standard'
    const preset = PET_FLOAT_PRESET
    const wasMini = miniModeRef.current
    if (!inTauri) {
      updateSettings(
        enable ? { enableMiniWidget: true, miniWidgetSize: size } : { enableMiniWidget: false }
      )
      return
    }
    const win = getCurrentWindow()
    if (enable) {
      if (!wasMini) {
        // 记录主窗尺寸/位置（逻辑像素），退出时恢复
        const outer = await win.outerSize()
        const pos = await win.outerPosition().catch(() => null)
        const f = (await win.scaleFactor()) || 1
        const layout = loadWindowLayout()
        saveWindowLayout({
          ...layout,
          main: {
            w: Math.round(outer.width / f),
            h: Math.round(outer.height / f),
            ...(pos ? { x: Math.round(pos.x / f), y: Math.round(pos.y / f) } : {})
          }
        })
      }
      // 显式最小尺寸契约：先 setMinSize 再 setSize，不依赖 tauri.conf 的 900×600 隐式行为
      await win.setMinSize(new LogicalSize(preset.w, preset.h)).catch(() => {})
      await win.setSize(new LogicalSize(preset.w, preset.h))
      const monitor =
        (await currentMonitor().catch(() => null)) ?? (await primaryMonitor().catch(() => null))
      let point = loadWindowLayout().mini ?? null
      if (monitor) {
        const f = monitor.scaleFactor || 1
        const area = {
          x: monitor.workArea.position.x / f,
          y: monitor.workArea.position.y / f,
          width: monitor.workArea.size.width / f,
          height: monitor.workArea.size.height / f
        }
        point = clampMiniPosition(point ?? defaultMiniPosition(area, preset), area, preset)
        await win.setPosition(new LogicalPosition(point.x, point.y)).catch(() => {})
      } else if (point) {
        await win.setPosition(new LogicalPosition(point.x, point.y)).catch(() => {})
      }
      await win
        .setAlwaysOnTop(useAppStore.getState().settings.miniWidgetAlwaysOnTop === true)
        .catch(() => {})
      await win.setResizable(false)
      await win.setSkipTaskbar(true).catch(() => {})
      await win.setAlwaysOnTop(true).catch(() => {})
      saveWindowLayout({ ...loadWindowLayout(), mini: point ?? undefined })
      updateSettings({ enableMiniWidget: true, miniWidgetSize: size })
    } else {
      const main = loadWindowLayout().main ?? { w: 1100, h: 760 }
      await win.setResizable(true)
      await win.setMinSize(new LogicalSize(900, 600)).catch(() => {})
      await win.setSize(new LogicalSize(main.w, main.h))
      await win.setAlwaysOnTop(false)
      await win.setSkipTaskbar(false).catch(() => {})
      if (main.x !== undefined && main.y !== undefined) {
        await win.setPosition(new LogicalPosition(main.x, main.y)).catch(() => {})
      } else {
        await win.center()
      }
      updateSettings({ enableMiniWidget: false })
    }
  }

  /** 摆件置顶开关：设置持久化 + 当前窗口即时生效 */
  function toggleMiniPin() {
    const next = !useAppStore.getState().settings.miniWidgetAlwaysOnTop
    updateSettings({ miniWidgetAlwaysOnTop: next })
    if (inTauri && miniModeRef.current)
      void getCurrentWindow()
        .setAlwaysOnTop(next)
        .catch(() => {})
  }

  // 摆件使用中改尺寸：展开面板的临时大小由 usePetPanelWindow 持有。
  useEffect(() => {
    if (!inTauri || !miniModeRef.current) return
    if (isPetPanelTemporary() || pendingMiniModes.current > 0) return
    const win = getCurrentWindow()
    const preset = PET_FLOAT_PRESET
    void (async () => {
      await win.setMinSize(new LogicalSize(preset.w, preset.h)).catch(() => {})
      await win.setSize(new LogicalSize(preset.w, preset.h))
    })()
  }, [miniWidgetSize, isPetPanelTemporary])

  // 摆件使用中切换置顶：即时应用
  useEffect(() => {
    if (!inTauri || !miniModeRef.current) return
    void getCurrentWindow()
      .setAlwaysOnTop(miniWidgetAlwaysOnTop)
      .catch(() => {})
  }, [miniWidgetAlwaysOnTop])

  // 摆件拖动后持久化位置（独立验证 P2-2）：节流 400ms，只存设备本地
  useEffect(() => {
    if (!inTauri || !miniMode) return
    const win = getCurrentWindow()
    let timer: number | undefined
    let disposed = false
    const persistPosition = async () => {
      if (isPetPanelTemporary() || pendingMiniModes.current > 0) return
      const f = (await win.scaleFactor().catch(() => 1)) || 1
      const pos = await win.outerPosition().catch(() => null)
      if (!pos || disposed || isPetPanelTemporary()) return
      const layout = loadWindowLayout()
      saveWindowLayout({
        ...layout,
        mini: { x: Math.round(pos.x / f), y: Math.round(pos.y / f) }
      })
    }
    const schedule = () => {
      if (timer) window.clearTimeout(timer)
      if (!isPetPanelTemporary()) timer = window.setTimeout(() => void persistPosition(), 400)
    }
    const unlistenPromise = win.onMoved(schedule)
    return () => {
      disposed = true
      if (timer) window.clearTimeout(timer)
      void unlistenPromise.then((unlisten) => unlisten()).catch(() => {})
    }
  }, [miniMode, isPetPanelTemporary])

  /** 先恢复主窗尺寸再收进托盘，避免下次唤起仍卡在桌宠尺寸。 */
  async function handleWindowCloseRequest(): Promise<void> {
    if (miniModeRef.current || pendingMiniModes.current > 0) await toggleMini(false)
    if (inTauri) await getCurrentWindow().hide()
  }

  useEffect(() => {
    if (tab !== 'build') setPetGalleryRequest(0)
  }, [tab])

  useEffect(() => {
    void initPersistence(pickAdapter())
  }, [])
  // 常驻悬浮件：hydration 完成后按设置自动进入迷你模式（手动退出时写回 false，下次不再自启）
  useEffect(() => {
    let cancelled = false
    void (async () => {
      await persistenceReady
      if (cancelled) return
      if (useAppStore.getState().settings.enableMiniWidget === true && !miniMode) {
        void toggleMini(true)
      }
    })()
    return () => {
      cancelled = true
    }
    // 仅挂载时判定一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  // 静音开关持久化：settings.soundMuted 单向驱动音频引擎
  const soundMutedSetting = useAppStore((s) => s.settings.soundMuted)
  useEffect(() => {
    setSoundMuted(soundMutedSetting === true)
  }, [soundMutedSetting])
  const volumeSetting = useAppStore((s) => s.settings.volume)
  useEffect(() => {
    setVolume(typeof volumeSetting === 'number' ? volumeSetting : 100)
  }, [volumeSetting])

  // 主题/语言副作用：store 只存状态，DOM 与跨窗口事件由这里驱动
  const themeSetting = useAppStore((s) => s.settings.theme)
  const langSetting = useAppStore((s) => s.settings.language)
  useEffect(() => {
    document.documentElement.dataset.theme = themeSetting
    clearCubeSpriteCache()
  }, [themeSetting])
  useEffect(() => {
    document.documentElement.dataset.win = miniMode ? 'pet' : ''
  }, [miniMode])
  useEffect(() => {
    document.documentElement.lang = langSetting
  }, [langSetting])
  // 回写首帧缓存（main.tsx 在 React 挂载前读取），消除下次启动的主题/语言闪变
  useEffect(() => {
    cacheAppearance(themeSetting, langSetting)
  }, [themeSetting, langSetting])
  useEffect(() => {
    if (!inTauri) return
    void import('@tauri-apps/api/event').then(({ emit }) => emit('theme-changed', themeSetting))
  }, [themeSetting])
  useEffect(() => {
    if (!inTauri) return
    void import('@tauri-apps/api/event').then(({ emit }) => emit('language-changed', langSetting))
  }, [langSetting])

  // 存档保存失败感知：首次失败弹提示，10s 去抖避免持续失败时轰炸
  const saveError = useAppStore((s) => s.saveError)
  const [saveErrorVisible, setSaveErrorVisible] = useState(false)
  const saveErrorShownAtRef = useRef(0)
  useEffect(() => {
    if (!saveError) {
      setSaveErrorVisible(false)
      return
    }
    if (Date.now() - saveErrorShownAtRef.current > 10_000) {
      saveErrorShownAtRef.current = Date.now()
      setSaveErrorVisible(true)
    }
  }, [saveError])

  // 存档来自更高版本：本会话挂起持久化，提示用户升级
  const needsUpgrade = useAppStore((s) => s.needsUpgrade)
  // 读档失败：本会话已挂起持久化（避免空态覆盖真实存档），必须让用户知道
  const loadFailed = useAppStore((s) => s.loadFailed)
  // 存档损坏：原文已备份，必须以空态启动但提示用户
  const dataCorrupt = useAppStore((s) => s.dataCorrupt)

  // 托盘退出握手：Rust 发起退出 → 前端 flush 存档 → 确认 → Rust 退出（1.5s 超时强退兜底）
  useEffect(() => {
    if (!inTauri) return
    let disposed = false
    let stop: (() => void) | undefined
    void (async () => {
      const unlisten = await listen('app-quit-requested', () => {
        void (async () => {
          // 等待 flush 的写入真正完成（含 Tauri 端 rename）后再放行退出
          try {
            await forceFlush()
          } finally {
            try {
              const { invoke } = await import('@tauri-apps/api/core')
              await invoke('confirm_quit')
            } catch {
              // Rust 侧超时强退兜底
            }
          }
        })()
      })
      if (disposed) unlisten()
      else stop = unlisten
    })()
    return () => {
      disposed = true
      stop?.()
    }
  }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const tag = target?.tagName?.toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable)
        return
      // 弹窗打开时不响应全局快捷键
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return
      if ((e.ctrlKey || e.metaKey) && e.key === ',') {
        e.preventDefault()
        setSettingsOpen('general')
        return
      }
      if (e.key === '1') setTab('today')
      else if (e.key === '2') setTab('build')
      else if (e.key === '3') setTab('showcase')
      else if (e.key === '4') setTab('stats')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const tabs: Array<[Tab, string, ComponentType<{ size?: number }>]> = [
    ['today', t.nav.today, IconToday],
    ['build', t.nav.build, IconBuild],
    ['showcase', t.nav.showcase, IconShowcase],
    ['stats', t.nav.stats, IconStats]
  ]
  // 水合门（D-20261110-056）：读档完成前不渲染空态，避免「空态一闪 → 真实习惯」的闪变
  if (!ready) {
    return <div className="app" aria-busy="true" />
  }

  const preview = PET_FLOAT_PRESET
  const desktopPet = miniMode ? (
    <div
      className="app"
      data-win="pet"
      style={{
        height: '100vh',
        padding: 0,
        background: 'transparent',
        display: inTauri ? 'block' : 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}
    >
      <div
        style={
          inTauri
            ? { height: '100vh' }
            : {
                width: petPanel?.w ?? preview.w,
                height: petPanel?.h ?? preview.h,
                maxWidth: '100vw',
                maxHeight: '100vh'
              }
        }
      >
        <Suspense fallback={<div style={{ height: '100vh', background: 'var(--bg)' }} />}>
          <MiniDeskToy
            size={miniWidgetSize}
            pinned={miniWidgetAlwaysOnTop}
            onTogglePin={toggleMiniPin}
            onExpand={() => void toggleMini(false)}
            onToday={() => {
              setTab('today')
              void toggleMini(false)
            }}
            onSettings={() => {
              void toggleMini(false).then(() => setSettingsOpen('pet'))
            }}
            onPanelChange={(open) => {
              if (!open || pendingMiniModes.current === 0) void setPetPanelOpen(open)
            }}
            panelArrangement={petPanel?.arrangement}
            floating
            onClose={handleWindowCloseRequest}
          />
        </Suspense>
      </div>
    </div>
  ) : null

  return (
    <>
      {inTauri && <TraySync />}
      <TimerWatcher preferPet={miniMode} />
      <ReminderWatcher preferPet={miniMode} />
      {desktopPet ?? (
        <div className={`app ${isMobile ? 'mobile-app-root' : ''}`}>
          {isMobile ? (
            <header
              className="mobile-header"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: 'max(12px, var(--sat))',
                paddingBottom: '12px',
                paddingLeft: '16px',
                paddingRight: '16px',
                background: 'color-mix(in srgb, var(--surface) 85%, transparent)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                borderBottom: '1px solid var(--line)',
                flexShrink: 0,
                zIndex: 80
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <img src={logoUrl} alt="BlockHabit" width={24} height={24} />
                <span
                  style={{
                    fontSize: 'var(--fs-title)',
                    fontWeight: 700,
                    fontFamily: "'Rubik', sans-serif"
                  }}
                >
                  {tabs.find(([id]) => id === tab)?.[1] ?? 'BlockHabit'}
                </span>
              </div>
              <button
                className="icon-btn"
                title={t.titlebar.settings}
                aria-label={t.titlebar.settings}
                onClick={() => setSettingsOpen('general')}
                style={{
                  width: 44,
                  height: 44,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <IconSettings size={20} />
              </button>
            </header>
          ) : (
            <TitleBar
              onSettings={() => setSettingsOpen('general')}
              onToggleMini={() => void toggleMini(true, miniWidgetSize)}
              onRequestClose={() => void handleWindowCloseRequest()}
            />
          )}
          <main
            className={`content ${isMobile ? 'mobile-content-area' : ''}`}
            style={isMobile ? { paddingTop: 12 } : undefined}
          >
            {tab === 'today' && (
              <Today
                onCelebrate={() => setTab('build')}
                onGoBuild={() => setTab('build')}
                focusHabitId={focusHabitId}
                onFocusConsumed={() => setFocusHabitId(null)}
              />
            )}
            {tab === 'build' && (
              <Build key={petGalleryRequest} openPetGallery={petGalleryRequest > 0} />
            )}
            {tab === 'showcase' && <Showcase />}
            {tab === 'stats' && <Stats />}
          </main>
          {isMobile ? (
            <BottomTabBar
              currentTab={tab}
              onChange={(nextTab) => setTab(nextTab)}
              hasUnfinishedToday={hasUnfinishedToday}
              buildProgressPercent={buildProgressPercent}
            />
          ) : (
            <nav className="tabbar">
              {tabs.map(([id, label, Icon], index) => (
                <button
                  key={id}
                  className={tab === id ? 'active' : ''}
                  aria-current={tab === id ? 'page' : undefined}
                  title={t.common.shortcut(label, String(index + 1))}
                  onClick={() => setTab(id)}
                >
                  <Icon size={21} />
                  {label}
                </button>
              ))}
            </nav>
          )}
          {needsUpgrade && (
            <div className="toast" style={{ zIndex: 2000, whiteSpace: 'normal', maxWidth: '80vw' }}>
              {t.settings.needsUpgradeToast}
            </div>
          )}
          {saveErrorVisible && (
            <div className="toast" style={{ zIndex: 2000 }}>
              {t.settings.saveFailedToast}
            </div>
          )}
          {loadFailed && (
            <div className="toast" style={{ zIndex: 2000, whiteSpace: 'normal', maxWidth: '80vw' }}>
              {t.settings.loadFailedToast}
            </div>
          )}
          {dataCorrupt && (
            <div className="toast" style={{ zIndex: 2000, whiteSpace: 'normal', maxWidth: '80vw' }}>
              {t.settings.corruptRecoveredToast}
            </div>
          )}
          {settingsOpen && (
            <SettingsDialog
              openPetModels={settingsOpen === 'pet'}
              onClose={() => setSettingsOpen(null)}
              onOpenPetBlueprints={() => {
                setSettingsOpen(null)
                setPetGalleryRequest((request) => request + 1)
                setTab('build')
              }}
            />
          )}
          <ReminderDialog
            onStart={(habitId) => {
              setTab('today')
              setFocusHabitId(habitId)
            }}
            onToast={(text) => {
              showReminderToast(text, 2400)
            }}
          />
          {reminderToast && <div className="toast">{reminderToast}</div>}
        </div>
      )}
    </>
  )
}
