---
id: D-20261221-001
date: 2026-12-21
title: 导航与分段选中标记随动，补齐局部切换、抽屉和控件按压反馈
status: approved
owner: Codex
surface: [global, today, build, showcase, stats, settings, habit-dialog, gallery]
axioms: [A2, A4, A5, A6]
files: [src/App.tsx, src/components/ui.css, src/components/ui-motion.css, src/components/SelectionGroup.tsx, src/components/BottomTabBar.tsx, src/components/BottomSheet.tsx, src/components/HabitDialog.tsx, src/components/WebdavPanel.tsx, src/components/settings/PreferencesGroup.tsx, src/components/settings/LabGroup.tsx, src/components/settings/PetSettingsGroup.tsx, src/components/settings/SystemGroup.tsx, src/components/settings/SoundGroup.tsx, src/pet/PetMenuWindow.tsx, src/pages/Stats.tsx, src/pages/Build.tsx, src/pages/today/TodayArchiveSection.tsx, src/components/habitrow/HabitFocusSection.tsx, src/components/showcase/ShowcaseDrawer.tsx]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

导航与设置分段的旧选项和新选项分别变色，缺少位置联系。归档和部分条件字段直接出现，菜单项、窗口按钮等松手时缺少过渡。用户希望所有切换和交互更平滑。

## 设计决定

- 依照 README A2、A5 与 TOKENS §9，保留底栏和分段的现有填色、圆角与占位。标记用 --dur-md 和 --ease-standard 跟随选中项，移动端沿用已有短线。首次显示直接定位，连切由当前位置转向，布局变化重新对齐。
- 按 D-20261213-006，按钮按下 0.97、--dur-2xs 和 --ease-out，松开用 --dur-sm 和 --ease-bounce。悬停与主题色跟随用 --dur-xs 或 --dur-sm。禁用项、整张习惯卡及拖拽表面不增加按压形变。
- 参照 SURFACES 的折叠分组，归档与条件表单用已有 Collapse。局部内容、菜单、底部面板用 --dur-sm 或 --dur-md 配合 --ease-out，位移沿用下拉的 4px 与弹窗的 10px。展台抽屉随已有 --dur-lg 展开和收拢。沿用现有落块、拍立得、计时与弹窗焦点逻辑。
- 系统减动下直接落在目标状态。动作立即生效，动效不得阻塞存档、键盘操作和重复点击。

## 取舍与被否方案

保持 D-20261213-006 对整页转场、整卡缩放的否决。切页只反馈导航和局部上下文。不复制弹窗表单做退场，不让已关闭弹窗停留并截获输入。不对画布拖动、倒计时或输入逐字更新做补间。

## 影响面

主窗、移动布局、托盘与桌宠菜单。无新增令牌、依赖、存档字段或文案。

## 验收标准

五项门禁。中英文切换、调整窗口宽度、连续点击或数字键切页后标记对齐；习惯类型与频率互切后可立即输入，收起区域不接收焦点；展台抽屉、统计分段及菜单开关不卡顿。检查系统减动、禁用态和 Esc 还焦。

## 变更履历

- 2026-12-21 created (Codex)
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
