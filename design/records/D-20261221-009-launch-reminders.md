---
id: D-20261221-009
date: 2026-12-21
title: 主窗加载和应用内提醒沿用轻量积木入场
status: approved
owner: Codex
surface: [global, today, reminder]
axioms: [A2, A5, A6]
files: [src/main.tsx, src/App.tsx, src/components/EveningNudgeConsent.tsx, src/components/ui-motion.css]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

主窗等待入口模块和存档就绪时缺少可见反馈。维护者要求提醒和启动也有柔和过渡。

## 设计决定

沿用 D-20261110-056 的读档门，主窗加载时使用现有品牌标记，载入后随内容淡入退场。无伪进度，不设置最低等待。提醒弹窗、条目、横幅、晚间提示及状态消息沿用 SURFACES 的原布局。按 TOKENS §9 采用 --dur-lg、--ease-standard 和已有 4px、10px 入场距离。保留原提醒积木仪式及声音。

## 取舍与被否方案

不循环闪烁，不延迟输入或通知，不为透明辅助窗添加启动层。系统减动时直接显示目标状态，系统级通知由操作系统控制。

## 影响面

主窗口、提醒与首次授权卡，不改变存档和调度。

## 验收标准

检查慢加载及快速启动，主窗口只在就绪后呈现真实数据，辅助窗不显示品牌遮罩。验证提醒入场、键盘、减动、现有预加载和读档测试。

## 变更履历

- 2026-12-21 created (Codex)
- 2026-12-21 src/app/TimerWatcher.tsx 的专注到时提示按消息更新并提供 status 语义。主窗口只在根节点标记加载状态，保留原窗口路由约定。
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
