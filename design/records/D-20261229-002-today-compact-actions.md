---
id: D-20261229-002
date: 2026-12-29
title: 今日签到卡压缩为标题与共享操作区
status: proposed
owner: Droid
surface: [today, mobile]
axioms: [A4, A6]
files: [src/components/HabitRow.tsx, src/components/habitrow/HabitRowHeader.tsx, src/components/habitrow/HabitCounterSection.tsx, src/components/ui-cards.css, src/components/ui-drop.css]
supersedes: []
reviewer: pending
---

## 背景与问题

D-20261229-001 已统一高度，沿用 D-20261221-008 的分项预留使计数与随笔高度叠加。维护者希望减少留白，完成前后原位复用操作区。

## 设计决定

状态、标题和更多菜单同排，已有进度、连续天数和备注合为标题下的单行摘要。下方仅留一行常规操作空间：计数显示进度及加减，专注显示启动与计划，有今日完成记录时换成随笔。完成计数保留在摘要里。继续沿用原有字号、颜色、内距和移动触控目标。

## 取舍与被否方案

不缩小点击目标，不在未完成时显示虚假随笔。周配额达标但今日无记录时不能写随笔。跨窗遗留的活跃会话保留取消入口。标题可换行，随笔编辑和二次确认可展开，跨时段仍等高。

## 影响面

仅调整今日卡片。沿用打卡、撤销、计数封顶与专注计时业务规则。

## 验收标准

对照原混合六卡高度，检查计数达标与撤销、专注与计划、随笔编辑、窄屏触控和多时段等高。

## 变更履历

- 2026-12-29 Droid 创建，待维护者审核。
