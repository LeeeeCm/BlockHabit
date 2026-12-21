import { UpcomingIntervals } from './today/UpcomingIntervals'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useTransient } from '../platform/useTransient'
import type { CheckInResult, Habit, HabitPeriod } from '../types'
import { useAppStore } from '../store/appStore'
import { useReminderStore } from '../store/reminderStore'
import { useTimerStore } from '../store/timerStore'
import { useTodayKey } from '../logic/useTodayKey'
import { parseKey } from '../logic/dates'
import { habitMetOnDay } from '../logic/checkin'
import { noBlockReason } from '../logic/blockHints'
import { currentBuildBlueprintId } from '../logic/blueprint'
import { echoDaysAgo as echoDaysAgoFor, pickEchoEntry } from '../logic/echo'
import { buildTodayScope } from '../logic/todayScope'
import { templateFrequency, type HabitTemplate } from '../logic/habitTemplates'
import { getNudgeConsent, setNudgeConsent, type NudgeConsent } from '../platform/eveningNudgePrefs'
import { EveningNudgeConsent } from '../components/EveningNudgeConsent'
import { blueprintOrder, getBlueprint } from '../logic/blueprints'
import { useI18n } from '../i18n'
import { playCelebrationSound } from '../audio/sound'
import { triggerHaptic } from '../platform'
import { ensureNotifyPermission } from '../platform/notify'
import {
  PERIOD_ORDER,
  focusHabitCard,
  type DropModalState,
  type TodayToast
} from './today/todayUtils'
import { TodayHeader } from './today/TodayHeader'
import { TodayCategoryFilter } from './today/TodayCategoryFilter'
import { TodayFullDayCard } from './today/TodayFullDayCard'
import { TodayEchoCapsule } from './today/TodayEchoCapsule'
import { TodayReminderBanner } from './today/TodayReminderBanner'
import { TodayEmptyState } from './today/TodayEmptyState'
import { TodayHabitSections } from './today/TodayHabitSections'
import { TodayRestNotice } from './today/TodayRestNotice'
import { TodayArchiveSection } from './today/TodayArchiveSection'
import { TodayOverlays } from './today/TodayOverlays'

interface Props {
  onCelebrate?: () => void
  /** F1：首启引导里「看看建造页」的跳转（由 App 提供） */
  onGoBuild?: () => void
  /** 提醒「开始打卡」跳转过来时待高亮的习惯 id（消费后回调清空） */
  focusHabitId?: string | null
  onFocusConsumed?: () => void
}

