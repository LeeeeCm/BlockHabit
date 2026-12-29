---
id: D-20261221-016
date: 2026-12-21
title: 习惯复盘的提醒建议复用晚间收尾时间滚轮
status: approved
owner: Codex
surface: [stats]
axioms: [A2, A4, A5, A6]
files: [src/pages/stats/PeriodReview.tsx, src/components/growth.css]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

月报提醒建议使用原生时间框，与设置和习惯编辑的选时体验不同。

## 设计决定

周报和月报共用建议区域，沿用 D-20261126-117、120、121 的 TimeWheelPicker。常态显示一行，点击展开时、分两列，保留滚轮、拖动、键盘和点击外部收起的行为。沿用现有双语标签、时长与间距。

## 取舍与被否方案

保留建议的临时值，点保存才调整这项习惯的开始时间。跳过不写入。保持已有截止时间，不更改晚间收尾设置。

## 影响面

仅涉及统计页建议区域，移除已无使用者的原生时间框宽度样式。共享组件及设置页不变。

## 验收标准

核对默认值与原时间回显、双列滚动、展开不挤动按钮、截止校验、保存和跳过。覆盖中英文、桌面和窄屏。

## 变更履历

- 2026-12-21 created (Codex)
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
