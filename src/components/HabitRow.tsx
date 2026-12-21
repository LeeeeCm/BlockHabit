import { earnedMinutes, restRemaining, type FocusPlan as Plan } from '../logic/focusPlan'
import { scheduleRest } from '../app/FocusRest'
import { useCallback, useEffect, useRef, useState, memo } from 'react'
import { useInlineEditorFocus } from './useInlineEditorFocus'
import { usePlatform, triggerHaptic } from '../platform'
import { isImeComposing } from '../platform/ime'
import type { CheckInResult, Habit, MicroMood } from '../types'
import { useAppStore } from '../store/appStore'
import { useTimerStore } from '../store/timerStore'
import { canCheckInHabit, isHabitDueOnDay } from '../logic/checkin'
import { effectiveTargetMs } from '../logic/focusSession'
import { selectHabitCheckInSlice } from '../store/habitSelectors'
import { playComboChime, playSnapSound } from '../audio/sound'
import { useI18n } from '../i18n'
import { IconPin } from './Icons'
import { HabitRowHeader } from './habitrow/HabitRowHeader'
import { HabitCounterSection } from './habitrow/HabitCounterSection'
import { HabitReflectionSection } from './habitrow/HabitReflectionSection'
import { HabitFocusSection } from './habitrow/HabitFocusSection'
import { HabitRowDialogs } from './habitrow/HabitRowDialogs'
import { CardBlockDrop } from './habitrow/CardBlockDrop'
import { MoodPickerDialog } from './MoodPickerDialog'
import { isQuotaOnlyDone, weekMissed } from './habitrow/helpers'

interface Props {
  habit: Habit
  done: boolean
  streak: number
  inRestPeriod?: boolean
  day: string
  onCheck?: (res: CheckInResult, habit: Habit) => void
  onEdit?: (habit: Habit) => void
  /** 随笔镌刻保存成功后的回调（宿主页用于弹 toast） */
  onNoteSaved?: () => void
  /** 昨日休整、今日打卡已接续（韧性保护生效，卡片展示反馈） */
  resilienceProtected?: boolean
  /** DOM 锚点 id（提醒「开始打卡」跳转后滚动+高亮定位用） */
  domId?: string
}

/**
 * 双列大卡片：
 * 点击未完成卡片 → 开始倒计时（蓝色/进行中）；倒计时到点 → 提醒后再次点击 → 真正打卡（绿色）。
 */