export default memo(function Today({
  onCelebrate,
  onGoBuild,
  focusHabitId,
  onFocusConsumed
}: Props) {
  const { t } = useI18n()
  const habits = useAppStore((s) => s.habits)
  const checkIns = useAppStore((s) => s.checkIns)
  const builds = useAppStore((s) => s.builds)
  const dayClaims = useAppStore((s) => s.dayClaims)
  const checkInDay = useAppStore((s) => s.checkInDay)
  const completedBlueprintIds = useAppStore((s) => s.completedBlueprintIds)
  const restoreHabit = useAppStore((s) => s.restoreHabit)
  const deleteHabit = useAppStore((s) => s.deleteHabit)
  const enableGentleDecay = useAppStore((s) => s.settings.enableGentleDecay !== false)
  const addHabit = useAppStore((s) => s.addHabit)
  const updateSettings = useAppStore((s) => s.updateSettings)
  const nudgeEnabled = useAppStore((s) => s.settings.eveningNudgeEnabled === true)
  const pendingReminders = useReminderStore((s) => s.pending)
  const reopenReminders = useReminderStore((s) => s.reopen)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Habit | null>(null)
  const [nudgeConsent, setNudgeConsentState] = useState<NudgeConsent | null>(() =>
    getNudgeConsent()
  )
  const [toast, setTransientToast] = useTransient<TodayToast>(2400)
  const [showArchive, setShowArchive] = useState(false)
  const [archDelete, setArchDelete] = useState<Habit | null>(null)
  const [dropModal, setDropModal] = useState<DropModalState | null>(null)
  /** 落块弹窗身份：每次打卡自增，关闭回调只在身份一致时生效（D-20261213-001） */
  const dropModalIdRef = useRef(0)
  const dropModalRef = useRef<DropModalState | null>(null)
  dropModalRef.current = dropModal
  // 「今天」由统一 hook 驱动：10s 轮询 + 聚焦/可见性刷新（跨午夜翻转）
  const day = useTodayKey()
  // 计算基准随「今天」走：跨午夜由 useTodayKey 统一翻转，移除每小时轮询（D-20261213-007；
  // 简报问候已随 D-20261213-002 移除，now 只服务连胜与回声胶囊的日粒度计算）
  const now = useMemo(() => parseKey(day), [day])
  // memo 化：下游 scope/grouped 等 useMemo 依赖此引用
  const active = useMemo(() => habits.filter((h) => !h.archivedAt), [habits])
  const archived = useMemo(() => habits.filter((h) => h.archivedAt), [habits])
  // D-20261129-136：今日页永远显示主线第一座未完成建筑，不受图鉴当前查看的建筑影响
  const buildBlueprintId = useMemo(
    () => currentBuildBlueprintId(completedBlueprintIds),
    [completedBlueprintIds]
  )
  const blueprint = getBlueprint(buildBlueprintId)
  const placedCount = useMemo(
    () => builds.filter((b) => b.blueprintId === buildBlueprintId).length,
    [builds, buildBlueprintId]
  )
  const total = blueprint.blocks.length
  const percent = Math.min(100, Math.round((placedCount / total) * 100))
  const placedCountRef = useRef(placedCount)
  placedCountRef.current = placedCount

  const [selectedCat, setSelectedCat] = useState<string | null>(null)
  const focusSessions = useTimerStore((s) => s.sessions)
  /** 正在计时的习惯 id：计时中的习惯即使今日休息/被筛掉也留在列表（D-20261213-001） */
  const runningHabitIds = useMemo(() => new Set(Object.keys(focusSessions)), [focusSessions])
  /**
   * 今日口径统一入口（D-20261213-001）：顶栏完成数、简报、分类胶囊、专注推荐、列表
   * 都看同一份「今日应做」集合。指定了星期的习惯（`frequency.type === 'custom'` 且
   * `days` 不含今天）今天不应做 —— 用户预期「设了星期一，就别在周二到周日冒出来」。
   */
  const scope = useMemo(
    () =>
      buildTodayScope({ active, checkIns, day, selectedCategory: selectedCat, runningHabitIds }),
    [active, checkIns, day, selectedCat, runningHabitIds]
  )
  /** 今天是否已领过全勤积木：领过之后即使再完成新习惯，也不该再出现「可领取」 */
  const claimedToday = useMemo(() => dayClaims.some((c) => c.date === day), [dayClaims, day])
  const allMetToday = scope.metCount === scope.due.length && scope.due.length > 0
  /**
   * 全勤卡的显示条件（D-20261126-121）：
   * - 今天还没领过 + 全部达标 → 可领取；
   * - 今天已领过 → 只在「本次领取的那个时刻之后没有新增未完成习惯」时保留完成态，
   *   但绝不再出现「领取」按钮（`claimed` 传给卡片，按钮自动变成「已领全勤」）。
   */
  const showFullDayCard = allMetToday

  const grouped = useMemo(() => {
    const g = new Map<HabitPeriod, Habit[]>()
    for (const p of PERIOD_ORDER) g.set(p, [])
    const sorted = [...scope.listed].sort((a, b) => {
      if (a.pinned && !b.pinned) return -1
      if (!a.pinned && b.pinned) return 1
      return 0
    })
    for (const h of sorted) g.get(h.period ?? 'any')!.push(h)
    return g
  }, [scope.listed])

  const hasAnyCheckIn = useMemo(() => checkIns.some((c) => !c.deletedAt), [checkIns])

  const echoEntry = useMemo(() => pickEchoEntry(checkIns, day, now), [checkIns, day, now])

  const echoDaysAgo = useMemo(
    () => (echoEntry ? echoDaysAgoFor(echoEntry.date, day) : 0),
    [echoEntry, day]
  )

  // 仍待处理的到点提醒（打卡/跳过/移除提醒后自动从横幅消失，与调度器剪枝同口径）
  const activeReminders = useMemo(
    () =>
      pendingReminders.filter((item) => {
        const h = habits.find((x) => x.id === item.habitId)
        return h !== undefined && !h.archivedAt && !habitMetOnDay(h, checkIns, day)
      }),
    [pendingReminders, habits, checkIns, day]
  )

  // 提醒「开始打卡」跳转：滚动到该习惯卡片并脉冲高亮
  const focusConsumedRef = useRef(onFocusConsumed)
  focusConsumedRef.current = onFocusConsumed
  useEffect(() => {
    if (!focusHabitId) return
    // 提醒目标被当前分类过滤排除时，先清过滤再聚焦（D-20261213-002 二轮）——
    // 否则滚动/脉冲落在一个不在列表里的卡片上，用户什么也看不到
    if (selectedCat && !scope.listed.some((h) => h.id === focusHabitId)) {
      setSelectedCat(null)
      return
    }
    focusHabitCard(focusHabitId)
    focusConsumedRef.current?.()
  }, [focusHabitId, selectedCat, scope.listed])
  const showToast = useCallback(
    (text: string, accent = false) => setTransientToast({ text, accent }, 2400),
    [setTransientToast]
  )

  const handleTemplatePick = useCallback(
    (template: HabitTemplate) => {
      triggerHaptic('light')
      const name = t.templates[template.id]
      addHabit(name, templateFrequency(), { period: template.period })
      showToast(t.templates.created(name), true)
    },
    [t, addHabit, showToast]
  )

  const handleNudgeEnable = useCallback(() => {
    triggerHaptic('light')
    setNudgeConsent('enabled')
    setNudgeConsentState('enabled')
    updateSettings({ eveningNudgeEnabled: true, eveningNudgeTime: '21:00' })
    // 在用户点「开启提醒」的当下申请系统通知权限，避免 21:00 突然弹权限框
    void ensureNotifyPermission()
    showToast(t.eveningNudge.enabledToast, true)
  }, [t, updateSettings, showToast])

  const handleNudgeDecline = useCallback(() => {
    setNudgeConsent('declined')
    setNudgeConsentState('declined')
  }, [])

  const handleHabitCheck = useCallback(
    (res: CheckInResult, h: Habit) => {
      // D-20261213-005：完整弹窗只留给里程碑 —— 落成或当前施工蓝图的第一块；
      // 其余掉块由卡片内联反馈（CardBlockDrop）承担，不抢焦点
      if (res.placed) {
        if (res.complete || res.placement?.index === 0) {
          setDropModal({
            id: ++dropModalIdRef.current,
            blueprintId: res.placement?.blueprintId ?? buildBlueprintId,
            habitName: h.name,
            placedCount: (res.placement?.index ?? placedCountRef.current) + 1,
            complete: res.complete,
            checkInId: res.checkInId
          })
          if (res.complete) playCelebrationSound()
        }
      } else {
        // F2：没有掉块时必须说清原因，而不是让用户以为「积木丢了」。
        // 判别规则抽到 pure logic（logic/blockHints）以便单测；这里只负责选文案。
        const reason = noBlockReason({
          completedBlueprints: completedBlueprintIds.length,
          blueprintTotal: blueprintOrder.length,
          placedCount: placedCountRef.current,
          activeBlueprintBlocks: getBlueprint(buildBlueprintId).blocks.length
        })
        showToast(
          reason === 'all-blueprints-complete'
            ? t.today.allBlueprintsDone
            : reason === 'active-blueprint-complete'
              ? t.today.activeCompleteNoBlock
              : t.today.checkedInToast(h.name),
          reason !== 'normal'
        )
      }
      // B1：连击每满 7 掉落的积木是点缀色奖励块 —— 让用户知道这块为什么不一样。
      // 用结算后的真实连胜数与单位（周频 = 周），不写死 7 天（D-20261213-008）
      if (res.bonus && res.streakAfter)
        showToast(t.today.streakBonusToast(res.streakAfter, h.frequency.type === 'weekly'), true)
    },
    [t, completedBlueprintIds, buildBlueprintId, showToast]
  )

  const handleEdit = useCallback((h: Habit) => {
    setEditing(h)
    setDialogOpen(true)
  }, [])

  const handleNoteSaved = useCallback(() => {
    showToast(t.reflections.engravedToast, true)
  }, [t, showToast])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'n') return
      const target = e.target as HTMLElement | null
      const inField =
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          Boolean(target.closest('input, textarea, select, [contenteditable="true"]')))
      // D-20261128-135：编辑/设置/提醒弹窗或文本输入中不抢 Ctrl+N，避免把旧表单切成新建
      if (inField || dialogOpen || dropModal || document.querySelector('[role="dialog"]')) {
        return
      }
      e.preventDefault()
      setEditing(null)
      setDialogOpen(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dialogOpen, dropModal])

  /** 打开「新建习惯」表单（头部与空态入口共用；Ctrl+N 走自己的快捷键监听） */
  function handleNewHabit() {
    setEditing(null)
    setDialogOpen(true)
  }

  /** 全勤领取：成功才庆祝；失败按 reason 给出可读原因（原内联逻辑，事件处理顺序不变） */
  function handleClaimDay() {
    const res = checkInDay()
    if (res.reason) {
      triggerHaptic('light')
      const failText =
        res.reason === 'incomplete'
          ? t.today.fullCard.claimFailIncomplete
          : res.reason === 'already'
            ? t.today.fullCard.claimFailAlready
            : t.today.fullCard.claimFailNoHabits
      showToast(failText, false)
      return
    }
    playCelebrationSound()
    showToast(
      res.bonus
        ? `${t.today.fullCard.claimToast} ${t.today.fullCard.claimBonusToast}`
        : t.today.fullCard.claimToast,
      true
    )
    if (res.complete) {
      setDropModal({
        id: ++dropModalIdRef.current,
        blueprintId: buildBlueprintId,
        habitName: t.today.fullCard.bonusHabitName,
        placedCount: placedCount + 1,
        complete: true
      })
    }
  }

  /** 归档区删除确认：先删数据再关确认框（与原内联 onConfirm 顺序一致） */
  function handleConfirmDeleteArchived() {
    if (!archDelete) return
    deleteHabit(archDelete.id)
    setArchDelete(null)
  }

  /** 积木掉落弹窗关闭：只关自己 —— 身份不一致的迟到回调（旧弹窗的退场计时）直接忽略 */
  function handleCloseDropModal(id: number) {
    const current = dropModalRef.current
    if (!current || current.id !== id) return
    const wasComplete = current.complete
    setDropModal(null)
    if (wasComplete) onCelebrate?.()
  }

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div className="page-top-bar today-top-bar">
        <TodayHeader
          now={now}
          blueprintId={blueprint.id}
          placedCount={placedCount}
          total={total}
          percent={percent}
          metCount={scope.metCount}
          activeCount={scope.due.length}
          onCelebrate={onCelebrate}
          onNewHabit={handleNewHabit}
        />
      </div>
      <div
        className="today-page-container"
        style={{
          // 滚动容器铺满整行，内容用左右 padding 保持 720px 居中：
          // 鼠标在左右留白处滚轮也能命中容器，而不是落在容器外。
          padding: '16px max(24px, calc(24px + (100% - 720px) / 2)) 32px',
          width: '100%',
          boxSizing: 'border-box',
          flex: 1,
          minHeight: 0,
          overflowY: 'auto'
        }}
      >
        {hasAnyCheckIn && nudgeConsent === null && !nudgeEnabled && (
          <EveningNudgeConsent onEnable={handleNudgeEnable} onDecline={handleNudgeDecline} />
        )}

        {scope.categories.length > 0 && (
          <TodayCategoryFilter
            categories={scope.categories}
            allCount={scope.allCount}
            selectedCat={scope.effectiveCategory}
            onSelectAll={() => setSelectedCat(null)}
            onToggleCategory={(category) =>
              setSelectedCat((curr) => (curr === category ? null : category))
            }
          />
        )}

        {showFullDayCard && (
          <TodayFullDayCard
            claimed={claimedToday}
            onClaim={handleClaimDay}
            onCelebrate={onCelebrate}
          />
        )}
        {echoEntry && (
          <TodayEchoCapsule
            note={echoEntry.note}
            daysAgo={echoDaysAgo}
            habitName={habits.find((h) => h.id === echoEntry.habitId)?.name || '—'}
          />
        )}

        {activeReminders.length > 0 && (
          <TodayReminderBanner reminders={activeReminders} onReopen={reopenReminders} />
        )}

        {active.length === 0 ? (
          <TodayEmptyState
            blueprintId={blueprint.id}
            onTemplatePick={handleTemplatePick}
            onNewHabit={handleNewHabit}
            onGoBuild={onGoBuild}
          />
        ) : scope.listed.length === 0 ? (
          <TodayRestNotice restingCount={scope.restingCount} />
        ) : (
          <TodayHabitSections
            grouped={grouped}
            checkIns={checkIns}
            now={now}
            day={day}
            enableGentleDecay={enableGentleDecay}
            onCheck={handleHabitCheck}
            onNoteSaved={handleNoteSaved}
            onEdit={handleEdit}
          />
        )}

        <UpcomingIntervals
          habits={active}
          day={day}
          running={runningHabitIds}
          onEdit={handleEdit}
        />
        {archived.length > 0 && (
          <TodayArchiveSection
            archived={archived}
            showArchive={showArchive}
            archDelete={archDelete}
            onToggleArchive={() => setShowArchive((v) => !v)}
            onRestore={restoreHabit}
            onDeleteRequest={setArchDelete}
            onCancelDelete={() => setArchDelete(null)}
            onConfirmDelete={handleConfirmDeleteArchived}
          />
        )}

        <TodayOverlays
          dialogOpen={dialogOpen}
          editing={editing}
          toast={toast}
          blueprint={blueprint}
          dropModal={dropModal}
          onCloseDialog={() => {
            setDialogOpen(false)
            setEditing(null)
          }}
          onEngraved={() => showToast(t.reflections.engravedToast, true)}
          onCloseDropModal={handleCloseDropModal}
        />
      </div>
    </div>
  )
})
