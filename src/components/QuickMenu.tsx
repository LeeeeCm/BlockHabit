import { useEffect, useState, useRef } from 'react'
import { emitTo, listen } from '@tauri-apps/api/event'
import type { MenuReply, MenuRequest, MenuTarget, QuickAction } from '../app/menuActions'
import { useI18n } from '../i18n'
import './quickMenu.css'

export function QuickMenu({ target, back }: { target: MenuTarget; back: () => void }) {
  const { t } = useI18n()
  const labels = t.reminder.quick
  const [reply, setReply] = useState<MenuReply>()
  const [busy, setBusy] = useState(true)
  const [filter, setFilter] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const messageSent = useRef(false)
  const send = useRef<(token?: string, action?: QuickAction) => void>(() => {})
  useEffect(() => {
    let closed = false
    let waiting = ''
    let timeout: number | undefined
    const fail = () => {
      if (closed) return
      waiting = ''
      setReply(undefined)
      setBusy(false)
    }
    const registration = listen<MenuReply>('quick-reply', ({ payload }) => {
      if (closed || !waiting || payload.request !== waiting) return
      window.clearTimeout(timeout)
      waiting = ''
      setReply(payload)
      if (messageSent.current) search.current?.focus()
      setBusy(false)
    })
    send.current = (token, action) => {
      if (waiting || closed) return
      messageSent.current = !!action
      waiting = crypto.randomUUID()
      const message: MenuRequest = { target, request: waiting, token, action }
      setBusy(true)
      timeout = window.setTimeout(fail, 3000)
      void registration
        .then(() => {
          if (!closed && waiting === message.request)
            return emitTo('main', 'quick-request', message)
        })
        .catch(() => {
          if (waiting === message.request) fail()
        })
    }
    send.current()
    return () => {
      closed = true
      window.clearTimeout(timeout)
      void registration.then((fn) => fn()).catch(() => {})
    }
  }, [target])
  const data = reply?.snapshot
  useEffect(() => {
    if (!data) return
    const midnight = new Date()
    midnight.setHours(24, 0, 0, 0)
    const at = Math.min(+midnight, data.refreshAt ?? Infinity)
    const timer = window.setTimeout(() => send.current(), Math.max(0, at - Date.now()) + 1)
    return () => window.clearTimeout(timer)
  }, [data])
  const items = data?.items.filter((item) =>
    item.name.toLocaleLowerCase().includes(filter.trim().toLocaleLowerCase())
  )
  return (
    <section className="quick-menu" aria-label={labels.title} aria-busy={busy}>
      <div className="quick-head">
        <strong>
          {t.nav.today} {data && `${data.done}/${data.total}`}
        </strong>
        <button className="btn ghost" onClick={back}>
          {labels.back}
        </button>
      </div>
      {data ? (
        <>
          <input
            ref={search}
            autoFocus
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={labels.search}
            aria-label={labels.search}
          />
          <div className="quick-items">
            {reply?.stale && <p role="status">{labels.stale}</p>}
            {items?.map((item) => (
              <div className="quick-row" key={item.token}>
                <span>
                  {item.name}
                  {item.counter && ` ${item.counter.value}/${item.counter.target}`}
                </span>
                <div>
                  {item.actions.map((action) => (
                    <button
                      key={action}
                      className="btn ghost"
                      disabled={busy}
                      aria-label={`${item.name} · ${labels[action]}`}
                      onClick={() => send.current(item.token, action)}
                    >
                      {labels[action]}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {!items?.length && (
              <p role="status">
                {data.items.length ? labels.none : data.total ? t.tray.tooltipDone : labels.empty}
              </p>
            )}
          </div>
        </>
      ) : busy ? (
        <span role="status">{labels.loading}</span>
      ) : (
        <button className="btn ghost" onClick={() => send.current()}>
          {labels.retry}
        </button>
      )}
    </section>
  )
}
