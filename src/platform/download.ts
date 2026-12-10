/** Canvas PNG 编码失败或不可用时返回 null。 */
export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  if (typeof canvas.toBlob !== 'function') return Promise.resolve(null)
  return new Promise((resolve) => {
    try {
      canvas.toBlob(resolve, 'image/png')
    } catch {
      resolve(null)
    }
  })
}

/**
 * 浏览器/WebView 下载的统一实现（D-20261130-143）。
 * 延迟 1s 回收 objectURL：立即 revoke 在 Firefox/Safari 会取消尚未开始的下载；
 * 桌面 WebView2 行为不变。
 */
export function downloadBlob(filename: string, blob: Blob, revokeDelayMs = 1000): boolean {
  if (
    typeof document === 'undefined' ||
    typeof URL === 'undefined' ||
    typeof URL.createObjectURL !== 'function'
  ) {
    return false
  }
  try {
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    anchor.style.display = 'none'
    if (document.body) document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => {
      try {
        URL.revokeObjectURL(url)
      } catch {
        // 回收失败不影响用户
      }
    }, revokeDelayMs)
    return true
  } catch {
    return false
  }
}

/** dataURL（canvas.toDataURL）下载；dataURL 不需要 objectURL 回收 */
export function downloadDataUrl(filename: string, dataUrl: string): boolean {
  if (typeof document === 'undefined') return false
  try {
    const anchor = document.createElement('a')
    anchor.href = dataUrl
    anchor.download = filename
    anchor.style.display = 'none'
    if (document.body) document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    return true
  } catch {
    return false
  }
}
