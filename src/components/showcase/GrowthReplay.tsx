import { useEffect, useMemo, useState } from 'react'
import { useAppStore } from '../../store/appStore'
import { getBlueprintName, useI18n } from '../../i18n'
import { blueprints } from '../../logic/blueprints'
import { growthReplay, replayMonths, type GrowthReplay as Timeline } from '../../logic/growthReplay'
import { downloadBlob } from '../../platform/download'
import { prefersReducedMotion } from '../../platform/dom'
import { BlueprintThumb } from '../BlueprintThumb'
import { GrowthDialog } from '../GrowthDialog'

function Sources({ building }: { building: Timeline['buildings'][number] }) {
  const { t, lang } = useI18n()
  const g = t.growth
  const [limit, setLimit] = useState(12)
  const entries = building.blocks.slice(0, limit)
  return (
    <div className="growth-stack growth-rule motion-section">
      <strong>
        {getBlueprintName(building.id, lang)} · {g.sources}
      </strong>
      {entries.map(({ id, name, date, fullDay, check }) => (
        <div key={id}>
          <div className="growth-row growth-split">
            <span>{check?.date ?? date ?? g.unknown}</span>
            <b>{fullDay ? g.fullDay : (name ?? g.unknown)}</b>
          </div>
          {check?.note && <div className="growth-sub">{check.note}</div>}
          {check && check.date !== date && (
            <span className="growth-sub">
              {g.placed} {date ?? g.unknown}
            </span>
          )}
        </div>
      ))}
      {limit < building.blocks.length && (
        <button className="btn ghost" onClick={() => setLimit((n) => n + 24)}>
          {g.more}
        </button>
      )}
    </div>
  )
}

