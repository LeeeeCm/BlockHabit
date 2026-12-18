---
id: D-20261214-003
date: 2026-12-14
title: 手账长廊可单独筛选自定义心境
status: approved
owner: Codex
surface: [stats]
axioms: [A5, A6]
files: [src/pages/Stats.tsx, src/pages/stats/StatsChronicleView.tsx, src/pages/Stats.test.tsx]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

D-20261126-118 要求自定义心境可筛选。原实现允许搜索具体文本，但心境栏无法只看自定义条目。

## 决定与取舍

复用现有筛选按钮、IconMoodCustom 与双语自定义心境标题。按同一过滤列表搜索和导出；再次按下恢复全部。仅有自定义心境的记录可见，墓碑不可见。对筛选状态增加可访问的选中信息，沿用现成令牌。

## 影响面与验收

涉及统计页手账。验证键盘、选择与取消、英文窄窗、交叉筛选、导出内容。

2026-12-14 根据维护者委托选择此方案。尚未取得本条人工设计批准。

补充实测决定：筛选或搜索期间收起不属于结果集的历史回响，清空条件后恢复；只有心境时不绘制空引号。检索框提供读屏名称并允许窄窗收缩。

- 2026-12-18 维护者 LeeCM 确认同意本方案，状态更新为 approved。
