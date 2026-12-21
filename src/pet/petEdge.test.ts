import { expect, it } from 'vitest'
import { clampPetPosition, PET_SIZE, stepPetWalk } from '../platform/petMotion'
import { petHitTop, petLayout } from '../render/petCanvas'
import { petEdge, petTravelArea, wasPetAtTop } from './petEdge'
import { petSizeScale } from './types'

const area = { x: -1920, y: -1080, width: 1920, height: 1040 }
const { w, h } = PET_SIZE

it.each(['small', 'medium', 'large'] as const)('%s 按角色贴边，走动不回落，气泡在下方', (size) => {
  const scale = petSizeScale(size)
  const bounds = petTravelArea(area, size)
  const top = clampPetPosition({ x: -400, y: -3000 }, bounds)
  const bottom = clampPetPosition({ x: -400, y: 3000 }, bounds)
  const edge = petEdge(area, top.y, size, 'rest')
  const gap = h - petLayout(w, h).floor
  const head = top.y + petHitTop(w, h, scale, 'rest') + gap
  expect(head - area.y).toBe(area.y + area.height - bottom.y - h + gap)
  expect(head - area.y).toBe(18)
  expect(edge.windowY).toBe(area.y + 8)
  expect(edge.top).toBe(0)
  expect(edge.bottom).toBe(edge.shift)
  expect(stepPetWalk(top, 1, 16, bounds).pos.y).toBe(top.y)
  expect(clampPetPosition(top, bounds)).toEqual(top)
  expect(wasPetAtTop(area, top.y)).toBe(true)
  expect(wasPetAtTop(area, area.y + 8)).toBe(true)
  expect(wasPetAtTop(area, bottom.y)).toBe(false)
  const bubble = petEdge(area, top.y, size, 'bubble')
  expect(bubble.bubbleY).toBeGreaterThan(h - edge.shift)
  expect(bubble.bubbleY + 20).toBeLessThan(h)
  expect(bubble.bottom).toBe(0)
  expect(petEdge(area, bottom.y, size, 'rest').shift).toBe(0)
  expect(petEdge(area, bottom.y, size, 'bubble').bubbleY).toBe(8)
})
