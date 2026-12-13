import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useI18n } from '../../i18n'
import { IconArchive, IconEdit, IconMore, IconPin, IconTrash } from '../Icons'

interface Props {
  pinned: boolean
  isMobile: boolean
  onTogglePin: (e: React.MouseEvent) => void
  onEditClick: (e: React.MouseEvent) => void
  onArchiveClick: (e: React.MouseEvent) => void
  onDeleteClick: (e: React.MouseEvent) => void
}

/**
 * 习惯卡「更多」菜单（D-20261213-002）：置顶/编辑/归档/删除收进一个按钮。
 * 键盘：Enter/空格打开并聚焦首项，↑↓ 循环、Home/End 移动，Enter/空格执行，
 * Esc 关闭并焦点还回按钮，Tab 关闭；点外部关闭。所有点击 stopPropagation ——
 * 卡片正文点击 = 打卡，绝不能被菜单点击穿透触发。
 */
export function HabitCardMenu({
  pinned,
  isMobile,
  onTogglePin,
  onEditClick,
  onArchiveClick,
  onDeleteClick
}: Props) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  /** 下方放不下且上方更宽时向上展开（D-20261213-002 补充） */
  const [upward, setUpward] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!open) return
    const btn = buttonRef.current
    const menu = menuRef.current
    if (!btn || !menu) return
    const container = btn.closest('.today-page-container')
    const containerRect = container?.getBoundingClientRect()
    const btnRect = btn.getBoundingClientRect()
    const menuHeight = menu.offsetHeight
    const bottomEdge = containerRect ? containerRect.bottom : window.innerHeight
    const topEdge = containerRect ? containerRect.top : 0
    const spaceBelow = bottomEdge - btnRect.bottom
    const spaceAbove = btnRect.top - topEdge
    setUpward(spaceBelow < menuHeight + 8 && spaceAbove > spaceBelow)
  }, [open])

  useEffect(() => {
    if (!open) return
    const first = menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')
    // preventScroll：菜单就位容器内，聚焦不应拖动页面滚动位置
    first?.focus({ preventScroll: true })
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && event.target instanceof Node && rootRef.current.contains(event.target))
        return
      setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown, true)
    return () => document.removeEventListener('pointerdown', onPointerDown, true)
  }, [open])

  function closeAndRefocus() {
    setOpen(false)
    buttonRef.current?.focus({ preventScroll: true })
  }

  function handleMenuKeyDown(e: React.KeyboardEvent) {
    const items = [...(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]
    const index = items.indexOf(document.activeElement as HTMLElement)
    if (e.key === 'Escape') {
      e.stopPropagation()
      closeAndRefocus()
    } else if (e.key === 'Tab') {
      setOpen(false)
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      items[(index + 1) % items.length]?.focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      items[(index - 1 + items.length) % items.length]?.focus()
    } else if (e.key === 'Home') {
      e.preventDefault()
      items[0]?.focus()
    } else if (e.key === 'End') {
      e.preventDefault()
      items[items.length - 1]?.focus()
    }
  }

  function activate(handler: (e: React.MouseEvent) => void) {
    return (e: React.MouseEvent) => {
      e.stopPropagation()
      setOpen(false)
      // 焦点先还回触发按钮，再执行动作 —— 动作打开的对话框从正确的位置接管焦点
      buttonRef.current?.focus({ preventScroll: true })
      handler(e)
    }
  }

  const items = [
    {
      key: 'pin',
      label: pinned ? t.today.unpinHabit : t.today.pinHabit,
      icon: <IconPin size={15} pinned={pinned} />,
      handler: onTogglePin,
      danger: false
    },
    {
      key: 'edit',
      label: t.common.edit,
      icon: <IconEdit size={15} />,
      handler: onEditClick,
      danger: false
    },
    {
      key: 'archive',
      label: t.today.archiveHabit,
      icon: <IconArchive size={15} />,
      handler: onArchiveClick,
      danger: false
    },
    {
      key: 'delete',
      label: t.common.delete,
      icon: <IconTrash size={15} />,
      handler: onDeleteClick,
      danger: true
    }
  ]

  return (
    <div
      ref={rootRef}
      style={{ position: 'relative', flexShrink: 0 }}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        ref={buttonRef}
        type="button"
        className="card-more"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t.today.moreActions}
        title={t.today.moreActions}
        onClick={(e) => {
          e.stopPropagation()
          setOpen((v) => !v)
        }}
      >
        <IconMore size={isMobile ? 20 : 17} />
      </button>
      {open && (
        <div
          ref={menuRef}
          className={upward ? 'habit-card-menu upward' : 'habit-card-menu'}
          role="menu"
          aria-label={t.today.moreActions}
          onKeyDown={handleMenuKeyDown}
        >
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              role="menuitem"
              className={`habit-card-menu-item${item.danger ? ' danger' : ''}`}
              onClick={activate(item.handler)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
