---
id: D-20261221-004
date: 2026-12-21
title: 主页面与底栏切换同步放慢到 300ms
status: approved
owner: Codex
surface: [global, today, build, showcase, stats]
axioms: [A5]
files: [src/components/ui-motion.css]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

维护者试用 D-20261221-003 后反馈页面切换仍偏快。

## 设计决定

沿用 TOKENS §9 的 --dur-lg（300ms）和 --ease-standard。四页内容交叉过渡、桌面底栏滑块及移动端短线同步放慢，缺少视图过渡接口时的新内容入场也使用同档节奏。位移仍为 4px。

## 取舍与被否方案

保留连续切换可打断和减动直达。仅改切页相关选择器，设置、统计页内分段仍为 --dur-md，按压与折叠速度不变。

## 影响面

主窗口桌面及移动布局。无新增视觉令牌或存档变更。

## 验收标准

用生产构建检查交叉过渡两层和导航标记的计算时长，验证反向、连切、减动与降级。复跑五项门禁，打包并验证桌面快捷方式。

## 变更履历

- 2026-12-21 created (Codex)
- 2026-12-21 维护者试用后确认「现在这个速度可以了」，按当前 300ms 节奏提交本地 main。此处记录速度体验反馈，保留设计审核状态。
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
