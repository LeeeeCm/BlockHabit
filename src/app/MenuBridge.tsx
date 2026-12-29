import { useEffect } from 'react'
import { listen, emitTo } from '@tauri-apps/api/event'
import { createMenuHandler, type MenuRequest } from './menuActions'

export function MenuBridge() {
  useEffect(() => {
    let disposed = false
    const handle = createMenuHandler()
    const registration = listen<MenuRequest>('quick-request', ({ payload }) => {
      if (
        disposed ||
        !payload ||
        !['pet-menu', 'tray-menu'].includes(payload.target) ||
        typeof payload.request !== 'string'
      )
        return
      const result = handle(payload)
      void emitTo(payload.target, 'quick-reply', result).catch(() => {})
    })
    return () => {
      disposed = true
      void registration.then((stop) => stop()).catch(() => {})
    }
  }, [])
  return null
}
