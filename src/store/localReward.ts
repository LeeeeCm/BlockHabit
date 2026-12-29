export type LocalReward = { kind: 'building' | 'attendance'; at: number }
const listeners = new Set<(reward: LocalReward) => void>()

// 只传递本机成功写入的瞬时回执，导入、恢复和跨设备合并不产生事件。
export function onLocalReward(fn: (reward: LocalReward) => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
export function localReward(kind: LocalReward['kind']) {
  const reward = { kind, at: Date.now() }
  listeners.forEach((fn) => fn(reward))
}
