import { useEffect, useRef, useCallback, useState } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { emitTo, listen } from '@tauri-apps/api/event'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { getTranslation } from '../i18n'
import { canInterrupt } from '../platform/delivery'
import './quickMenu.css'

export function ReminderCard() {
  const params = new URLSearchParams(location.search)
  const batch = params.get('batch')
  const count = Number(params.get('count'))
  const t = getTranslation(document.documentElement.lang === 'en' ? 'en' : 'zh')
  const timer = useRef<number | undefined>(undefined)
  const start = useRef<number | undefined>(undefined)
  const closed = useRef(false)
  const close = useCallback(
    (action: 'open' | 'later' | 'dismiss' | 'check') => {
      if (closed.current) return
      closed.current = true
      window.clearTimeout(timer.current)
      void emitTo('main', 'card-action', { batch, action })
        .catch(() => {})
        .finally(() => invoke('dismiss_reminder_card', { batch }).catch(() => {}))
    },
    [batch]
  )
  const [name, setName] = useState<string>()
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let disposed = false
    const reg = listen<{ batch: string; name?: string }>('card-detail', ({ payload }) => {
      if (disposed || closed.current || payload.batch !== batch) return
      if (payload.name) setName(payload.name)
      else close('open')
    })
    void reg
      .then(() => {
        if (!disposed) setReady(true)
      })
      .catch(() => {})
    return () => {
      disposed = true
      void reg.then((stop) => stop()).catch(() => {})
    }
  }, [batch, close])
  function details() {
    if (count !== 1 || !ready || name) return close('open')
    void emitTo('main', 'card-action', { batch, action: 'reveal' }).catch(() => close('open'))
  }
  const resume = useCallback(() => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => close('dismiss'), 12000)
  }, [close])
  useEffect(() => {
    let disposed = false
    void canInterrupt().then((ok) => {
      if (disposed) return
      if (!ok) {
        close('dismiss')
        return
      }
      void getCurrentWindow()
        .show()
        .catch(() => close('dismiss'))
      resume()
    })
    return () => {
      disposed = true
      window.clearTimeout(timer.current)
    }
  }, [close, resume])
  return (
    <section
      className="reminder-card"
      onMouseEnter={() => window.clearTimeout(timer.current)}
      onMouseLeave={resume}
      onKeyDown={(e) => {
        if (e.key === 'Escape') close('dismiss')
      }}
      onPointerDown={(e) => {
        if (!(e.target as Element).closest('button')) {
          start.current = e.clientX
          e.currentTarget.setPointerCapture(e.pointerId)
        }
      }}
      onPointerCancel={() => {
        start.current = undefined
      }}
      onPointerUp={(e) => {
        if (
          start.current != null &&
          Math.abs(e.clientX - start.current) > e.currentTarget.clientWidth / 4
        )
          close('dismiss')
        start.current = undefined
      }}
    >
      <div className="quick-head">
        <strong>BlockHabit</strong>
        <button className="btn ghost" onClick={() => close('dismiss')}>
          {t.common.close}
        </button>
      </div>
      <span role="status" title={name}>
        {name ?? t.reminder.bannerTitle(count)}
      </span>
      <div className="quick-head">
        <button className="btn primary" onClick={details}>
          {t.reminder.quick.details}
        </button>
        {name && (
          <button className="btn ghost" onClick={() => close('check')}>
            {t.reminder.quick.check}
          </button>
        )}
        {!name && params.get('later') === 'true' && (
          <button className="btn ghost" onClick={() => close('later')}>
            {t.reminder.snoozeBtn}
          </button>
        )}
      </div>
    </section>
  )
}
