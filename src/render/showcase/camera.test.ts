import { describe, expect, it } from 'vitest'
import { DEFAULT_ISO_CONFIG, worldToScreen } from '../iso'
import { fitShowcaseView, followShowcaseResize } from './camera'

const G = 26
const cfg = DEFAULT_ISO_CONFIG

function centerOnScreen(view: { scale: number; panX: number; panY: number }) {
  const c = worldToScreen(G / 2, G / 2, 0, cfg)
  return { x: c.sx * view.scale + view.panX, y: c.sy * view.scale + view.panY }
}

describe('展台取景（D-20261130-140）', () => {
  it('初始取景把沙盘中心放在视口中线偏上', () => {
    const view = fitShowcaseView(800, 600, cfg, G)
    const center = centerOnScreen(view)
    expect(center.x).toBeCloseTo(400, 5)
    expect(center.y).toBeCloseTo(280, 5)
  })

  it('窗口尺寸变化后保持沙盘在视口中的相对位置', () => {
    const prev = fitShowcaseView(800, 600, cfg, G)
    const next = followShowcaseResize(prev, { w: 800, h: 600 }, { w: 1200, h: 900 }, cfg, G)
    const before = centerOnScreen(prev)
    const after = centerOnScreen(next)
    expect(after.x / 1200).toBeCloseTo(before.x / 800, 5)
    expect(after.y / 900).toBeCloseTo(before.y / 600, 5)
  })
})
