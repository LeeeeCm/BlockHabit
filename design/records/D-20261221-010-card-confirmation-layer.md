---
id: D-20261221-010
date: 2026-12-21
title: 今日页确认面板脱离完成卡片的层叠范围
status: approved
owner: Codex
surface: [today]
axioms: [A4, A6]
files: [src/components/HabitRow.tsx]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

触控布局下复测撤销打卡，完成卡片的透明度建立独立层叠上下文，底栏挡住确认按钮。

## 设计决定

沿用 SURFACES 的弹窗层级和 BottomSheet 现有布局，将卡片确认组件放在卡片旁。保留按钮、还焦和确认规则。

## 取舍与被否方案

不提高整张卡片层级，不降低导航栏层级。遮罩点击不再冒泡到打卡热区。

## 影响面

今日习惯的撤销、删除确认。共享确认框和账本逻辑不变。

## 验收标准

触控窄屏真实点击撤销确认后，面板关闭，卡片高度与初始状态一致；取消无误触。

## 变更履历

- 2026-12-21 created (Codex)
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
