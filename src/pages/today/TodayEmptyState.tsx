import { HabitTemplates } from '../../components/HabitTemplates'
import { getBlueprintName, useI18n } from '../../i18n'
import { IconPlus, IconToday } from '../../components/Icons'
import { triggerHaptic } from '../../platform'
import type { HabitTemplate } from '../../logic/habitTemplates'

interface Props {
  blueprintId: string
  onTemplatePick: (template: HabitTemplate) => void
  onNewHabit: () => void
  onGoBuild?: () => void
}

/**
 * 空态（D-20261213-002）：图标 → 标题 → 一句说明 → 主按钮「新建习惯」→ 模板 → 次按钮。
 * 三步说明列表移除 —— 主动作必须在最小窗口首屏内可见。
 */
export function TodayEmptyState({ blueprintId, onTemplatePick, onNewHabit, onGoBuild }: Props) {
  const { lang, t } = useI18n()
  return (
    <div
      className="card"
      style={{
        padding: '22px 24px',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        borderRadius: 'var(--r-lg)',
        background: 'color-mix(in srgb, var(--surface) 96%, var(--ink))',
        border: '1px dashed var(--line)'
      }}
    >
      <div
        style={{
          width: 46,
          height: 46,
          borderRadius: 15,
          background: 'color-mix(in srgb, var(--ink) 4%, transparent)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--ink)',
          marginBottom: 2
        }}
      >
        <IconToday size={24} />
      </div>
      <div style={{ fontSize: 'var(--fs-title)', fontWeight: 700, color: 'var(--ink)' }}>
        {t.today.startJourney}
      </div>
      <div
        style={{
          fontSize: 'var(--fs-body)',
          color: 'var(--ink-2)',
          maxWidth: 380,
          lineHeight: 1.6
        }}
      >
        {t.today.emptyHintShort(getBlueprintName(blueprintId, lang))}
      </div>
      <button
        className="btn primary"
        style={{
          padding: '8px 20px',
          borderRadius: 'var(--r-sm)',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          fontSize: 'var(--fs-body)',
          marginTop: 4
        }}
        onClick={() => {
          triggerHaptic('light')
          onNewHabit()
        }}
      >
        <IconPlus size={16} />
        <span>{t.today.newHabit}</span>
      </button>
      <HabitTemplates onPick={onTemplatePick} />
      {onGoBuild && (
        <button
          className="btn ghost"
          style={{ padding: '8px 18px', borderRadius: 'var(--r-sm)', fontSize: 'var(--fs-body)' }}
          onClick={() => {
            triggerHaptic('selection')
            onGoBuild?.()
          }}
        >
          {t.today.onboardingSeeBuild}
        </button>
      )}
    </div>
  )
}
