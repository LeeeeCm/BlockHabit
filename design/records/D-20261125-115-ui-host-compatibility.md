---
id: D-20261125-115
date: 2026-11-25
title: 修正组件库的键盘顺序、禁用反馈与宿主样式边界
status: approved
owner: Claude Code
surface: [global, stats, gallery, settings]
axioms: [A2, A4, A5]
files: [packages/ui/src/SelectMenu.tsx, packages/ui/src/scope.css, packages/ui/projectUiStyles.mjs, packages/ui/src/publicUi.test.tsx, packages/ui/test/build.test.mjs, packages/ui/skills/blockhabit-ui/references/integration.md]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

下游 React 19 项目反馈：Chromium 会把溢出的下拉列表当成额外 Tab 停靠点；提交中也无法禁用选择菜单。组件库作用域内的通用按钮 reset 优先于宿主 Tailwind v4 的分层工具样式。[D-089](D-20261124-089-integrated-select.md) 和 [D-114](D-20261125-114-portable-ui-kit.md) 的控件形状、动效和主题边界保持不变。

## 设计决定

- 列表仍沿用原 240px 滚动上限，不进入 Tab 顺序。展开时 Tab 或 Shift+Tab 只关闭列表；不提交高亮值、不阻断原生焦点移动或外层弹窗的焦点圈闭。
- `SelectMenu` 支持可选 `disabled`，使用原生按钮禁用语义。禁用立即收起列表，解禁后不重开。菜单和分段复用现有 `.btn:disabled` 的弱化透明度与禁用光标，不新增色相或视觉档位。
- 组件库把表单控件的默认字体、颜色、背景和边框规则限定到组件类名，保留 `data-bh-ui` 作用域；同作用域内的宿主普通按钮可继续由分层工具样式着色。

## 取舍与被否方案

不拦截 Tab 来手工寻找焦点目标，不要求宿主在作用域内禁用 Tailwind。保持现有 API、主题、业务和应用级样式不变，不新增依赖。

## 影响面

库的选择菜单、分段禁用样式、生成 CSS、测试与 Skill 接入说明。BlockHabit 应用通过原导入路径复用菜单键盘修复。

## 验收标准

- Chromium 中 10 项以上的溢出列表已展开时，一次 Tab 或 Shift+Tab 到相邻控件，菜单关闭且不误选；放在弹窗内仍遵循弹窗焦点圈闭。
- 原生禁用状态拒绝鼠标和键盘打开；展开期间禁用立即关闭，解禁不回弹。
- 生成的 CSS 不覆盖作用域内宿主按钮的分层背景、边框；禁用分段和菜单沿用普通按钮的禁用反馈。作用域外不受影响。
- TypeScript、Vitest、设计检查和生产构建通过，重新生成本地 tarball。

## 变更履历

- 2026-11-25 created（Claude Code）。
