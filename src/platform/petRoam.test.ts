import { describe, expect, it } from 'vitest'
import { clampPetPoint, nextRoamPoint } from './petRoam'

const AREA = { x: 0, y: 0, width: 1920, height: 1040 }
const BOX = { width: 260, height: 260 }

describe('pet roaming bounds', () => {
  it('keeps a position inside the work area', () => {
    expect(clampPetPoint({ x: -100, y: 5000 }, AREA, BOX)).toEqual({
      x: 8,
      y: 1040 - 8 - 260
    })
  })

  it('never roams outside the work area', () => {
    for (let seed = 0; seed < 20; seed++) {
      const point = nextRoamPoint({ x: 1900, y: 1020 }, AREA, BOX, () => seed / 20)
      expect(point.x).toBeLessThanOrEqual(1920 - 8 - 260)
      expect(point.y).toBeLessThanOrEqual(1040 - 8 - 260)
      expect(point.x).toBeGreaterThanOrEqual(8)
      expect(point.y).toBeGreaterThanOrEqual(8)
    }
  })

  it('moves a bounded distance instead of jumping across the screen', () => {
    const point = nextRoamPoint({ x: 800, y: 500 }, AREA, BOX, () => 0.9)
    expect(Math.abs(point.x - 800)).toBeLessThanOrEqual(104)
    expect(Math.abs(point.y - 500)).toBeLessThanOrEqual(18)
  })
})
