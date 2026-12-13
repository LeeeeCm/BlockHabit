---
id: D-20261125-114
date: 2026-11-25
title: 提取可移植 UI 组件、交互动效与设计 Skill
status: approved
owner: Claude Code
surface: [global, settings, today]
axioms: [A1, A2, A4, A5, A7]
files: [packages/ui, src/components/ConfirmDialog.tsx, src/components/SelectMenu.tsx, src/components/GuideTip.tsx, src/components/Icons.tsx, src/components/settings/Group.tsx, src/components/useDialogA11y.ts, src/platform/useTransient.ts, package.json]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

通用控件、主题与动效由 BlockHabit 应用入口拼装，其他项目无法直接安装，复制样式也容易偏离主题、焦点和减少动态效果的约定。

## 设计决定

- 以 [TOKENS](../TOKENS.md) 和 [D-111](D-20261125-111-block-corners.md) 的四主题、倒角方块、黑白反转与唯一点缀色为边界。原令牌、样式来源与应用导入顺序不动；组件库从原 CSS 生成作用域版，不另养一套令牌。主体保持细线与留白，不新增视觉档位。
- 通用组件不决定业务状态或文案。保留 [SURFACES](../SURFACES.md) 的弹窗三段结构、设置分组和提示样式；库使用显式主题作用域，宿主负责弹层位置与业务。BlockHabit 原有文案继续走 [VOICE](../VOICE.md) 的 zh/en 词典。
- 按 [D-026](D-20261110-026-d3-motion-tokens.md) 使用七档时长、四档缓动。系统减少动态效果时停用非必要的按压位移和弹层/提示入场，保留状态与焦点；操作不依赖动画结束。瞬时提示沿用 [D-036](D-20261110-036-d5-transient-timers.md) 的最新计时优先。
- 可安装 React 包与可独立复制的 Claude Skill 同时交付。Skill 记录如何复用视觉与行为，不将等距画布、打卡数据、桌宠、同步或桌面能力当作通用控件。

## 取舍与被否方案

- 不把整个 `theme.css` / `ui.css` 作为外部入口：宿主不应继承应用级重置、隐藏滚动条或窗口规则。
- 不用第三方 UI、CSS 框架或动效运行时复制视觉。外部字体由宿主自行选择；包不携带专有字体、品牌资产或 Tauri 依赖。
- 不拆应用页面和移动抽屉的平台行为。库提供通用弹窗，BlockHabit 继续自行选择移动/桌面呈现和触觉反馈。

## 影响面

`packages/ui` 的组件、离线安装产物、独立消费示例及 UI Skill；应用中的兼容入口与确认弹窗按钮。原有业务逻辑、主题和设备分支保持。

## 验收标准

- 原应用通过 TypeScript、Vitest、设计台账和生产构建；同一组件的原导入仍有效。
- 独立 React 项目无需应用源码即可安装 tarball、编译类型和渲染四主题；宿主同名控件不受 CSS 影响。
- 键盘可操作菜单、分段和弹窗，Esc 不同时关两层，弹窗关闭还焦；减少动态效果时仍显示并可操作。
- 复制 Skill 后引用可用，能区分 React 安装、非 React 设计迁移和无关任务。提交人工审核，状态保持 `proposed`。

## 变更履历

- 2026-11-25 created（Claude Code）。