export const HabitRow = memo(function HabitRow({
  habit,
  done,
  streak,
  inRestPeriod,
  day,
  onCheck,
  onEdit,
  onNoteSaved,
  resilienceProtected,
  domId
}: Props) {
  const { isMobile } = usePlatform()
  const { t } = useI18n()
  const checkIn = useAppStore((s) => s.checkIn)
  const uncheckIn = useAppStore((s) => s.uncheckIn)
  const deleteHabit = useAppStore((s) => s.deleteHabit)
  const archiveHabit = useAppStore((s) => s.archiveHabit)
  const togglePinHabit = useAppStore((s) => s.togglePinHabit)
  const recordCheckInNote = useAppStore((s) => s.recordCheckInNote)
  const { todayCheckIns, todayCheckIn, counterVal, weekCount } = useAppStore((s) =>
    selectHabitCheckInSlice(s.checkIns, habit, day)
  )
  const session = useTimerStore((s) => s.sessions[habit.id])
  const startTimer = useTimerStore((s) => s.start)
  const cancelTimer = useTimerStore((s) => s.cancel)

  const [pulse, setPulse] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [now, setNow] = useState(Date.now())
  const [showEarlyConfirm, setShowEarlyConfirm] = useState(false)
  const [showUndoConfirm, setShowUndoConfirm] = useState(false)
  const [floatingPill, setFloatingPill] = useState<string | null>(null)
  /** D-20261213-005：本次打卡的卡内落块反馈（就地短促动画，里程碑仍走完整弹窗） */
  const [drop, setDrop] = useState<CheckInResult | null>(null)
  /** 脉冲/浮标复位计时器：重复打卡时取消替换，卸载时清理，避免过期反馈 */
  const feedbackTimerRef = useRef<number | undefined>(undefined)

  const isCounter = habit.kind === 'counter'
  const targetVal = habit.targetValue ?? 1
  const counterRatio = Math.min(1, counterVal / targetVal)
  const stepVal = habit.step ?? 1
  const [editingNote, setEditingNote] = useState(false)
  const [noteVal, setNoteVal] = useState(todayCheckIn?.note ?? '')
  const [moodVal, setMoodVal] = useState<MicroMood | undefined>(todayCheckIn?.mood)
  const [moodNoteVal, setMoodNoteVal] = useState<string | undefined>(todayCheckIn?.moodNote)
  const [starVal, setStarVal] = useState<boolean>(todayCheckIn?.starred ?? false)
  /** 随笔编辑模块的 DOM 边界：只有点击它外面才取消编辑 */
  const noteFocus = useInlineEditorFocus()
  const reflectionRef = useRef<HTMLDivElement>(null)
  /** 心境选择弹窗（D-20261126-118） */
  const [moodPickerOpen, setMoodPickerOpen] = useState(false)
  useEffect(() => {
    setNoteVal(todayCheckIn?.note ?? '')
    setMoodVal(todayCheckIn?.mood)
    setMoodNoteVal(todayCheckIn?.moodNote)
    setStarVal(todayCheckIn?.starred ?? false)
  }, [todayCheckIn?.note, todayCheckIn?.mood, todayCheckIn?.moodNote, todayCheckIn?.starred])

  const cancelNoteEdit = useCallback(() => {
    setNoteVal(todayCheckIn?.note ?? '')
    setMoodVal(todayCheckIn?.mood)
    setMoodNoteVal(todayCheckIn?.moodNote)
    setStarVal(todayCheckIn?.starred ?? false)
    setEditingNote(false)
  }, [todayCheckIn])

  // D-20261128-132：随笔编辑只在「点击模块外」时取消。
  // 键盘输入、鼠标移出卡片、焦点变化都不再取消；心境弹窗打开期间不把弹窗点击算作模块外。
  useEffect(() => {
    if (!editingNote) return
    const onPointerDown = (event: PointerEvent) => {
      if (moodPickerOpen) return
      const node = reflectionRef.current
      if (node && event.target instanceof Node && node.contains(event.target)) return
      cancelNoteEdit()
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => document.removeEventListener('pointerdown', onPointerDown, true)
  }, [editingNote, moodPickerOpen, cancelNoteEdit])

  function commitNote() {
    noteFocus.requestReturn()
    if (todayCheckIn) {
      recordCheckInNote(
        todayCheckIn.id,
        noteVal,
        moodNoteVal ? null : (moodVal ?? null),
        starVal,
        moodNoteVal ?? null
      )
      onNoteSaved?.()
    }
    setEditingNote(false)
  }
  useEffect(() => {
    if (!session) return
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [session])

  const clearDrop = useCallback(() => setDrop(null), [])

  // 卸载时清理反馈计时器（脉冲/浮标），杜绝过期回调写入已卸载组件
  useEffect(() => {
    return () => clearTimeout(feedbackTimerRef.current)
  }, [])

  /** 掉块且非里程碑（非落成、非首块）时挂卡内落块；里程碑交给完整弹窗 */
  function showDrop(res: CheckInResult) {
    setDrop(res.placed && !res.complete && (res.placement?.index ?? 0) > 0 ? res : null)
  }

  /** 脉冲/浮标统一复位：重复触发先取消上一计时，避免旧计时提前清掉新反馈 */
  function scheduleFeedbackReset(ms: number) {
    clearTimeout(feedbackTimerRef.current)
    feedbackTimerRef.current = window.setTimeout(() => {
      setPulse(false)
      setFloatingPill(null)
    }, ms)
  }

  const missed = !done && weekMissed(habit, weekCount, day)
  /** 周配额已满、今日未打卡：卡片显示完成，但今日没有可撤销的记录 */
  const doneByQuotaOnly = done && isQuotaOnlyDone(habit, weekCount, todayCheckIns.length)
  const isFocus = habit.kind === 'focus'
  const targetMs = (habit.targetMinutes ?? 25) * 60_000
  // B2/B4：摆件可延长会话，今日页必须用「含延长的有效目标」，否则会在原目标提前显示「待确认」
  const sessionTargetMs = session ? effectiveTargetMs(session) : targetMs
  const elapsed = session ? Math.max(0, now - session.startedAt) : 0
  const running = isFocus && !!session && elapsed < sessionTargetMs
  const ended = isFocus && !!session && elapsed >= sessionTargetMs
  const progressRatio = sessionTargetMs > 0 ? elapsed / sessionTargetMs : 1
  const actualMinutes = session ? earnedMinutes(session, now) : 1
  /** 到点确认入账时长：含摆件延长的会话有效目标（D-20261213-001） */
  const endedMinutes = Math.max(
    1,
    Math.round((sessionTargetMs + (session?.plan?.confirmedMs ?? 0)) / 60_000)
  )

  const isDueToday = isHabitDueOnDay(habit, day)
  const isRestDay = !done && !isDueToday
  // D-20261213-002：元信息只保留有信息量的项 —— 时段（=分组标题）、专注时长（=开始按钮）、
  // 量化目标（=进度数值）、「瞬时打卡」（=默认）全部不再重复；「每天」也不占行。
  const freqLabel = (() => {
    if (habit.frequency.type === 'daily')
      return habit.frequency.interval ? t.growth.cadence(habit.frequency.interval.days) : ''
    if (habit.frequency.type === 'weekly') {
      return habit.kind === 'counter'
        ? t.today.freqWeekly(habit.frequency.times)
        : t.today.freqWeeklyProgress(weekCount, habit.frequency.times)
    }
    const days = habit.frequency.days
    if (days.length === 7) return ''
    if (days.length === 5 && [1, 2, 3, 4, 5].every((d) => days.includes(d)))
      return t.today.freqWeekdays
    if (days.length === 2 && [6, 7].every((d) => days.includes(d))) return t.today.freqWeekends
    return t.today.freqCustom(days.map((d) => t.common.weekdaysShort[d - 1]))
  })()
  const meta = [
    ended ? t.today.timingTooltip : '',
    session?.plan && session.plan.rounds > 1
      ? t.growth.round(session.plan.round, session.plan.rounds)
      : '',
    habit.category ? `#${habit.category}` : '',
    freqLabel,
    inRestPeriod && !done ? t.today.inRestPeriod : '',
    resilienceProtected ? t.today.resilienceContinuation : '',
    isRestDay ? t.today.restDay : '',
    streak > 0 ? t.stats.currentStreak(streak, habit.frequency.type === 'weekly') : ''
  ]
    .filter(Boolean)
    .join(' · ')
  function performCheckIn(actualMins?: number, noteText?: string) {
    if (isFocus && session && useTimerStore.getState().sessions[habit.id] !== session) return
    const verdict = canCheckInHabit(habit, todayCheckIns, day, weekCount)
    if (!verdict.ok) return
    const res = checkIn(habit.id, actualMins, noteText)
    // 被规则拒绝（如快速双击的第二击）：无震动、无音效、无浮标、不触发成功提示
    if (res.reason) return
    triggerHaptic('medium')
    if (session?.plan?.finishBreak && res.checkInId) scheduleRest(habit.id, res.checkInId)
    cancelTimer(habit.id)
    setShowEarlyConfirm(false)
    playSnapSound()
    playComboChime(res.streakAfter ?? streak)
    // 掉块由卡内积木动画反馈（里程碑走完整弹窗），不再叠加「+1」浮标
    setPulse(true)
    scheduleFeedbackReset(1100)
    showDrop(res)
    onCheck?.(res, habit)
  }

  function handleStepCounter(e?: React.MouseEvent, delta = stepVal) {
    e?.stopPropagation()
    // 连击防护（D-20261213-001 二轮）：同一 act 内闭包 counterVal 是陈旧的，
    // 必须从 store 现取 —— 减量不得破零（钳到 0），达标即封项不再接受用户步进；
    // 非整除目标的最后一次合法溢出保留（钳的是下限不是增量本身）。
    const current = selectHabitCheckInSlice(useAppStore.getState().checkIns, habit, day).counterVal
    if (delta < 0) {
      if (current <= 0) return
      delta = Math.max(-current, delta)
    } else if (current >= targetVal) return
    const verdict = canCheckInHabit(habit, todayCheckIns, day, weekCount)
    if (!verdict.ok && delta > 0) return
    const res = checkIn(habit.id, undefined, undefined, delta)
    // 被规则拒绝的点击：无震动、无音效、无浮标、不触发成功提示
    if (res.reason) return
    triggerHaptic('light')
    playSnapSound()
    // 量化步进保留数值浮标（+250 ml / -250 ml）
    setFloatingPill(`${delta > 0 ? '+' : ''}${delta} ${habit.unit ?? ''}`)
    setPulse(true)
    scheduleFeedbackReset(1100)
    // 只有本次正向步进首次跨过目标才走完成反馈；中途加减不进全局「已打卡」
    if (res.metNow) {
      showDrop(res)
      playComboChime(res.streakAfter ?? streak)
      onCheck?.(res, habit)
    }
  }
  function handleStatusClick() {
    if (done) {
      // 周配额已满但今日未打卡时没有可撤销的记录，点击不弹撤销确认
      if (doneByQuotaOnly) return
      // 已完成状态点击：支持撤销打卡（有确认，防误触摧毁积木/连击）
      triggerHaptic('light')
      setShowUndoConfirm(true)
      return
    }
    if (isCounter) {
      handleStepCounter()
      return
    }
    if (running) {
      if (progressRatio >= 0.8) {
        performCheckIn(actualMinutes)
      } else if (progressRatio >= 0.2) {
        triggerHaptic('light')
        setShowEarlyConfirm(true)
      }
      return
    }
    if (isFocus) {
      // 未计时的专注卡：状态按钮（含键盘回车/空格）只开始计时，不写记录、不掉块
      if (ended) {
        performCheckIn(endedMinutes)
      } else {
        handleStartFocus()
      }
      return
    }
    performCheckIn()
  }
  function handleStartFocus(ms = targetMs, plan?: Plan) {
    const verdict = canCheckInHabit(habit, todayCheckIns, day, weekCount)
    if (!verdict.ok) return
    // 立即对齐时钟：避免首帧用挂载时的旧 now 显示错误的已计时长
    setNow(Date.now())
    startTimer(habit.id, ms, plan)
    setPulse(true)
    scheduleFeedbackReset(300)
  }

  function handleCardClick() {
    clearDrop()
    if (done) return
    if (isCounter) {
      handleStepCounter()
      return
    }
    if (isFocus) {
      if (ended) performCheckIn(endedMinutes)
      else if (!running) handleStartFocus()
      return
    }
    performCheckIn()
  }

  function stopCardClick(e: React.MouseEvent) {
    e.stopPropagation()
  }
  function handleStatusBtnClick(e: React.MouseEvent) {
    e.stopPropagation()
    handleStatusClick()
  }
  function handleTogglePin(e: React.MouseEvent) {
    e.stopPropagation()
    triggerHaptic('selection')
    togglePinHabit(habit.id)
  }
  function handleEditClick(e: React.MouseEvent) {
    e.stopPropagation()
    triggerHaptic('light')
    onEdit?.(habit)
  }
  function handleDeleteClick(e: React.MouseEvent) {
    e.stopPropagation()
    triggerHaptic('warning')
    setConfirmDelete(true)
  }
  function handleArchiveClick(e: React.MouseEvent) {
    e.stopPropagation()
    triggerHaptic('warning')
    archiveHabit(habit.id)
  }
  function handleStepDown(e: React.MouseEvent) {
    handleStepCounter(e, -stepVal)
  }
  function handleStepUp(e: React.MouseEvent) {
    handleStepCounter(e, stepVal)
  }
  function handleToggleMood(m: MicroMood) {
    triggerHaptic('selection')
    // 选预设即放弃自定义文本（两者互斥，见 recordCheckInNote）
    setMoodNoteVal(undefined)
    setMoodVal((prev) => (prev === m ? undefined : m))
  }
  function handleToggleStar() {
    triggerHaptic('selection')
    setStarVal((prev) => !prev)
  }
  function handleNoteChange(e: React.ChangeEvent<HTMLInputElement>) {
    setNoteVal(e.target.value)
  }
  function handleNoteKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (isImeComposing(e)) return
    if (e.key === 'Enter') {
      e.preventDefault()
      commitNote()
    } else if (e.key === 'Escape') {
      noteFocus.requestReturn()
      cancelNoteEdit()
    }
  }
  function handleStartEditNote() {
    setEditingNote(true)
  }
  function handleCompleteEarly(e: React.MouseEvent) {
    e.stopPropagation()
    performCheckIn(actualMinutes)
  }
  function handleToggleEarlyConfirm(e: React.MouseEvent) {
    e.stopPropagation()
    setShowEarlyConfirm((v) => !v)
  }
  function handleCancelTimer(e: React.MouseEvent) {
    e.stopPropagation()
    setShowEarlyConfirm(false)
    cancelTimer(habit.id)
  }
  function handleConfirmEarly() {
    performCheckIn(actualMinutes)
  }
  function handleCancelEarlyConfirm() {
    setShowEarlyConfirm(false)
  }
  function handleEndedComplete(e: React.MouseEvent) {
    e.stopPropagation()
    performCheckIn(endedMinutes)
  }
  function handleStartFocusClick(e: React.MouseEvent) {
    e.stopPropagation()
    handleStartFocus()
  }
  function handleConfirmDelete() {
    cancelTimer(habit.id)
    deleteHabit(habit.id)
    setConfirmDelete(false)
  }
  function handleConfirmUndo() {
    clearDrop()
    clearTimeout(feedbackTimerRef.current)
    setPulse(false)
    setFloatingPill(null)
    uncheckIn(habit.id, day)
    setShowUndoConfirm(false)
  }
  const statusColor = done
    ? 'var(--progress-green)'
    : running || ended
      ? 'var(--progress-blue)'
      : 'var(--ink-2)'
  const remainingMs = session ? Math.max(0, sessionTargetMs - elapsed) : 0

  const card = (
    <div
      id={domId}
      className={`card habit-card${habit.pinned ? ' pinned' : ''}${isMobile ? ' mobile' : ''}`}
      style={{
        position: 'relative',
        opacity: done ? 0.95 : isRestDay ? 0.88 : 1,
        borderColor: done
          ? 'color-mix(in srgb, var(--progress-green) 55%, var(--line))'
          : running || ended
            ? 'color-mix(in srgb, var(--progress-blue) 55%, var(--line))'
            : undefined,
        background: done
          ? 'color-mix(in srgb, var(--progress-green) 7%, var(--surface))'
          : running || ended
            ? 'color-mix(in srgb, var(--progress-blue) 7%, var(--surface))'
            : undefined
      }}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button')) return
        handleCardClick()
      }}
    >
      <HabitRowHeader
        t={t}
        isMobile={isMobile}
        done={done}
        running={running}
        ended={ended}
        missed={missed}
        isRestDay={isRestDay}
        isFocus={isFocus}
        pulse={pulse}
        pinned={Boolean(habit.pinned)}
        statusColor={statusColor}
        doneByQuotaOnly={doneByQuotaOnly}
        onStatusClick={handleStatusBtnClick}
        onTogglePin={handleTogglePin}
        onEditClick={handleEditClick}
        onArchiveClick={handleArchiveClick}
        onDeleteClick={handleDeleteClick}
      />

      <div
        style={{
          fontSize: 'var(--fs-title)',
          fontWeight: 600,
          lineHeight: 1.35,
          marginTop: 6,
          wordBreak: 'break-word'
        }}
      >
        {habit.pinned && (
          <span
            aria-hidden
            style={{
              display: 'inline-flex',
              verticalAlign: 'middle',
              color: 'var(--ink-2)',
              marginRight: 6
            }}
          >
            <IconPin size={14} pinned />
          </span>
        )}
        {habit.name}
      </div>
      <div
        className="habit-details"
        data-kind={habit.kind}
        data-note={habit.note ? 'true' : undefined}
      >
        {meta && (
          <div className="habit-meta" title={meta}>
            {meta}
          </div>
        )}
        {habit.note ? (
          <div
            style={{
              fontSize: 'var(--fs-small)',
              color: 'var(--ink-2)',
              opacity: 0.75,
              marginTop: 4,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {habit.note}
          </div>
        ) : null}

        {floatingPill && <div className="checkin-float-pill">{floatingPill}</div>}

        {done && drop?.placed && (
          <CardBlockDrop
            key={drop.checkInId}
            block={drop.placed}
            bonus={drop.bonus}
            onFinish={clearDrop}
          />
        )}
        {/* 常驻 polite 朗读区：卡内落块时朗读「+1 积木」（画布本身 aria-hidden） */}
        <span
          aria-live="polite"
          style={{
            position: 'absolute',
            width: 1,
            height: 1,
            padding: 0,
            margin: -1,
            overflow: 'hidden',
            clip: 'rect(0, 0, 0, 0)',
            whiteSpace: 'nowrap',
            border: 0
          }}
        >
          {drop?.placed ? t.blockDrop.plusOne : ''}
        </span>

        {moodPickerOpen && (
          <MoodPickerDialog
            mood={moodVal}
            moodNote={moodNoteVal}
            onClose={() => setMoodPickerOpen(false)}
            onPickMood={(next) => {
              setMoodNoteVal(undefined)
              setMoodVal(next ?? undefined)
            }}
            onPickNote={(note) => {
              if (!note.trim()) {
                setMoodNoteVal(undefined)
                return
              }
              setMoodVal(undefined)
              setMoodNoteVal(note.trim())
            }}
          />
        )}

        {isCounter && (
          <HabitCounterSection
            counterVal={counterVal}
            targetVal={targetVal}
            counterRatio={counterRatio}
            done={done}
            stepVal={stepVal}
            unit={habit.unit}
            isMobile={isMobile}
            onStepDown={handleStepDown}
            onStepUp={handleStepUp}
            onStopCardClick={stopCardClick}
          />
        )}

        {done && todayCheckIn && (
          <div ref={reflectionRef}>
            <HabitReflectionSection
              t={t}
              todayCheckIn={todayCheckIn}
              editingNote={editingNote}
              noteVal={noteVal}
              moodVal={moodVal}
              moodNoteVal={moodNoteVal}
              starVal={starVal}
              summaryRef={noteFocus.triggerRef}
              onStartEdit={handleStartEditNote}
              onToggleMood={handleToggleMood}
              onToggleStar={handleToggleStar}
              onOpenMoodPicker={() => setMoodPickerOpen(true)}
              onNoteChange={handleNoteChange}
              onNoteKeyDown={handleNoteKeyDown}
              onCommit={commitNote}
              onStopCardClick={stopCardClick}
            />
          </div>
        )}

        <HabitFocusSection
          habitId={habit.id}
          day={day}
          session={session}
          breakMs={session ? restRemaining(session, now) : 0}
          onPlan={handleStartFocus}
          t={t}
          isMobile={isMobile}
          done={done}
          running={running}
          ended={ended}
          showFocusStart={!session && !running && !ended && isFocus && !done}
          showEarlyConfirm={showEarlyConfirm}
          remainingMs={remainingMs}
          elapsedMinutes={Math.floor(elapsed / 60_000)}
          actualMinutes={actualMinutes}
          progressRatio={progressRatio}
          targetMinutes={habit.targetMinutes ?? 25}
          onCompleteEarly={handleCompleteEarly}
          onToggleEarlyConfirm={handleToggleEarlyConfirm}
          onCancelTimer={handleCancelTimer}
          onConfirmEarly={handleConfirmEarly}
          onCancelEarlyConfirm={handleCancelEarlyConfirm}
          onEndedComplete={handleEndedComplete}
          onStartFocus={handleStartFocusClick}
          onStopCardClick={stopCardClick}
        />
      </div>
    </div>
  )

  // 完成态的 opacity 会把移动确认面板压在底栏下，面板与卡片保持同级。
  return (
    <>
      {card}
      <HabitRowDialogs
        t={t}
        habitName={habit.name}
        confirmDelete={confirmDelete}
        showUndoConfirm={showUndoConfirm}
        onCancelDelete={() => setConfirmDelete(false)}
        onConfirmDelete={handleConfirmDelete}
        onCancelUndo={() => setShowUndoConfirm(false)}
        onConfirmUndo={handleConfirmUndo}
      />
    </>
  )
})