export function GrowthReplay({ onClose }: { onClose: () => void }) {
  const { t, lang } = useI18n()
  const g = t.growth
  const builds = useAppStore((s) => s.builds)
  const checks = useAppStore((s) => s.checkIns)
  const habits = useAppStore((s) => s.habits)
  const data = useMemo(() => growthReplay(builds, checks, habits), [builds, checks, habits])
  const [choice, setYear] = useState<number>()
  const year = choice && data.years.includes(choice) ? choice : data.years[0]
  const frames = useMemo(() => replayMonths(data, year ?? new Date().getFullYear()), [data, year])
  const [index, setIndex] = useState<number>()
  const [playing, setPlaying] = useState(false)
  const [reduced, setReduced] = useState(prefersReducedMotion)
  const [selected, setSelected] = useState('')
  const [failed, setFailed] = useState(false)
  const last = Math.max(0, ...frames.map((f, i) => (f.added || f.checks ? i : 0)))
  const pos = Math.min(last, index ?? last)
  const frame = frames[pos]
  const chosen = data.buildings.find((b) => b.id === selected)
  const [showAll, setShowAll] = useState(false)
  const models = playing || !showAll ? frame.models.slice(0, 3) : frame.models
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const sync = () => {
      setReduced(!!media?.matches)
      if (media?.matches) setPlaying(false)
    }
    media?.addEventListener?.('change', sync)
    return () => media?.removeEventListener?.('change', sync)
  }, [])
  useEffect(() => {
    if (!playing) return
    if (pos >= last || reduced) {
      setPlaying(false)
      return
    }
    const pauseHidden = () => {
      if (document.hidden) setPlaying(false)
    }
    document.addEventListener('visibilitychange', pauseHidden)
    const timer = window.setTimeout(() => setIndex(pos + 1), 1150)
    return () => {
      document.removeEventListener('visibilitychange', pauseHidden)
      window.clearTimeout(timer)
    }
  }, [pos, last, playing, reduced])
  function seek(n: number) {
    setPlaying(false)
    setIndex(n)
    setShowAll(false)
  }
  function snapshot() {
    const lines = ['# BlockHabit · ' + year + ' · ' + g.replay, '']
    for (const f of frames.slice(0, last + 1)) {
      lines.push('## ' + f.month, '', g.monthFacts(f.added, f.checks, f.total), '')
      for (const item of f.models)
        lines.push('- ' + getBlueprintName(item.id, lang) + ' +' + item.newBlocks)
      lines.push('')
    }
    for (const b of data.buildings)
      if (b.completedAt?.startsWith(year + '-'))
        lines.push('- ' + b.completedAt + ' · ' + getBlueprintName(b.id, lang))
    setFailed(
      !downloadBlob(
        'BlockHabit-' + year + '-growth.md',
        new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' })
      )
    )
  }
  return (
    <GrowthDialog
      title={g.replay}
      onClose={onClose}
      footer={
        <>
          {failed && <span role="alert">{g.failed}</span>}
          {year && (
            <button className="btn ghost" onClick={snapshot}>
              {t.yearbook.exportMarkdown}
            </button>
          )}
          <button className="btn primary" onClick={onClose}>
            {t.common.close}
          </button>
        </>
      }
    >
      <div className="growth-stack">
        {year ? (
          <>
            <div className="growth-row growth-split">
              <select
                className="growth-year"
                aria-label={g.year}
                value={year}
                onChange={(e) => {
                  setYear(Number(e.target.value))
                  setSelected('')
                  setIndex(undefined)
                  setPlaying(false)
                  setShowAll(false)
                }}
              >
                {data.years.map((y) => (
                  <option key={y} value={y}>
                    {t.yearbook.yearTitle(y)}
                  </option>
                ))}
              </select>
              <b>{frame.month}</b>
            </div>
            <div className="growth-stack motion-section" key={frame.month}>
              <div className="growth-models">
                {models.map(
                  (m) =>
                    blueprints[m.id] && (
                      <button
                        className="growth-model"
                        key={m.id}
                        onClick={() => {
                          setPlaying(false)
                          setSelected(m.id)
                        }}
                      >
                        <BlueprintThumb blueprint={blueprints[m.id]} placedCount={m.count} />
                        {getBlueprintName(m.id, lang)} · {m.count}/{blueprints[m.id].blocks.length}
                      </button>
                    )
                )}
                {!models.length && <span className="growth-sub">{g.noBlocks}</span>}
              </div>
              {frame.models.length > models.length && !playing && (
                <button className="pill-action" onClick={() => setShowAll(true)}>
                  {g.more}
                </button>
              )}
              <span>{g.monthFacts(frame.added, frame.checks, frame.total)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={last}
              disabled={!last}
              value={pos}
              aria-label={g.month}
              aria-valuetext={frame.month}
              onChange={(e) => seek(Number(e.target.value))}
            />
            <div className="growth-row">
              {!reduced && last > 0 && (
                <button
                  className="btn primary"
                  onClick={() => {
                    if (pos === last) setIndex(0)
                    setSelected('')
                    setPlaying((v) => !v)
                  }}
                >
                  {playing ? g.pause : pos === last ? g.replayStart : g.play}
                </button>
              )}
              <button className="pill-action" disabled={pos === 0} onClick={() => seek(pos - 1)}>
                {g.prev}
              </button>
              <button className="pill-action" disabled={pos === last} onClick={() => seek(pos + 1)}>
                {g.next}
              </button>
              <button className="pill-action" disabled={pos === last} onClick={() => seek(last)}>
                {g.end}
              </button>
            </div>
          </>
        ) : (
          <span className="growth-sub">{g.empty}</span>
        )}
        {chosen && <Sources key={chosen.id} building={chosen} />}
        <strong className="growth-rule">{g.timeline}</strong>
        {!data.buildings.length && <span className="growth-sub">{g.noBlocks}</span>}
        {data.buildings.map((b) => (
          <button
            key={b.id}
            aria-pressed={selected === b.id}
            className="growth-row growth-split growth-building"
            onClick={() => {
              setPlaying(false)
              setSelected(selected === b.id ? '' : b.id)
              if (b.completedAt) {
                setYear(Number(b.completedAt.slice(0, 4)))
                seek(Number(b.completedAt.slice(5, 7)) - 1)
              }
            }}
          >
            <span>{getBlueprintName(b.id, lang)}</span>
            <span>
              {b.complete ? (b.completedAt ?? g.unknown) : g.building + ' · ' + b.blocks.length}
            </span>
          </button>
        ))}
        {data.unknown > 0 && <span className="growth-sub">{g.undated(data.unknown)}</span>}
      </div>
    </GrowthDialog>
  )
}
