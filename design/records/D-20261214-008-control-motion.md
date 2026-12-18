---
id: D-20261214-008
date: 2026-12-14
title: 分类及专注小按钮遵守减动，统计分段统一按压
status: approved
owner: Codex
surface: [today, stats]
axioms: [A4, A5]
files: [src/components/ui-misc.css, src/themeMotion.test.ts]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

复测 D-20261213-006，今日分类在减少动态偏好下按压仍缩小，卡内外小按钮悬停仍上移。较晚载入的样式覆盖了通用降级。统计分段的普通按压还沿用 0.96。

## 决定与取舍

小按钮的悬停、按压在减动下统一去掉位移与缩放，保留色彩反馈。统计分段按现行规范采用 0.97 和既有短时长令牌。保持交互路径、焦点和排版不变。

## 验收

- 对照正常和减动时分类、专注、状态、分段按钮实际变换，习惯卡悬停边界不动。
- 提示留白及卡内积木渲染复测。按委托实现，未代签人工审核。

## 变更履历

- 2026-12-14，Orca 任务 task_a1dd777b04dc，组长按用户委托决定保留本项实现。此为实现取舍，保留 proposed 与 reviewer: pending，未代签真人审核或实机验收。

- 2026-12-18 维护者 LeeCM 确认同意本方案，状态更新为 approved。
