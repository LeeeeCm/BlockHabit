import { createLocalStorageAdapter, type StorageAdapter } from './adapter'
import { createTauriStorageAdapter } from './tauriStorage'
import { isTauriRuntime } from '../platform/runtime'

export { createLocalStorageAdapter, STATE_KEY, SCHEMA_VERSION } from './adapter'
export { createTauriStorageAdapter } from './tauriStorage'

/** Tauri 环境用 appData JSON 文件，浏览器回退 localStorage（tauriStorage 内部懒加载 tauri 模块） */
export function pickAdapter(): StorageAdapter {
  return isTauriRuntime() ? createTauriStorageAdapter() : createLocalStorageAdapter()
}
