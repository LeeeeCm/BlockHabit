import React from 'react'
import ReactDOM from 'react-dom/client'
import { ErrorBoundary } from './components/ErrorBoundary'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { initSmoothScroll } from './platform/smoothScroll'
import { applyCachedAppearance } from './platform/appearance'
import { installGlobalErrorHandlers } from './platform/errorLog'
import { applyDemoCastleState, markDemoMode, useAppStore } from './store/appStore'
import { inTauri } from './platform/runtime'
// Rubik 只装 latin + latin-ext 两个子集（E1）：应用是中/英双语，阿拉伯/西里尔/希伯来/越南语
// 子集从未被请求过。用子集 CSS 替代全量子集 inline，安装包里少 32 个字体文件（约 0.4MB）。
import './rubik.css'
// MiSans 只保留实际会被渲染的两个字重（E1）：Medium(500) 与 Bold(700)。
// 依据：浏览器实测（performance resource 时间线）在今日/建造/展台/统计/设置全部页面只请求
// MiSans-Medium 与 MiSans-Bold；Regular 与 Semibold 从未被下载 —— 保留它们只是在安装包里
// 白扛 2 × 1.93MB。详见 design/records/D-20261110-014。
import 'misans/lib/Normal/MiSans-Medium.min.css'
import 'misans/lib/Normal/MiSans-Bold.min.css'
import './theme.css'
import './mobile.css'
import './components/ui.css'

// 全局错误捕获先于一切初始化：启动阶段任何未捕获异常 / 未处理 Promise 拒绝都要落进本地崩溃日志
installGlobalErrorHandlers()

// 首帧外观（C8）：React 挂载前先套用上次的主题/语言，消除暗色/燕麦/雾灰主题的启动闪白
applyCachedAppearance()

const windowLabel = inTauri ? getCurrentWindow().label : ''
const isTrayMenu = windowLabel === 'tray-menu'
const isPet = windowLabel === 'pet'
const isPetMenu = windowLabel === 'pet-menu'
const petPreview =
  !inTauri &&
  typeof location !== 'undefined' &&
  new URLSearchParams(location.search).has('pet-preview')

if (windowLabel === 'reminder-card') {
  document.documentElement.dataset.win = 'reminder-card'
} else if (isTrayMenu) {
  document.documentElement.dataset.win = 'tray-menu'
} else if (isPet || petPreview) {
  document.documentElement.dataset.win = 'pet'
} else if (isPetMenu) {
  document.documentElement.dataset.win = 'pet-menu'
} else {
  document.getElementById('root')?.classList.add('main-root')
  initSmoothScroll()
}

// 演示模式：?demo-castle 在内存中注入一座已建成的城堡，不读写本地存档
if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('demo-castle')) {
  markDemoMode()
  applyDemoCastleState()
}

// dev 调试钩子：CDP/控制台可直接检查应用正在使用的同一 store 实例
if (import.meta.env.DEV) {
  ;(window as unknown as Record<string, unknown>).__blockhabitStore = useAppStore
}

// D-20261213-007：四个窗口分支启动时才加载各自的包 —— 辅助窗口不再背主窗的全部代码。
// 只切窗口入口，不做标签页级懒加载（路由口径见 D-20261110-056）。
// 复核更正：不用 React.lazy/Suspense —— 实测 Suspense fallback 让首屏悬空约 300ms
// （main chunk finished 94ms，首卡却 392.4ms）；改为 await import 完成后直接挂载。
async function loadWindow(): Promise<React.ReactNode> {
  if (windowLabel === 'reminder-card') {
    const { ReminderCard } = await import('./components/ReminderCard')
    return <ReminderCard />
  }
  if (isTrayMenu) {
    const { TrayMenu } = await import('./components/TrayMenu')
    return <TrayMenu />
  }
  if (isPet || petPreview) {
    const { PetWindow } = await import('./pet/PetWindow')
    return <PetWindow preview={petPreview} />
  }
  if (isPetMenu) {
    const { PetMenuWindow } = await import('./pet/PetMenuWindow')
    return <PetMenuWindow />
  }
  return (await import('./app/MainWindow')).mainWindow
}

function mount(screen: React.ReactNode): void {
  ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <ErrorBoundary variant={isTrayMenu ? 'tray' : 'full'}>
      <React.StrictMode>{screen}</React.StrictMode>
    </ErrorBoundary>
  )
}

void loadWindow().then(mount, (error: unknown) => {
  // 入口 chunk 加载失败（如磁盘损坏/更新中替换文件）：挂载一个即抛组件，
  // 让 ErrorBoundary 的统一兜底文案接管，而不是白屏无日志。
  function StartupFailure(): never {
    throw error
  }
  mount(<StartupFailure />)
})
