import { useCallback, useRef } from 'react'

/** 就地编辑会卸载触发按钮。只在明确请求后还焦，外部点击不抢焦。 */
export function useInlineEditorFocus() {
  const pending = useRef(false)
  const requestReturn = useCallback(() => {
    pending.current = true
  }, [])
  const triggerRef = useCallback((button: HTMLButtonElement | null) => {
    if (!button || !pending.current) return
    pending.current = false
    button.focus({ preventScroll: true })
  }, [])
  return { requestReturn, triggerRef }
}
