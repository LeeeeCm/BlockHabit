import { create } from 'zustand'
import { inTauri } from './runtime'

export const channels = ['system', 'smart', 'card', 'pet', 'silent'] as const
export type Channel = (typeof channels)[number]
const key = 'blockhabit.reminderChannel.v1'
function initial(): Channel {
  try {
    const saved = localStorage.getItem(key)
    return channels.find((x) => x === saved) ?? 'system'
  } catch {
    return 'system'
  }
}
export const useDelivery = create<{
  channel: Channel
  petBatchAt?: number
  hiddenUntil: number
  quietUntil: number
}>(() => ({ channel: initial(), hiddenUntil: 0, quietUntil: 0 }))
export function setChannel(channel: Channel) {
  useDelivery.setState({ channel })
  try {
    localStorage.setItem(key, channel)
  } catch {
    /* session only */
  }
}

export async function canInterrupt() {
  if (!inTauri) return true
  try {
    const { invoke } = await import('@tauri-apps/api/core')
    return await invoke<boolean>('can_interrupt')
  } catch {
    return false
  }
}
