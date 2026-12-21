import { expect, it } from 'vitest'
import { PET_SIZE } from '../platform/petMotion'
import { petSizeScale } from '../pet/types'
import { petHitTop, petLayout, FRONT_TURN_LIMIT } from './petCanvas'
import { projectPet } from './petGeometry'
import { petHopPose } from './petMotion'

const { w, h } = PET_SIZE

it.each(['small', 'medium', 'large'] as const)(
  '%s 待机上边距接近脚底，跳跃和气泡仍有空间',
  (size) => {
    const factor = petSizeScale(size)
    const { floor, scale } = petLayout(w, h)
    const idle = petHitTop(w, h, factor, 'rest')
    const hop = petHitTop(w, h, factor, 'hop')
    const head = (turn: number, lift: number, scaleY: number) => {
      const { parts, ground } = projectPet(turn * FRONT_TURN_LIMIT)
      const stud = parts[0].stud!
      const height = ground - stud.center[1] + stud.height + stud.ry
      return floor - (height * scaleY + lift) * scale * factor
    }
    expect(Math.abs(head(0, 0, 1) - idle - (h - floor))).toBeLessThan(1)
    expect(head(0, 2, 1.07)).toBeGreaterThan(idle)
    expect(head(0.35, 0, 1)).toBeGreaterThan(idle)
    expect(hop).toBeGreaterThanOrEqual(0)
    expect(hop).toBeLessThan(idle)
    for (const direction of [-1, 1] as const) {
      for (let ms = 0; ms < 400; ms += 4) {
        const pose = petHopPose(ms, direction)!
        expect(head(pose.turn, pose.lift, pose.scaleY)).toBeGreaterThan(hop)
      }
    }
    expect(petHitTop(w, h, factor, 'bubble')).toBe(0)
  }
)
