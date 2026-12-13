import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Blueprint } from '../../types'
import { drawScene } from './sceneDraw'
import { preparePlacedScene, projectScene } from './sceneGeometry'
import type { SceneRuntime } from './sceneTypes'

/**
 * D-20261213-006 补充澄清 / T-063：隐藏页面暂停画布。
 * document.hidden 期间不再调度续帧；减少动态效果时落定而非重启。
 */
vi.mock('../iso', async (importOriginal) => {
  const iso = await importOriginal<typeof import('../iso')>()
  return { ...iso, drawCube: vi.fn(), worldToScreen: vi.fn(iso.worldToScreen) }
})

const blueprint: Blueprint = {
  id: 'scene-vis-test',
  blocks: [
    { x: 0, y: 0, z: 0, type: 'basic' },
    { x: 0, y: 0, z: 1, type: 'window' }
  ]
}

function scene() {
  const noop = () => {}
  const ctx = {
    setTransform: noop,
    clearRect: noop,
    translate: noop,
    scale: noop,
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
    createRadialGradient: vi.fn(() => ({ addColorStop: noop }))
  }
  const { cx, cy, sortedCubes, baseBounds } = projectScene(blueprint, 0)
  const derived = {
    sortedCubes,
    baseBounds,
    ...preparePlacedScene(blueprint.blocks, 2, 0, cx, cy),
    blockMetaByIndex: new Map()
  }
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
    animRef: { current: { index: 1, start: performance.now() } },
    cascadeRef: { current: null },
    rafRef: { current: null },
    cubesRef: { current: [] },
    hoveredIndexRef: { current: null },
    onAnimatedRef: { current: undefined },
    redraw: vi.fn(),
    interactiveInspect: false
  }
  return { rt }
}

let hiddenBackup: boolean

beforeEach(() => {
  hiddenBackup = document.hidden
})

afterEach(() => {
  Object.defineProperty(document, 'hidden', { value: hiddenBackup, configurable: true })
  vi.restoreAllMocks()
})

describe('画布后台暂停（T-063 / D-20261213-006 补充）', () => {
  it('document.hidden 时动画进行中也不调度续帧', () => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    const { rt } = scene()
    drawScene(rt)
    expect(rt.rafRef.current).toBeNull()
  })

  it('可见时动画进行中照常调度续帧', () => {
    Object.defineProperty(document, 'hidden', { value: false, configurable: true })
    const { rt } = scene()
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame')
    drawScene(rt)
    expect(rafSpy).toHaveBeenCalled()
    expect(rt.rafRef.current).not.toBeNull()
    if (rt.rafRef.current !== null) cancelAnimationFrame(rt.rafRef.current)
  })
})
