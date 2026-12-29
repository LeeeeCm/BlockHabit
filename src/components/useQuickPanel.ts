import { listen } from '@tauri-apps/api/event'
import { useEffect, useState } from 'react'
import { isTauriRuntime } from '../platform/runtime'

export function useQuickPanel() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!isTauriRuntime()) return
    let disposed = false
    // WebView2 can blur when keyboard focus moves into a child control.
    // Reset the private list only when the native menu actually closes.
    const registration = listen('quick-reset', () => {
      if (!disposed) setOpen(false)
    })
    return () => {
      disposed = true
      void registration.then((stop) => stop()).catch(() => {})
    }
  }, [])
  return [open, setOpen] as const
}
