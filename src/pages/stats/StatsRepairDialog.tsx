import type { TranslationSchema } from '../../i18n/types'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import type { RepairTarget } from './types'

interface Props {
  t: TranslationSchema
  target: RepairTarget
  repairBricks: number
  onCancel: () => void
  onConfirm: () => void
}

/** 补签二次确认，统计页在确认后关闭弹窗并显示操作结果。 */
export function StatsRepairDialog({ t, target, repairBricks, onCancel, onConfirm }: Props) {
  return (
    <ConfirmDialog
      title={t.stats.repairDialogTitle}
      message={t.stats.repairDialogMsg(target.habitName, target.date, repairBricks)}
      confirmLabel={t.common.confirm}
      cancelLabel={t.common.cancel}
      danger={false}
      onCancel={onCancel}
      onConfirm={onConfirm}
    />
  )
}
