/**
 * Tauri 运行时判定的唯一入口（D-20261130-143）。
 * 浏览器预览/jsdom 没有 `__TAURI_INTERNALS__`，所有平台通道据此回退。
 */
export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window
}

/** 启动期常量视图（App 层在模块加载时决定是否挂载桌面专属组件） */
export const inTauri = isTauriRuntime()
