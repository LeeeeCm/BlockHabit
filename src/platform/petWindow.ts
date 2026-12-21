import { invoke } from '@tauri-apps/api/core'
import { isTauriRuntime } from './runtime'

/**
 * 桌宠窗口控制（D-20261124-088）。
 * 主窗通过 Rust 命令显示/隐藏 pet 窗口，避免跨窗口 JS 权限与焦点问题。
 */

export async function setPetVisible(visible: boolean): Promise<boolean> {
  if (!isTauriRuntime()) return false
  try {
    await invoke('set_pet_visible', { visible })
    return true
  } catch {
    return false
  }
}

/** 只在角色占用范围变化时通知原生窗，不轮询鼠标。 */
export async function setPetHitTop(top: number, bottom = 0): Promise<void> {
  if (!isTauriRuntime()) return
  await invoke('set_pet_hit_top', { top, bottom })
}

export async function petOpenMain(): Promise<void> {
  if (!isTauriRuntime()) return
  try {
    await invoke('pet_open_main')
  } catch {
    // 主窗已被关闭时忽略
  }
}

/** 右键桌宠：唤起主窗并打开设置里的桌宠分组 */
export async function petOpenSettings(): Promise<void> {
  if (!isTauriRuntime()) return
  try {
    await invoke('pet_open_settings')
  } catch {
    // 主窗已被关闭时忽略
  }
}

/** 右键桌宠：在桌宠旁显示/隐藏独立面板窗，不移动桌宠窗口 */
export async function togglePetMenu(): Promise<boolean> {
  if (!isTauriRuntime()) return false
  try {
    return Boolean(await invoke('toggle_pet_menu'))
  } catch {
    return false
  }
}

export async function setPetMenuVisible(visible: boolean): Promise<void> {
  if (!isTauriRuntime()) return
  try {
    await invoke('set_pet_menu_visible', { visible })
  } catch {
    // 面板窗口不存在时忽略
  }
}
