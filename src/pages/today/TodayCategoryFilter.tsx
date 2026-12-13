import { useI18n } from '../../i18n'
import { triggerHaptic } from '../../platform'

interface Props {
  /** 今日有应做/计时习惯的分类及数量（buildTodayScope 口径） */
  categories: { name: string; count: number }[]
  /** 「全部」胶囊的计数：今日应做 ∪ 正在计时的习惯数 */
  allCount: number
  selectedCat: string | null
  onSelectAll: () => void
  onToggleCategory: (category: string) => void
}

/** 分类筛选胶囊条：点击分类切换筛选，再点一次回到全部。 */
export function TodayCategoryFilter({
  categories,
  allCount,
  selectedCat,
  onSelectAll,
  onToggleCategory
}: Props) {
  const { t } = useI18n()
  return (
    <div
      style={{
        display: 'flex',
        gap: 6,
        overflowX: 'auto',
        paddingBottom: 4,
        margin: '0 0 12px'
      }}
    >
      <button
        className={`pill-action${selectedCat === null ? ' success' : ''}`}
        style={{ fontSize: 'var(--fs-small)', padding: '3px 11px' }}
        onClick={() => {
          triggerHaptic('selection')
          onSelectAll()
        }}
      >
        {t.today.filterAll} · {allCount}
      </button>
      {categories.map((cat) => (
        <button
          key={cat.name}
          className={`pill-action${selectedCat === cat.name ? ' success' : ''}`}
          style={{ fontSize: 'var(--fs-small)', padding: '3px 11px' }}
          onClick={() => {
            triggerHaptic('selection')
            onToggleCategory(cat.name)
          }}
        >
          #{cat.name} · {cat.count}
        </button>
      ))}
    </div>
  )
}
