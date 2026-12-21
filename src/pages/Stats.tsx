import { PeriodReview } from './stats/PeriodReview'
import { SelectionGroup } from '../components/SelectionGroup'
import { useEffect, useMemo, useState } from 'react'
import { useTransient } from '../platform/useTransient'
import { useAppStore } from '../store/appStore'
import { echoDaysAgo as echoDaysAgoFor, pickEchoEntry } from '../logic/echo'
import { useTodayKey } from '../logic/useTodayKey'
import { parseKey, todayKey } from '../logic/dates'
import { GuideTip } from '../components/GuideTip'
import { MemorabiliaDialog } from '../components/MemorabiliaDialog'
import { IconEcho, IconNote, IconStats } from '../components/Icons'
import { useI18n } from '../i18n'
import { triggerHaptic } from '../platform'
import { downloadBlob } from '../platform/download'
import { hasSeenTip, markTipSeen } from '../platform/guideTips'
import { StatsChronicleView } from './stats/StatsChronicleView'
import { StatsEchoCapsule } from './stats/StatsEchoCapsule'
import { StatsHeader } from './stats/StatsHeader'
import { StatsMetricsView } from './stats/StatsMetricsView'
import { StatsRepairDialog } from './stats/StatsRepairDialog'
import type { RepairTarget } from './stats/types'

