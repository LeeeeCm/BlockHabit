import { describe, it, expect } from 'vitest'
import {
  worldToScreen,
  depth,
  adjustLightness,
  withAlpha,
  deriveShading,
  deriveShadingForColor,
  followResize,
  rotateCoord,
  DEFAULT_ISO_CONFIG,
  STUD_H,
  pointInPoly,
  isPointInsideCube,
  type IsoConfig,
  type IsoPalette
} from './iso'
describe('worldToScreen', () => {
  const c: IsoConfig = { tileW: 64, tileH: 32, blockH: 24 }

  it('origin maps to (0,0)', () => {
    expect(worldToScreen(0, 0, 0, c)).toEqual({ sx: 0, sy: 0 })
  })

  it('+x goes right-down, +y goes left-down (symmetric)', () => {
    const a = worldToScreen(1, 0, 0, c)
    const b = worldToScreen(0, 1, 0, c)
    expect(a).toEqual({ sx: 32, sy: 16 })
    expect(b).toEqual({ sx: -32, sy: 16 })
  })

  it('+z raises sy only', () => {
    const p = worldToScreen(2, 3, 1, c)
    const q = worldToScreen(2, 3, 0, c)
    expect(p.sx).toBe(q.sx)
    expect(p.sy).toBe(q.sy - 24)
  })
})

describe('depth', () => {
  it('orders cubes for painter algorithm', () => {
    expect(depth(0, 0, 0)).toBeLessThan(depth(0, 0, 1))
    expect(depth(0, 0, 1)).toBeLessThan(depth(1, 1, 0))
    expect(depth(1, 1, 1)).toBe(3)
  })
})

describe('DEFAULT_ISO_CONFIG', () => {
  it('keeps blueprint tile footprint, block body 1:1:1.2, stud layer +5', () => {
    expect(DEFAULT_ISO_CONFIG.tileW).toBe(48)
    expect(DEFAULT_ISO_CONFIG.tileH).toBe(24)
    // v3：块身高 29（宽:深:高 = 1:1:1.2）
    expect(DEFAULT_ISO_CONFIG.blockH).toBe(29)
    expect(STUD_H).toBe(5)
  })
})

describe('color derivation', () => {
  it('adjustLightness scales L multiplicatively', () => {
    expect(adjustLightness('#808080', 1)).toBe('rgb(128,128,128)')
    expect(adjustLightness('#808080', 0)).toBe('rgb(0,0,0)')
    // L≈50% 的灰 ×0.92 → L≈46% ≈ rgb(118)
    expect(adjustLightness('#808080', 0.92)).toBe('rgb(118,118,118)')
  })

  it('adjustLightness clamps near-white', () => {
    // L≈95.7% ×1.08 > 100% → 鉗制为纯白
    expect(adjustLightness('#f4f4f4', 1.08)).toBe('rgb(255,255,255)')
  })

  it('withAlpha builds rgba from hex', () => {
    expect(withAlpha('#0a0a0a', 0.55)).toBe('rgba(10,10,10,0.55)')
  })
})

describe('followResize', () => {
  const origin = { x: 0, y: 0 }

  it('窗口等比放大：视图等比放大，模型中心相对位置不变', () => {
    // 模型中心（等距原点）在 (100, 50) → 放大后仍在窗口 10%、6.25% 处
    const next = followResize(
      { scale: 1, panX: 100, panY: 50 },
      { w: 1000, h: 800 },
      { w: 2000, h: 1600 },
      origin
    )
    expect(next.scale).toBe(2)
    expect(next.panX).toBe(200)
    expect(next.panY).toBe(100)
  })

  it('非等比变化（如最大化）：按面积比平方根缩放，中心保持窗口内相对位置', () => {
    const view = { scale: 0.8, panX: 440, panY: 380 } // 1100×760 窗口，中心在 40%、50% 处
    const next = followResize(view, { w: 1100, h: 760 }, { w: 2560, h: 1392 }, origin)
    expect(next.scale).toBeCloseTo(0.8 * Math.sqrt((2560 * 1392) / (1100 * 760)))
    expect(next.panX).toBeCloseTo(0.4 * 2560)
    expect(next.panY).toBeCloseTo(0.5 * 1392)
  })

  it('还原是精确逆变换：最大化再还原后视图复原', () => {
    const view = { scale: 1.2, panX: 300, panY: 200 }
    const center = { x: 40, y: -60 }
    const maxed = followResize(view, { w: 1100, h: 760 }, { w: 2560, h: 1392 }, center)
    const back = followResize(maxed, { w: 2560, h: 1392 }, { w: 1100, h: 760 }, center)
    expect(back.scale).toBeCloseTo(1.2)
    expect(back.panX).toBeCloseTo(300)
    expect(back.panY).toBeCloseTo(200)
  })

  it('缩放钳制在 [0.3, 3]，与滚轮缩放一致', () => {
    const up = followResize(
      { scale: 2.9, panX: 0, panY: 0 },
      { w: 1000, h: 1000 },
      { w: 3000, h: 3000 },
      origin
    )
    expect(up.scale).toBe(3)
    const down = followResize(
      { scale: 0.4, panX: 0, panY: 0 },
      { w: 3000, h: 3000 },
      { w: 1000, h: 1000 },
      origin
    )
    expect(down.scale).toBeCloseTo(0.3)
  })
})

