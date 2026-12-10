import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Blueprint } from '../../types'
import { drawCube, worldToScreen, type DrawCubeOptions } from '../iso'
import { cascadeState } from '../sceneMotion'
import { drawScene } from './sceneDraw'
import { preparePlacedScene, projectScene } from './sceneGeometry'
import type { SceneRuntime } from './sceneTypes'

vi.mock('../iso', async (importOriginal) => {
  const iso = await importOriginal<typeof import('../iso')>()
  return { ...iso, drawCube: vi.fn(), worldToScreen: vi.fn(iso.worldToScreen) }
})

const blueprint: Blueprint = {
  id: 'scene-test',
  blocks: [
    { x: 0, y: 0, z: 0, type: 'basic' },
    { x: 0, y: 0, z: 1, type: 'window' },
    { x: 1, y: 0, z: 1, type: 'gate' }
  ]
}

function scene() {
  const noop = () => {}
  const ctx = {
    setTransform: noop,
    clearRect: noop,
    translate: noop,
    scale: vi.fn(),
    beginPath: noop,
    moveTo: noop,
    lineTo: noop,
    closePath: noop,
    save: noop,
    restore: noop,
    fill: noop,
    stroke: noop,
    setLineDash: noop,
    arc: noop,
    createRadialGradient: vi.fn<CanvasRenderingContext2D['createRadialGradient']>(() => ({
      addColorStop: noop
    }))
  }
  const { cx, cy, sortedCubes, baseBounds } = projectScene(blueprint, 0)
  const derived = {
    sortedCubes,
    baseBounds,
    ...preparePlacedScene(blueprint.blocks, 2, 0, cx, cy),
    blockMetaByIndex: new Map()
  }
  vi.mocked(worldToScreen).mockClear()
  const canvas = document.createElement('canvas')
  vi.spyOn(canvas, 'getContext').mockReturnValue(ctx as unknown as CanvasRenderingContext2D)
  const rt: SceneRuntime = {
    canvasRef: { current: canvas },
    stateRef: {
      current: {
        blueprint,
        placedCount: 2,
        rotation: 0,
        enableAmbient: false,
        enableGyroscope: false,
        xrayMode: false
      }
    },
    derivedRef: { current: derived },
    viewRef: { current: { scale: 1, panX: 160, panY: 120, fitted: true } },
    gyroOffsetRef: { current: { x: 0, y: 0 } },
    animRef: { current: null },
    cascadeRef: { current: null },
    rafRef: { current: null },
    cubesRef: { current: [] },
    hoveredIndexRef: { current: 1 },
    onAnimatedRef: { current: undefined },
    redraw: vi.fn(),
    interactiveInspect: true
  }
  return { rt, ctx }
}

const cubes: Array<{ x: number; y: number; opts: DrawCubeOptions }> = []

beforeEach(() => {
  vi.clearAllMocks()
  cubes.length = 0
  vi.mocked(drawCube).mockImplementation((_ctx, x, y, _cfg, _palette, opts = {}) => {
    cubes.push({ x, y, opts: { ...opts } })
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('drawScene', () => {
  it('reuses projected positions and cube options without changing draw order or the placed shadow', () => {
    const { rt, ctx } = scene()
    drawScene(rt)

    expect(cubes).toMatchObject([
      { x: 0, y: 0, opts: { type: 'basic', noStuds: true, highlight: false } },
      { x: 0, y: -29, opts: { type: 'window', noStuds: false, highlight: true } }
    ])
    expect(rt.cubesRef.current).toBe(rt.derivedRef.current.sortedCubes)
    expect(ctx.createRadialGradient).toHaveBeenCalledOnce()
    expect(ctx.createRadialGradient.mock.calls[0][5]).toBeCloseTo(21.6, 12)
    expect.soft(worldToScreen).not.toHaveBeenCalled()
    const calls = vi.mocked(drawCube).mock.calls
    expect(calls[0][5]).toBe(calls[1][5])
  })

  it('keeps scheduled frames through cascade fall and squash, then redraws at settlement', () => {
    const { rt, ctx } = scene()
    const now = vi.spyOn(performance, 'now').mockReturnValue(100)
    const schedule = vi.fn().mockReturnValue(12)
    vi.stubGlobal('requestAnimationFrame', schedule)
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
    rt.cascadeRef.current = { start: 100, starts: [0, 500], total: 1140 }

    drawScene(rt)
    expect(cubes).toMatchObject([{ x: 0, y: -130.5, opts: { noStuds: false } }])
    expect(schedule).toHaveBeenCalledTimes(1)

    cubes.length = 0
    now.mockReturnValue(500)
    drawScene(rt)
    expect(cubes).toMatchObject([{ x: 0, y: -41, opts: { noStuds: false } }])
    const squash = cascadeState(400)
    expect(ctx.scale).toHaveBeenLastCalledWith(squash.sx, squash.sy)
    expect(schedule).toHaveBeenCalledTimes(2)

    cubes.length = 0
    now.mockReturnValue(1240)
    drawScene(rt)
    expect(cubes).toMatchObject([
      { x: 0, y: 0, opts: { noStuds: true } },
      { x: 0, y: -29, opts: { noStuds: false } }
    ])
    expect(schedule).toHaveBeenCalledTimes(2)
    expect(rt.cascadeRef.current).toBeNull()
    expect(rt.redraw).toHaveBeenCalledOnce()
  })
})
