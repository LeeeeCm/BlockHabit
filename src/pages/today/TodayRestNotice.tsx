import { useI18n } from '../../i18n'

/** 全部休息说明（D-20261213-001）：有在册习惯但今日都不应做/无计时时的列表位短说明。 */
export function TodayRestNotice({ restingCount }: { restingCount: number }) {
  const { t } = useI18n()
  return (
    <div style={{ textAlign: 'center', padding: '32px 16px' }}>
      <div style={{ fontSize: 'var(--fs-body)', color: 'var(--ink)' }}>{t.today.restAllTitle}</div>
      <div style={{ fontSize: 'var(--fs-small)', color: 'var(--ink-2)', marginTop: 4 }}>
        {t.today.restAllBody(restingCount)}
      </div>
    </div>
  )
}