describe('deriveShading (v3 光照比例)', () => {
  const palette: IsoPalette = {
    top: '#f4f4f4',
    left: '#c9c9c9',
    right: '#3d3d3d',
    ghost: '',
    line: '',
    accent: '',
    ink: '#0a0a0a'
  }

  it('anchors each face CSS variable as the brightest edge', () => {
    const sh = deriveShading(palette)
    expect(sh.topA).toBe('rgb(244,244,244)')
    expect(sh.leftA).toBe('rgb(201,201,201)')
    expect(sh.rightA).toBe('rgb(61,61,61)')
  })

  it('applies v3 gradient ratios: top 100→90, left 65→50, right 35→22', () => {
    const sh = deriveShading(palette)
    expect(sh.topB).toBe(adjustLightness('#f4f4f4', 0.9))
    expect(sh.leftB).toBe(adjustLightness('#c9c9c9', 50 / 65))
    expect(sh.rightB).toBe(adjustLightness('#3d3d3d', 22 / 35))
  })

  it('stud top is +8% brighter than block top (clamped)', () => {
    const sh = deriveShading(palette)
    expect(sh.studTop).toBe(adjustLightness(adjustLightness('#f4f4f4', 1), 1.08))
  })
})

describe('rotateCoord (4-quadrant 90° rotation)', () => {
  const cx = 2
  const cy = 2

  it('rot=0 returns original coordinates', () => {
    expect(rotateCoord(3, 2, cx, cy, 0)).toEqual({ rx: 3, ry: 2 })
  })

  it('rot=1 rotates 90° clockwise', () => {
    // (3, 2) -> dx=1, dy=0 -> dx'=0, dy'=1 -> (2, 3)
    expect(rotateCoord(3, 2, cx, cy, 1)).toEqual({ rx: 2, ry: 3 })
  })

  it('rot=2 rotates 180°', () => {
    // (3, 2) -> dx=1, dy=0 -> dx'=-1, dy'=0 -> (1, 2)
    expect(rotateCoord(3, 2, cx, cy, 2)).toEqual({ rx: 1, ry: 2 })
  })

  it('rot=3 rotates 270°', () => {
    // (3, 2) -> dx=1, dy=0 -> dx'=0, dy'=-1 -> (2, 1)
    expect(rotateCoord(3, 2, cx, cy, 3)).toEqual({ rx: 2, ry: 1 })
  })

  it('rot=4 completes full circle back to start', () => {
    expect(rotateCoord(3, 2, cx, cy, 4)).toEqual({ rx: 3, ry: 2 })
  })
})

describe('deriveShadingForColor', () => {
  it('generates physically consistent isometric highlights and shadows for hex color', () => {
    const terracotta = '#b4533c'
    const sh = deriveShadingForColor(terracotta)
    expect(sh.topA).toBeDefined()
    expect(sh.topB).toBeDefined()
    expect(sh.leftA).toBeDefined()
    expect(sh.rightA).toBeDefined()
    expect(sh.studTop).toBeDefined()
  })
})

describe('hit testing', () => {
  it('pointInPoly correctly detects point inside quad', () => {
    const poly: Array<[number, number]> = [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10]
    ]
    expect(pointInPoly(5, 5, poly)).toBe(true)
    expect(pointInPoly(15, 5, poly)).toBe(false)
    expect(pointInPoly(-2, 5, poly)).toBe(false)
  })

  it('isPointInsideCube hits center of cube and misses outside', () => {
    const sx = 100
    const sy = 100
    expect(isPointInsideCube(sx, sy, sx, sy)).toBe(true)
    expect(isPointInsideCube(sx + 200, sy, sx, sy)).toBe(false)
    expect(isPointInsideCube(sx, sy + 200, sx, sy)).toBe(false)
  })
})

/**
 * D-20261110-043：等距投影数学是渲染底座（E4 拆分后此前只有间接覆盖）。
 * 断言的是**投影不变量**，不是具体像素值——这样改 tileW/blockH 时测试仍然有意义。
 */
const C = DEFAULT_ISO_CONFIG