export default function Stats() {
  const { t } = useI18n()
  const habits = useAppStore((s) => s.habits)
  const checkIns = useAppStore((s) => s.checkIns)
  const repairBricks = useAppStore((s) => s.repairBricks ?? 0)
  const refreshRepairAllowance = useAppStore((s) => s.refreshRepairAllowance)
  const applyRepairBrick = useAppStore((s) => s.useRepairBrick)
  const toggleCheckInStar = useAppStore((s) => s.toggleCheckInStar)

  const [selectedView, setViewMode] = useState<'metrics' | 'chronicle' | 'review'>()
  const viewMode = selectedView ?? 'metrics'
  const [searchQuery, setSearchQuery] = useState('')
  const [filterHabitId, setFilterHabitId] = useState<string>('all')
  const [filterMood, setFilterMood] = useState<string>('all')
  const [onlyStarred, setOnlyStarred] = useState(false)
  const [visibleCount, setVisibleCount] = useState(25)

  useEffect(() => {
    setVisibleCount(25)
  }, [filterHabitId, filterMood, onlyStarred, searchQuery])

  const [repairTarget, setRepairTarget] = useState<RepairTarget | null>(null)
  // F8：进入统计页结算本月修复积木额度（跨月后打开即生效）
  useEffect(() => {
    refreshRepairAllowance()
  }, [refreshRepairAllowance])
  const [toast, showToast] = useTransient<string>(2500)
  const [memorabiliaOpen, setMemorabiliaOpen] = useState(false)
  // 页面提示（D-20261110-054）：有在册习惯时首次给出热图读法；状态初始化时只读一次 localStorage
  const [showGuideTip, setShowGuideTip] = useState(() => !hasSeenTip('stats'))

  // 连胜计算基准随「今天」走：跨午夜由 useTodayKey 翻转驱动，不做每小时轮询（D-20261213-007）
  const today = useTodayKey()
  const now = useMemo(() => parseKey(today), [today])
  const active = useMemo(() => habits.filter((h) => !h.archivedAt), [habits])
  // 提示只出现在指标视图（热图所在处）；挂载即标记已读
  const guideTipVisible = showGuideTip && active.length > 0 && viewMode === 'metrics'
  useEffect(() => {
    if (guideTipVisible) markTipSeen('stats')
  }, [guideTipVisible])

  const grandTotalMinutes = useMemo(
    () => checkIns.reduce((sum, c) => (c.deletedAt ? sum : sum + (c.actualMinutes ?? 0)), 0),
    [checkIns]
  )

  // 积木历史回响：提取过往（非今日）具有随笔的打卡记录
  const echoEntry = useMemo(() => pickEchoEntry(checkIns, today, now), [checkIns, today, now])

  const echoDaysAgo = useMemo(
    () => (echoEntry ? echoDaysAgoFor(echoEntry.date, today) : 0),
    [echoEntry, today]
  )
  const filteringChronicle =
    viewMode === 'chronicle' &&
    (filterHabitId !== 'all' || filterMood !== 'all' || onlyStarred || !!searchQuery.trim())

  // 手账长廊项目过滤
  const chronicleItems = useMemo(() => {
    if (viewMode !== 'chronicle') return []
    // D-20261126-118：写了自定义心境也算一条手账（不一定有随笔）
    let list = checkIns.filter((c) => !c.deletedAt && (c.note?.trim() || c.moodNote?.trim()))
    if (filterHabitId !== 'all') {
      list = list.filter((c) => c.habitId === filterHabitId)
    }
    if (filterMood !== 'all') {
      list = list.filter((c) =>
        c.moodNote?.trim() ? filterMood === 'custom' : c.mood === filterMood
      )
    }
    if (onlyStarred) {
      list = list.filter((c) => c.starred)
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      list = list.filter((c) => {
        const h = habits.find((x) => x.id === c.habitId)
        const moodText = c.moodNote?.trim()
          ? c.moodNote.toLowerCase()
          : c.mood
            ? t.microMood[c.mood].toLowerCase()
            : ''
        return (
          c.note?.toLowerCase().includes(q) ||
          c.date.includes(q) ||
          h?.name.toLowerCase().includes(q) ||
          moodText.includes(q)
        )
      })
    }
    list.sort((a, b) => b.date.localeCompare(a.date))
    return list
  }, [viewMode, checkIns, filterHabitId, filterMood, onlyStarred, searchQuery, habits, t.microMood])

  async function handleExportMarkdown() {
    const lines = [
      `# BlockHabit ${t.stats.exportTitle}`,
      '',
      `> ${t.stats.exportDate}: ${todayKey()} | ${t.stats.exportCount(chronicleItems.length)}`,
      '',
      '---',
      ''
    ]
    for (const item of chronicleItems) {
      const h = habits.find((x) => x.id === item.habitId)
      const moodLabel = item.moodNote?.trim()
        ? item.moodNote.trim()
        : item.mood
          ? t.microMood[item.mood]
          : undefined
      lines.push(`### ${item.date} · ${h?.name || '—'}`)
      if (item.actualMinutes) {
        lines.push(`- **${t.stats.exportFocus}**: ${t.stats.metric.minutes(item.actualMinutes)}`)
      }
      if (moodLabel) {
        lines.push(`- **${t.stats.exportMood}**: ${moodLabel}`)
      }
      if (item.starred) {
        lines.push(`- **${t.stats.exportFeatured}**: ⭐`)
      }
      if (item.note?.trim()) {
        lines.push(`- **${t.stats.exportReflection}**: ${item.note.trim()}`)
      }
      lines.push('')
    }

    const content = lines.join('\n')
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(content)
      } else {
        throw new Error('Clipboard API unavailable')
      }
      showToast(t.reflections.exportSuccessToast, 2500)
    } catch {
      const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
      downloadBlob(`blockhabit-chronicle-${todayKey()}.md`, blob)
      showToast(t.reflections.exportSuccessToast)
    }
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div className="page-top-bar stats-top-bar">
        <StatsHeader
          t={t}
          grandTotalMinutes={grandTotalMinutes}
          repairBricks={repairBricks}
          onOpenMemorabilia={() => setMemorabiliaOpen(true)}
        />
      </div>
      <div
        className="stats-page-container"
        style={{
          // 与今日页同理：容器铺满整行，左右 padding 保持 680px 内容居中；
          // 鼠标在两侧留白处滚轮也能命中滚动容器。
          padding: '24px max(24px, calc(24px + (100% - 680px) / 2)) 80px',
          width: '100%',
          boxSizing: 'border-box',
          flex: 1,
          minHeight: 0,
          overflowY: 'auto'
        }}
      >
        {/* 苹果风格分段视图控制器 */}
        <SelectionGroup className="apple-segmented" style={{ marginBottom: 18 }}>
          <button
            type="button"
            className={`apple-segmented-item${viewMode === 'metrics' ? ' active' : ''}`}
            onClick={() => {
              triggerHaptic('selection')
              if (viewMode !== 'metrics') setViewMode('metrics')
            }}
          >
            <IconStats size={14} />
            <span>{t.stats.tabMetrics}</span>
          </button>
          <button
            type="button"
            className={`apple-segmented-item${viewMode === 'chronicle' ? ' active' : ''}`}
            onClick={() => {
              triggerHaptic('selection')
              setViewMode('chronicle')
            }}
          >
            <IconNote size={14} />
            <span>{t.stats.tabChronicle}</span>
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'review'}
            className={'apple-segmented-item' + (viewMode === 'review' ? ' active' : '')}
            onClick={() => {
              triggerHaptic('selection')
              setViewMode('review')
            }}
          >
            <IconEcho size={14} />
            <span>{t.growth.review}</span>
          </button>
        </SelectionGroup>

        {viewMode !== 'review' && !filteringChronicle && (
          <StatsEchoCapsule echoEntry={echoEntry} echoDaysAgo={echoDaysAgo} habits={habits} />
        )}

        {/* D-20261110-054：首次进入说明热图灰阶与点击行为 */}
        {guideTipVisible && (
          <GuideTip
            variant="inline"
            title={t.guide.statsTitle}
            body={t.guide.statsBody}
            dismissLabel={t.guide.gotIt}
            onDismiss={() => setShowGuideTip(false)}
          />
        )}

        <div key={viewMode} className={selectedView ? 'motion-section' : undefined}>
          {viewMode === 'review' ? (
            <PeriodReview habits={habits} checks={checkIns} today={today} />
          ) : viewMode === 'metrics' ? (
            <StatsMetricsView
              t={t}
              habits={habits}
              checkIns={checkIns}
              now={now}
              today={today}
              repairBricks={repairBricks}
              onRequestRepair={setRepairTarget}
              onRefreshRepair={refreshRepairAllowance}
              onToast={showToast}
            />
          ) : (
            <StatsChronicleView
              t={t}
              habits={habits}
              items={chronicleItems}
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
              filterHabitId={filterHabitId}
              onFilterHabitIdChange={setFilterHabitId}
              filterMood={filterMood}
              onFilterMoodChange={setFilterMood}
              onlyStarred={onlyStarred}
              onToggleOnlyStarred={() => setOnlyStarred((v) => !v)}
              visibleCount={visibleCount}
              onLoadMore={() => setVisibleCount((prev) => prev + 25)}
              onExportMarkdown={handleExportMarkdown}
              onToggleStar={toggleCheckInStar}
            />
          )}
        </div>

        {repairTarget && (
          <StatsRepairDialog
            t={t}
            target={repairTarget}
            repairBricks={repairBricks}
            onCancel={() => setRepairTarget(null)}
            onConfirm={() => {
              const res = applyRepairBrick(repairTarget.habitId, repairTarget.date)
              setRepairTarget(null)
              if (res.ok) {
                showToast(t.stats.repairSuccessToast(repairTarget.habitName), 2500)
              } else {
                const reasonToast: Record<string, string> = {
                  'rest-day': t.today.restDay,
                  'no-bricks': t.stats.repairNoBricksToast,
                  already: t.stats.repairAlreadyToast,
                  'no-habit': t.stats.repairNoHabitToast,
                  archived: t.stats.repairArchivedToast,
                  future: t.stats.repairFutureToast,
                  'out-of-window': t.stats.repairLimitToast,
                  'before-creation': t.stats.repairBeforeCreationToast
                }
                showToast(reasonToast[res.reason ?? ''] ?? t.stats.repairFailToast, 2500)
              }
            }}
          />
        )}

        {toast && (
          <div className="toast" role="status">
            {toast}
          </div>
        )}
        {memorabiliaOpen && <MemorabiliaDialog onClose={() => setMemorabiliaOpen(false)} />}
      </div>
    </div>
  )
}
