---
id: D-20261213-003
date: 2026-12-13
title: 弹窗底栏恢复桌面留白；设置页移除重复的资产统计与页尾口号，快捷键说明并入通用组
status: approved
owner: devin
surface: [settings, habit-dialog]
axioms: [A2, A4]
files: [src/components/HabitDialog.tsx, src/components/SettingsDialog.tsx, src/components/settings/SettingsFooter.tsx, src/components/settings/PreferencesGroup.tsx, src/components/settings/PetSettingsGroup.tsx, src/i18n/types.ts, src/i18n/locales/zh/settings.ts, src/i18n/locales/en/settings.ts]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

- G-003 实测：「新建习惯」「设置」的底栏在桌面端被内联样式 `padding: 0; border-top: none` 覆盖（这组样式本是给移动端 `BottomSheet` 外层已带 `12px 20px` 内距时用的），保存/完成按钮右缘与下缘距弹窗外缘约 1 px。
- 设置页尾部「自律资产统计」重复统计页已有的修复积木徽章与习惯/建筑数量；品牌标语不承载操作；快捷键说明以独立卡片常驻，拉长页面。
- 桌宠分组里「右键桌宠可随时回到这个分组」与上一行「右键可打开这里」重复。

## 设计决定

1. **底栏**：桌面端 `.dialog-footer` 使用 ui-overlay.css 的默认样式（`padding: 14px 24px`、1px 顶边线、浅底），按钮右缘与正文控件右缘对齐；移动端仍由 `BottomSheet` 提供外层内距，内层 `.dialog-footer` 保持 `padding: 0; border-top: none; background: transparent`。
2. **设置尾部**：移除「自律资产统计」卡与品牌标语。快捷键说明改为通用组末尾的一行 `.settings-hint`（`IconKeyboard` 14px + `shortcutsDetail` 文案），不再单独成卡。`SettingsFooter.tsx` 随之删除。
3. **重复说明**：删除桌宠分组 `petRightClickHint` 一行（`petHint` 已说明右键入口）。
4. 不再使用的 `assetSummaryTitle`、`assetSummaryDetail`、`slogan`、`shortcutsTitle`、`petRightClickHint` 从 schema 与 zh/en 移除（若仍被其他表面引用则保留）。

## 取舍与被否方案

- 否：把资产统计搬进「关于」。统计页已经是这些数字的归口，设置只放可改的选项。
- 否：快捷键说明做成可折叠分组。只有一行，折叠反而多一次点击。

## 影响面

- 设置弹窗、习惯弹窗（新建/编辑）桌面与移动端；SURFACES §6「积木上限：设置尾部修复积木库存」条目由本记录取代（原文保留并标注）。
- 测试：`SettingsLayout.test.tsx`、`SettingsPanels.test.tsx`、`HabitDialog.test.tsx` 按新结构更新断言（不得删除仍有效的行为断言）。

## 验收标准

- 900×600 下新建习惯与设置底栏按钮距弹窗右缘、下缘各 ≥14 px，与正文控件右缘对齐；移动端底栏不变。
- Tab / Esc / 取消、未保存提醒、导入确认行为不变。
- 五项门禁通过。

## 变更履历

- 2026-12-13 created (devin)

## 维护者决定

2026-12-14，维护者 LeeCM 在 Orca 任务 6（e48 提问、e50 原答）明确决定「保留全部八项设计」。由组长转达，按原决定登记 D-20261213-001 至 008 为 approved。实机体验另行验收。
