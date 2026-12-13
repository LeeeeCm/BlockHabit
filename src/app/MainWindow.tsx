import App from '../App'
import { SyncProvider } from '../sync/SyncProvider'

/**
 * 主窗口入口元素（D-20261213-007）：SyncProvider + App 的组合。
 * 独立成模块让 main.tsx 按窗口标签动态 import —— tray/pet/pet-menu 三个辅助窗口
 * 不再把主窗的全部代码打进自己的首包。导出元素而非组件：
 * 调用方 await import 完成后直接挂载（不用 React.lazy/Suspense，
 * 避免首屏在 Suspense fallback 上悬空约 300ms）。
 */
export const mainWindow = (
  <SyncProvider>
    <App />
  </SyncProvider>
)