describe('worldToScreen', () => {
  it('原点在 (0,0)', () => {
    expect(worldToScreen(0, 0, 0, C)).toEqual({ sx: 0, sy: 0 })
  })

  it('x+1 → 右移半格、下移半格高（等距 2:1）', () => {
    const a = worldToScreen(1, 0, 0, C)
    expect(a.sx).toBe(C.tileW / 2)
    expect(a.sy).toBe(C.tileH / 2)
    expect(a.sx / a.sy).toBeCloseTo(2, 10) // 2:1 菱形比例
  })

  it('y+1 → 左移半格、下移半格高（与 x 镜像）', () => {
    const a = worldToScreen(0, 1, 0, C)
    expect(a.sx).toBe(-C.tileW / 2)
    expect(a.sy).toBe(C.tileH / 2)
  })

  it('z+1 → 纯上移一个块高（不改变水平位置）', () => {
    const a = worldToScreen(0, 0, 1, C)
    expect(a.sx).toBe(0)
    expect(a.sy).toBe(-C.blockH)
  })

  it('x 与 y 交换 → 水平镜像、垂直不变', () => {
    const a = worldToScreen(3, 1, 0, C)
    const b = worldToScreen(1, 3, 0, C)
    expect(a.sx).toBe(-b.sx)
    expect(a.sy).toBe(b.sy)
  })

  it('沿对角线 (n,n) 移动只下移、不横移', () => {
    const a = worldToScreen(5, 5, 0, C)
    expect(a.sx).toBe(0)
    expect(a.sy).toBe(5 * C.tileH)
  })

  it('块高与凸点高度都为正（渲染方向依赖符号）', () => {
    expect(C.blockH).toBeGreaterThan(0)
    expect(STUD_H).toBeGreaterThan(0)
  })
})

describe('rotateCoord', () => {
  const cx = 4
  const cy = 7

  it('rot=0 恒等', () => {
    expect(rotateCoord(6, 9, cx, cy, 0)).toEqual({ rx: 6, ry: 9 })
  })

  it('中心点旋转后不动', () => {
    for (const rot of [0, 1, 2, 3]) {
      const p = rotateCoord(cx, cy, cx, cy, rot)
      expect(p).toEqual({ rx: cx, ry: cy })
    }
  })

  it('旋转四次回到原点（90° × 4 = 360°）', () => {
    let x = 6
    let y = 9
    for (let i = 0; i < 4; i++) {
      const p = rotateCoord(x, y, cx, cy, 1)
      x = p.rx
      y = p.ry
    }
    expect({ rx: x, ry: y }).toEqual({ rx: 6, ry: 9 })
  })

  it('rot=2（180°）等价于两次 90°', () => {
    const once = rotateCoord(6, 9, cx, cy, 1)
    const twice = rotateCoord(once.rx, once.ry, cx, cy, 1)
    expect(twice).toEqual(rotateCoord(6, 9, cx, cy, 2))
  })

  it('负数与超范围 rot 都归一化到 0..3', () => {
    expect(rotateCoord(6, 9, cx, cy, -1)).toEqual(rotateCoord(6, 9, cx, cy, 3))
    expect(rotateCoord(6, 9, cx, cy, 5)).toEqual(rotateCoord(6, 9, cx, cy, 1))
    expect(rotateCoord(6, 9, cx, cy, 8)).toEqual(rotateCoord(6, 9, cx, cy, 0))
  })

  it('旋转保距（到中心距离不变）', () => {
    for (const rot of [0, 1, 2, 3]) {
      const p = rotateCoord(9, 2, cx, cy, rot)
      expect(Math.hypot(p.rx - cx, p.ry - cy)).toBeCloseTo(Math.hypot(9 - cx, 2 - cy), 10)
    }
  })
})

describe('depth', () => {
  it('画家算法键随 x/y/z 单调递增', () => {
    expect(depth(0, 0, 0)).toBe(0)
    expect(depth(1, 0, 0)).toBe(1)
    expect(depth(5, 3, 2)).toBe(10)
  })
})

describe('followResize', () => {
  const view = { scale: 1.5, panX: 30, panY: -20 }
  const center = { x: 100, y: 60 }

  it('窗口尺寸不变 → 视图不变', () => {
    const next = followResize(view, { w: 800, h: 600 }, { w: 800, h: 600 }, center)
    expect(next.scale).toBeCloseTo(view.scale, 10)
    expect(next.panX).toBeCloseTo(view.panX, 10)
    expect(next.panY).toBeCloseTo(view.panY, 10)
  })

  it('放大再还原是精确逆变换（最大化→还原不漂移）', () => {
    const big = followResize(view, { w: 800, h: 600 }, { w: 1600, h: 1200 }, center)
    const back = followResize(big, { w: 1600, h: 1200 }, { w: 800, h: 600 }, center)
    expect(back.scale).toBeCloseTo(view.scale, 10)
    expect(back.panX).toBeCloseTo(view.panX, 10)
    expect(back.panY).toBeCloseTo(view.panY, 10)
  })

  it('缩放钳制在 [0.3, 3]', () => {
    const tiny = followResize(view, { w: 800, h: 600 }, { w: 8, h: 6 }, center)
    expect(tiny.scale).toBe(0.3)
    const huge = followResize(view, { w: 800, h: 600 }, { w: 80000, h: 60000 }, center)
    expect(huge.scale).toBe(3)
  })

  it('模型中心保持在窗口中的相对位置', () => {
    const next = followResize(view, { w: 800, h: 600 }, { w: 1200, h: 900 }, center)
    // 屏幕坐标 = iso × scale + pan
    const relBefore = (view.panX + center.x * view.scale) / 800
    const relAfter = (next.panX + center.x * next.scale) / 1200
    expect(relAfter).toBeCloseTo(relBefore, 10)
  })
})
