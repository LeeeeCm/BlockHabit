import type { TranslationSchema } from '../../i18n'
import { IconDone, IconInProgress, IconMissed, IconTodo } from '../Icons'
import { HabitCardMenu } from './HabitCardMenu'

interface Props {
  children: React.ReactNode
  t: TranslationSchema
  isMobile: boolean
  done: boolean
  /** 周配额已满、今日未打卡：显示完成但不可撤销 */
  doneByQuotaOnly: boolean
  running: boolean
  ended: boolean
  missed: boolean
  isRestDay: boolean
  isFocus: boolean
  pulse: boolean
  pinned: boolean
  statusColor: string
  onStatusClick: (e: React.MouseEvent) => void
  onTogglePin: (e: React.MouseEvent) => void
  onEditClick: (e: React.MouseEvent) => void
  onArchiveClick: (e: React.MouseEvent) => void
  onDeleteClick: (e: React.MouseEvent) => void
}

/** 卡片顶部：状态按钮（打卡/撤销/进行中/未达标）+ 置顶/编辑/删除动作组。 */
export function HabitRowHeader({
  children,
  t,
  isMobile,
  done,
  doneByQuotaOnly,
  running,
  ended,
  missed,
  isRestDay,
  isFocus,
  pulse,
  pinned,
  statusColor,
  onStatusClick,
  onTogglePin,
  onEditClick,
  onArchiveClick,
  onDeleteClick
}: Props) {
  return (
    <div className="habit-heading">
      <button
        className={pulse ? 'status-btn pulsing' : 'status-btn'}
        onClick={onStatusClick}
        aria-disabled={doneByQuotaOnly || undefined}
        title={
          done
            ? doneByQuotaOnly
              ? t.today.weekQuotaMet
              : t.today.undoTooltip
            : isRestDay
              ? t.today.restDay
              : missed
                ? t.today.weekMissed
                : running
                  ? t.growth.counting
                  : ended
                    ? t.today.checkInTooltip
                    : isFocus
                      ? t.today.focus
                      : t.today.checkInTooltip
        }
        style={{
          width: isMobile ? 44 : 40,
          height: isMobile ? 44 : 40,
          minWidth: isMobile ? 44 : undefined,
          minHeight: isMobile ? 44 : undefined,
          color: statusColor,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        {done ? (
          <IconDone size={36} />
        ) : running || ended ? (
          <IconInProgress size={36} />
        ) : missed ? (
          <IconMissed size={36} />
        ) : (
          <IconTodo size={36} />
        )}
      </button>
      <div className="habit-heading-copy">{children}</div>
      <HabitCardMenu
        pinned={pinned}
        isMobile={isMobile}
        onTogglePin={onTogglePin}
        onEditClick={onEditClick}
        onArchiveClick={onArchiveClick}
        onDeleteClick={onDeleteClick}
      />
    </div>
  )
}
