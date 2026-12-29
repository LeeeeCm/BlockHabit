import React, { useEffect, useId } from 'react'
import { triggerHaptic } from '../platform'
import { useDialogA11y } from './useDialogA11y'
import { lockBodyScroll, unlockBodyScroll } from '../platform/dom'
import { useI18n } from '../i18n'
import { IconClose } from './Icons'

export interface BottomSheetProps {
  open: boolean
  onClose: () => void
  title?: React.ReactNode
  children: React.ReactNode
  footer?: React.ReactNode
  maxHeight?: string | number
  className?: string
  contentStyle?: React.CSSProperties
  /** 嵌套场景：子弹窗（如导入确认框）打开时传 false 抑制本抽屉的 Esc/焦点管理 */
  escEnabled?: boolean
  /** 打开时优先聚焦的元素（如输入框）；缺省聚焦面板容器（D-20261213-008） */
  initialFocusRef?: React.RefObject<HTMLElement | null>
}

export function BottomSheet({
  open,
  onClose,
  title,
  children,
  footer,
  maxHeight = '85vh',
  className,
  contentStyle,
  escEnabled = true,
  initialFocusRef
}: BottomSheetProps) {
  const { t } = useI18n()
  const isSheetOpen = open
  const [dragY, setDragY] = React.useState(0)
  const [isDragging, setIsDragging] = React.useState(false)
  const dragStartYRef = React.useRef(0)
  const currentDragYRef = React.useRef(0)

  const handleTouchStart = (e: React.TouchEvent) => {
    dragStartYRef.current = e.touches[0].clientY
    setIsDragging(true)
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    const dy = Math.max(0, e.touches[0].clientY - dragStartYRef.current)
    currentDragYRef.current = dy
    setDragY(dy)
  }

  const handleTouchEnd = () => {
    setIsDragging(false)
    if (currentDragYRef.current > 75) {
      triggerHaptic('light')
      onClose()
    }
    setDragY(0)
    currentDragYRef.current = 0
  }

  useEffect(() => {
    if (!isSheetOpen) return

    triggerHaptic('light')
    lockBodyScroll()

    return () => {
      unlockBodyScroll()
    }
  }, [isSheetOpen])

  // 统一走 useDialogA11y：Esc 关闭 + 焦点圈闭 + 打开聚焦/关闭归还（D-20261213-008）
  const { ref: dialogRef } = useDialogA11y({
    open: isSheetOpen,
    onClose,
    enabled: escEnabled,
    initialFocusRef
  })
  const titleId = useId()

  if (!isSheetOpen) return null

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title != null ? titleId : undefined}
      tabIndex={-1}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1000,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end'
      }}
    >
      {/* 半透明遮罩与毛玻璃背景 */}
      <div
        className="sheet-backdrop"
        data-testid="bottom-sheet-backdrop"
        onClick={onClose}
        style={{
          position: 'absolute',
          inset: 0,
          background: 'var(--overlay)',
          backdropFilter: 'blur(4px)',
          WebkitBackdropFilter: 'blur(4px)'
        }}
      />

      {/* 底部抽屉面板 */}
      <div
        className={className ? `sheet-panel ${className}` : 'sheet-panel'}
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative',
          zIndex: 1,
          background: 'var(--surface)',
          color: 'var(--ink)',
          borderTopLeftRadius: 'var(--r-lg, 20px)',
          borderTopRightRadius: 'var(--r-lg, 20px)',
          borderTop: '1px solid var(--line)',
          maxHeight,
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 -4px 24px color-mix(in srgb, var(--overlay) 45%, transparent)',
          paddingBottom: 'max(16px, env(safe-area-inset-bottom, 0px))',
          transform: `translateY(${dragY}px)`,
          transition: isDragging ? 'none' : 'transform var(--dur-md) var(--ease-out)',
          willChange: 'transform',
          overflow: 'hidden'
        }}
      >
        {/* 顶部手势拖拽把手 */}
        <div
          data-testid="bottom-sheet-handle"
          role="button"
          tabIndex={0}
          aria-label={t.common.dismiss}
          onClick={onClose}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onClose()
            }
          }}
          style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '10px 0 6px',
            cursor: 'pointer',
            touchAction: 'none',
            width: '100%'
          }}
        >
          <div
            style={{
              width: 36,
              height: 4.5,
              borderRadius: 3,
              background: 'color-mix(in srgb, var(--ink) 25%, transparent)'
            }}
          />
        </div>

        {/* 标题栏（支持向下滑动手势） */}
        {title != null && (
          <div
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchEnd}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '6px 20px 10px',
              borderBottom: '1px solid var(--line)',
              flexShrink: 0,
              touchAction: 'none'
            }}
          >
            <h3
              id={titleId}
              style={{
                flex: 1,
                minWidth: 0,
                fontSize: 'var(--fs-title)',
                fontWeight: 700,
                color: 'var(--ink)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap'
              }}
            >
              {title}
            </h3>
            <button
              data-testid="bottom-sheet-close"
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              style={{
                background: 'color-mix(in srgb, var(--ink) 6%, transparent)',
                border: 'none',
                color: 'var(--ink-2)',
                fontSize: 'var(--fs-subhead)',
                width: 30,
                height: 30,
                borderRadius: '50%',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 0,
                flexShrink: 0
              }}
            >
              <IconClose size={16} />
            </button>
          </div>
        )}

        {/* 内容区 */}
        <div
          style={{
            padding: '16px 20px',
            overflowY: 'auto',
            WebkitOverflowScrolling: 'touch',
            flex: 1,
            minHeight: 0,
            ...contentStyle
          }}
        >
          {children}
        </div>

        {/* 底部操作区 */}
        {footer && (
          <div
            style={{
              padding: '12px 20px',
              borderTop: '1px solid var(--line)',
              background: 'var(--surface)',
              flexShrink: 0
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}
