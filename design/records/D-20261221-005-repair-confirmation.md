---
id: D-20261221-005
date: 2026-12-21
title: 补签确认后关闭弹窗并在统计页提示实际结果
status: approved
owner: Codex
surface: [stats]
axioms: [A5, A6]
files: [src/pages/Stats.tsx, src/pages/stats/StatsRepairDialog.tsx, src/pages/StatsRepair.test.tsx]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

确认补签后仍保留补签目标，确认框继续显示，可以重复点击，移动端面板还会盖住页面结果提示。

## 设计决定

保留 SURFACES 统计页要求的二次确认。确认操作返回后清除目标，桌面弹窗与移动面板一并退出，焦点沿用确认组件的归还规则。仅成功时使用现有双语 repairSuccessToast 显示习惯名，失败时使用对应原因。沿用统计页的 2.5 秒提示和 D-20261213-006 底栏避让，结果以 status 供读屏感知。

## 取舍与被否方案

不再弹出需要手动关闭的成功框。取消不补签、不提示成功。失败原因均由规则判定，保留原错误消息，避免停留在已失效的确认框内。

## 影响面

仅统计页补签及结果反馈。共用确认组件、存档、修复积木发放和扣减逻辑保持不变。

## 验收标准

从热图补签一天，确认后弹窗消失、只扣一块、热图更新，提示包含习惯名并自动消失。取消与失败不误报成功。覆盖中英文、桌面和移动布局。

## 变更履历

- 2026-12-21 created (Codex)
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
