interface PetFrameTiming {
  animationEndsAt: number
  nextEvents: readonly number[]
  visibleUntil: readonly number[]
}

/** 动画继续采样，静态画面在下一事件或可见状态结束时更新。 */
export function nextPetFrameAt(now: number, timing: PetFrameTiming): number {
  if (timing.animationEndsAt > now) return now

  let next = Math.min(...timing.nextEvents)
  for (const expiresAt of timing.visibleUntil) {
    if (expiresAt > now) next = Math.min(next, expiresAt)
  }
  return Math.max(now, next)
}
