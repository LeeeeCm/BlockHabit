interface RecordedCall {
  name: string
  args: unknown[]
}

/** Canvas 2D 替身，记录绘制调用并保留各用例独立的画布状态。 */
export function recordingCanvasContext(scale = 1) {
  const calls: RecordedCall[] = []
  const gradient = { addColorStop: () => undefined }
  const target: Record<string, unknown> = {
    measureText: (text: string) => ({ width: String(text).length * 7 }),
    createLinearGradient: () => gradient,
    createRadialGradient: () => gradient,
    getTransform: () => ({ a: scale, b: 0, c: 0, d: scale, e: 0, f: 0 })
  }
  const proxy = new Proxy(target, {
    get(obj, prop) {
      if (prop in obj) return obj[prop as string]
      if (typeof prop !== 'string') return undefined
      return (...args: unknown[]) => {
        calls.push({ name: prop, args })
      }
    },
    set(obj, prop, value) {
      obj[prop as string] = value
      return true
    }
  })
  return { ctx: proxy as unknown as CanvasRenderingContext2D, calls }
}
