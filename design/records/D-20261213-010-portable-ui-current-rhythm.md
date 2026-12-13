---
id: D-20261213-010
date: 2026-12-13
title: 同步最新 UI 节奏到可移植组件库
status: approved
owner: devin
surface: [global, settings, stats, gallery, habit-dialog]
axioms: [A2, A4, A5]
files: [packages/ui, src/components/Icons.tsx, src/components/SelectMenu.tsx, src/components/settings/Group.tsx, src/components/useDialogA11y.ts, package.json, .github/workflows/ci.yml]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

[D-114](D-20261125-114-portable-ui-kit.md) 与 [D-115](D-20261125-115-ui-host-compatibility.md) 从 0.2.4 基线提取组件库后，main 又落地了若干用户可见修正：下拉触发器与列表拼成同一块并以高度补间展开（[D-120](D-20261126-120-updater-config-and-picker-gestures.md)、[D-134](D-20261128-134-medium-ui-fixes.md)）、分组内容用 Collapse 过渡（[D-126](D-20261127-126-collapse-transition.md)）、按压统一 0.97 且减少动态下不缩放、toast 避让新底栏（[D-006](D-20261213-006-motion-rhythm.md)）、弹窗焦点归还与嵌套层级收口（[D-008](D-20261213-008-streak-copy-and-focus-accuracy.md)）。组件库若停在旧基线，会把这些已修正行为回退给应用和下游宿主。

## 设计决定

- 应用仍是令牌与共享 CSS 的唯一来源；组件库继续用投影白名单生成作用域样式，不另养令牌、不新增色相、圆角、时长或缓动。投影范围只补入通用 `.collapse` 与 `.select-menu-*` 规则及必要的 reduced-motion 覆盖，业务卡片、习惯、画布规则不进包。
- `Collapse` 成为通用组件：0fr→1fr 高度与透明度过渡，收起结束后卸载，关闭期间 `aria-hidden` 与 `inert`；减少动态时立即挂载/卸载。`Group` 复用它，保持设置分组的惰性语义。
- `SelectMenu` 合并两条已验证行为：触发器/列表无缝拼接与向下生长动画，以及组件库已有的 `disabled`、Tab 离开不误选、滚动高亮、`listLayout="inline"`。不新增视觉档位。
- `useDialogA11y` 合并组件库的 StrictMode/自动聚焦归还链与 main 的 `layer` 叠层能力；`Dialog` 暴露同一层级入口。Esc、Tab 圈闭和还焦行为不变。
- 图标库只扩充通用动作图标；习惯、建筑、桌宠、心境等业务/产品隐喻仍留在应用，不把业务语义带进可移植包。

## 取舍与被否方案

- 不把 main 的整份 `ui-misc.css` / `ui-drop.css` 打包：其中大量规则属于习惯卡、时间滚轮、打卡浮层等业务表面，会扩大宿主样式边界。
- 不用 `max-height` 模拟展开：高度不可知且会留白；沿用 main 已验收的 grid rows 方案。
- 不为组件库发明第二套动效或阴影参数；所有时长、缓动、圆角和阴影继续抄现有令牌/规则。
- 不迁移画布、习惯卡、心境图标或业务文案；它们不是通用控件。

## 影响面

`packages/ui` 的组件、样式投影、测试、示例、文档与 Skill；应用内 `SelectMenu`、`Group`、`useDialogA11y`、通用图标的兼容入口；根 package 脚本与 CI 的 UI 库校验。

## 验收标准

- 组件库生成的 scoped CSS 含最新按压 0.97、toast 位置、collapse 与 select-menu 过渡，且仍不泄漏到 `data-bh-ui` 之外或覆盖宿主按钮。
- `Group` 关闭时不挂载内容，展开/收起按令牌过渡；减少动态时立即呈现最终状态。
- `SelectMenu` 展开时触发器与列表接缝只有一条 1px 线，支持键盘、禁用、Tab 离开、长列表滚动高亮与 inline 布局。
- 嵌套弹窗可设置 `layer`，Esc 只关顶层，关闭后焦点还到各自打开者；面板聚焦时 Shift+Tab 回绕末项。
- `npx tsc --noEmit`、相关 Vitest、`npm run ui:build`、`npm run design:check` 通过；记录保持 `proposed` 等待人工审核。

## 变更履历

- 2026-12-13 created（devin）：按 main 最新 UI 节奏重估并同步组件库。
