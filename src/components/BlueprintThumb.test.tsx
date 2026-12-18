import { recordingCanvasContext as createFakeContext } from '../testSupport/canvas'
import { renderReact } from '../testSupport/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { blueprints } from '../logic/blueprints'
import { clearCubeSpriteCache } from '../render/iso'
import { BlueprintThumb, silhouettePalette, thumbBlocks } from './BlueprintThumb'

/** B1：图鉴锁定态剪影 —— 单色（--ink 派生）+ 不压暗名字的缩略图。 */

let fake: ReturnType<typeof createFakeContext>
let getContextSpy: ReturnType<typeof vi.spyOn>

function renderThumb(element: React.ReactElement) {
  const mounted = renderReact(element)
  return {
    ...mounted,
    canvas: () => mounted.container.querySelector('canvas') as HTMLCanvasElement
  }
}

beforeEach(() => {
  clearCubeSpriteCache()
  fake = createFakeContext()
  getContextSpy = vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockImplementation((() => fake.ctx) as unknown as HTMLCanvasElement['getContext'])
})

afterEach(() => {
  getContextSpy.mockRestore()
  clearCubeSpriteCache()
  document.body.innerHTML = ''
})

describe('silhouettePalette（纯函数）', () => {
  it('所有面/描边都从同一墨色派生，仅透明度不同（无第二色相）', () => {
    const palette = silhouettePalette('#0a0a0a')
    expect(palette.top).toBe('rgba(10,10,10,0.26)')
    expect(palette.left).toBe('rgba(10,10,10,0.22)')
    expect(palette.right).toBe('rgba(10,10,10,0.18)')
    expect(palette.ghost).toBe('rgba(10,10,10,0.08)')
    expect(palette.line).toBe('rgba(10,10,10,0.3)')
    expect(palette.ink).toBe('rgba(10,10,10,0.45)')
    for (const value of Object.values(palette)) {
      expect(value.startsWith('rgba(10,10,10,')).toBe(true)
    }
  })

  it('跟随主题墨色（暗色主题 #fafafa）', () => {
    const palette = silhouettePalette('#fafafa')
    expect(palette.top).toBe('rgba(250,250,250,0.26)')
    expect(palette.ink).toBe('rgba(250,250,250,0.45)')
  })
})

describe('BlueprintThumb 剪影态', () => {
  it('普通态：画布尺寸正确、外层保持透明、正常绘制', () => {
    const { container, canvas, unmount } = renderThumb(
      <BlueprintThumb blueprint={blueprints.plant} />
    )
    const el = canvas()
    expect(el.width).toBe(132)
    expect(el.height).toBe(92)
    expect((container.querySelector('.gallery-thumb') as HTMLElement).style.background).toBe(
      'transparent'
    )
    expect(el.style.background).toBe('transparent')
    expect(fake.calls.some((call) => call.name === 'fill')).toBe(true)
    expect(fake.calls.some((call) => call.name === 'clearRect')).toBe(true)
    unmount()
  })

  it('剪影态：透明底 + 单色绘制（不泄露建筑配色）', () => {
    const { canvas, unmount } = renderThumb(
      <BlueprintThumb blueprint={blueprints.plant} silhouette />
    )
    const el = canvas()
    expect(el.style.background).toBe('transparent')
    expect(el.style.opacity).toBe('0.9')
    // 画过东西（非空渲染），但只使用 ink 派生的 rgba 灰度色
    expect(fake.calls.some((call) => call.name === 'fill')).toBe(true)
    unmount()
  })

  it('两种态共用同一蓝图对象也各自渲染，不互相污染', () => {
    const { container, unmount } = renderThumb(
      <>
        <BlueprintThumb blueprint={blueprints.plant} />
        <BlueprintThumb blueprint={blueprints.plant} silhouette />
      </>
    )
    const canvases = Array.from(container.querySelectorAll('canvas'))
    const thumbs = Array.from(container.querySelectorAll('.gallery-thumb')) as HTMLElement[]
    expect(canvases).toHaveLength(2)
    expect(thumbs[0].style.background).toBe('transparent')
    expect(thumbs[1].style.background).toBe('transparent')
    unmount()
  })

  it('建造中只画已落块前缀，地基仍按完整蓝图', () => {
    expect(thumbBlocks(blueprints.plant, 4)).toHaveLength(4)
    expect(thumbBlocks(blueprints.plant, 0)).toHaveLength(0)
    expect(thumbBlocks(blueprints.plant, 9999)).toHaveLength(blueprints.plant.blocks.length)
    expect(thumbBlocks(blueprints.plant)).toHaveLength(blueprints.plant.blocks.length)
  })
})

it('零块计划限制整幅叠绘的不透明度，首块和已落成不变，锁定态沿用剪影', () => {
  const view = renderThumb(
    <>
      <BlueprintThumb blueprint={blueprints.coffee} placedCount={0} />
      <BlueprintThumb blueprint={blueprints.coffee} placedCount={1} />
      <BlueprintThumb blueprint={blueprints.coffee} />
      <BlueprintThumb blueprint={blueprints.coffee} silhouette />
    </>
  )
  const values = Array.from(view.container.querySelectorAll('canvas'), (c) =>
    Number(c.style.opacity || 1)
  )
  expect(values).toEqual([0.14, 1, 1, 0.9])
  view.unmount()
})

it('画布按卡片可用宽度缩放，保持比例与垂直居中，不改绘制分辨率', () => {
  const view = renderThumb(<BlueprintThumb blueprint={blueprints.camera} />)
  const c = view.canvas()
  expect([c.width, c.height]).toEqual([132, 92])
  expect(c.style.width).toBe('100%')
  expect(c.style.height).toBe('auto')
  expect(c.parentElement?.style.alignItems).toBe('center')
  view.unmount()
})
