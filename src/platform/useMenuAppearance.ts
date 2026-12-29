import { useEffect } from 'react'
import { listen } from '@tauri-apps/api/event'
import { useAppStore } from '../store/appStore'
import { loadSavedAppearance } from '../storage/appearance'
import { isTauriRuntime } from './runtime'
import type { Language, Theme } from '../types'

export function useMenuAppearance() {
  useEffect(() => {
    let disposed = false
    let language: Language | undefined
    let theme: Theme | undefined
    function apply() {
      if (disposed) return
      if (language) document.documentElement.lang = language
      if (theme) document.documentElement.dataset.theme = theme
      useAppStore.setState((s) => ({
        hydrated: true,
        settings: {
          ...s.settings,
          language: language ?? s.settings.language,
          theme: theme ?? s.settings.theme
        }
      }))
    }
    const registrations = isTauriRuntime()
      ? [
          listen<Language>('language-changed', (e) => {
            language = e.payload
            apply()
          }),
          listen<Theme>('theme-changed', (e) => {
            theme = e.payload
            apply()
          })
        ]
      : []
    // A broadcast can arrive before the initial disk read resolves.
    void loadSavedAppearance().then((saved) => {
      if (!saved || disposed) return
      language ??= saved.language
      theme ??= saved.theme
      apply()
    })
    for (const registration of registrations) void registration.catch(() => {})
    return () => {
      disposed = true
      for (const registration of registrations)
        void registration.then((stop) => stop()).catch(() => {})
    }
  }, [])
}
