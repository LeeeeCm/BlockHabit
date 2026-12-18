/**
 * 全局快捷键：唤起主窗并回到今日页（D-20261124-086）。
 *
 * 默认不注册；只有设置里显式开启才调用。非 Tauri 环境（浏览器预览 / 测试）直接降级。
 * 失败不抛错：调用方据此把设置回滚并提示，避免出现「开关开着但按了没反应」。
 */

import { isTauriRuntime } from './runtime'

export const QUICK_CHECKIN_SHORTCUT = 'CommandOrControl+Alt+H'

// 注册与注销都跨 IPC，按调用顺序串行执行。关闭时立即失效旧回调，
// 即使插件晚到或注销失败，也不会在关闭后再唤起主窗。
let generation = 0
let pending = Promise.resolve()

function enqueue<T>(action: () => Promise<T>): Promise<T> {
  const current = pending.then(action)
  pending = current.then(
    () => undefined,
    () => undefined
  )
  return current
}

export async function registerQuickCheckIn(handler: () => void | Promise<void>): Promise<boolean> {
  if (!isTauriRuntime()) return false
  const token = ++generation
  return enqueue(async () => {
    if (token !== generation) return false
    try {
      const { register, unregister, isRegistered } =
        await import('@tauri-apps/plugin-global-shortcut')
      if (await isRegistered(QUICK_CHECKIN_SHORTCUT)) await unregister(QUICK_CHECKIN_SHORTCUT)
      if (token !== generation) return false
      await register(QUICK_CHECKIN_SHORTCUT, (event) => {
        if (token === generation && event?.state !== 'Released') void handler()
      })
      return token === generation
    } catch {
      return false
    }
  })
}

export async function unregisterQuickCheckIn(): Promise<void> {
  ++generation
  if (!isTauriRuntime()) return
  return enqueue(async () => {
    try {
      const { unregister, isRegistered } = await import('@tauri-apps/plugin-global-shortcut')
      if (await isRegistered(QUICK_CHECKIN_SHORTCUT)) await unregister(QUICK_CHECKIN_SHORTCUT)
    } catch {
      // 注销失败时保留失效标记；下一次注册会先清理旧绑定。
    }
  })
}
