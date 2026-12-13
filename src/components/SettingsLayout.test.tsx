import { renderReact as render } from '../testSupport/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PetSettingsGroup } from './settings/PetSettingsGroup'
import { PreferencesGroup } from './settings/PreferencesGroup'
import { HabitImportPanel } from './HabitImportPanel'
import { ArchiveDataPanel, DiagnosticsExportPanel } from './ArchiveDataPanel'
import { useAppStore } from '../store/appStore'
import { zh } from '../i18n/locales/zh'
import { REPAIR_MAX } from '../logic/repairBricks'
import { PET_COLORS } from '../pet/types'

/**
 * D-20261126-114 设置页布局回归：
 * - 修复积木上限与统计页同源（REPAIR_MAX = 4），不再写死 2；
 * - 单个/多个动作按钮都占满行宽（.settings-actions 等分），说明文字在按钮下方独立成行；
 * - 桌宠色板铺满行宽且材质色数量够排满网格。
 */

beforeEach(() => {
  useAppStore.setState({
    settings: { ...useAppStore.getState().settings, language: 'zh' }
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('设置页动作按钮填满行宽（D-20261126-114）', () => {
  it('导出备份 / 导入备份 两列同宽，共用 .settings-actions', () => {
    const { container, unmount } = render(<ArchiveDataPanel onImportFile={vi.fn()} />)
    const rows = container.querySelectorAll('.settings-actions')
    expect(rows.length).toBeGreaterThan(0)
    const firstRow = rows[0] as HTMLElement
    const buttons = Array.from(firstRow.querySelectorAll(':scope > .btn'))
    expect(buttons.length).toBe(2)
    unmount()
  })

  it('单个按钮（选择文件 / 导出诊断包）同样挂 .settings-actions，占满行宽', () => {
    const importPanel = render(<HabitImportPanel onToast={vi.fn()} />)
    const chooseRow = importPanel.container.querySelector('.settings-actions') as HTMLElement
    expect(chooseRow).toBeDefined()
    expect(chooseRow.querySelectorAll(':scope > .btn').length).toBe(1)
    importPanel.unmount()

    const diag = render(<DiagnosticsExportPanel onToast={vi.fn()} />)
    const diagRow = diag.container.querySelector('.settings-actions') as HTMLElement
    expect(diagRow).toBeDefined()
    expect(diagRow.querySelectorAll(':scope > .btn').length).toBe(1)
    diag.unmount()
  })

  it('诊断包说明文字在按钮下方独立成行，不与按钮同排', () => {
    const { container, unmount } = render(<DiagnosticsExportPanel onToast={vi.fn()} />)
    const row = container.querySelector('.settings-actions') as HTMLElement
    const hint = container.querySelector('.settings-hint') as HTMLElement
    expect(hint).toBeDefined()
    expect(hint.textContent).toContain(zh.settings.diagnosticsHint)
    expect(row.contains(hint)).toBe(false)
    unmount()
  })
})

describe('设置尾部精简（D-20261213-003）', () => {
  it('通用组末尾有一行快捷键说明（.settings-hint + 图标 + shortcutsDetail）', () => {
    const { container, unmount } = render(
      <PreferencesGroup
        settings={{ ...useAppStore.getState().settings, language: 'zh' }}
        lang="zh"
        theme="light"
        t={zh}
        onSetLanguage={vi.fn()}
        onSetTheme={vi.fn()}
        onUpdateSettings={vi.fn()}
      />
    )
    const hints = [...container.querySelectorAll('.settings-hint')]
    const shortcutHint = hints.find((h) => h.textContent?.includes(zh.settings.shortcutsDetail))
    expect(shortcutHint, '快捷键说明应在通用组内').toBeTruthy()
    expect(shortcutHint!.querySelector('svg')).toBeTruthy()
    unmount()
  })

  it('桌宠分组不再重复「右键回到这个分组」说明', () => {
    const { container, unmount } = render(
      <PetSettingsGroup
        settings={{ ...useAppStore.getState().settings, language: 'zh' }}
        t={zh}
        onUpdateSettings={vi.fn()}
      />
    )
    expect(container.textContent).not.toContain('右键桌宠可随时回到这个分组。')
    unmount()
  })

  it('REPAIR_MAX 上限常量保持与统计页同源（= 4）', () => {
    expect(REPAIR_MAX).toBe(4)
  })
})

describe('桌宠色板铺满行宽（D-20261126-114）', () => {
  it('色板使用等分网格，且材质色 + 跟随主题排满整数行', () => {
    const { container, unmount } = render(
      <PetSettingsGroup
        settings={{ ...useAppStore.getState().settings, language: 'zh' }}
        t={zh}
        onUpdateSettings={vi.fn()}
      />
    )
    const grid = container.querySelector('.settings-swatch-grid') as HTMLElement
    expect(grid).toBeDefined()
    const swatches = grid.querySelectorAll('.settings-swatch')
    expect(swatches.length).toBe(PET_COLORS.length)
    // 跟随主题 + 11 个材质色 = 12 格，6 列整两行
    expect(grid.children.length).toBe(PET_COLORS.length + 1)
    expect(grid.children.length % 6).toBe(0)
    unmount()
  })
})
