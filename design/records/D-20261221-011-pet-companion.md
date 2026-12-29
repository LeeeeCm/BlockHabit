---
id: D-20261221-011
date: 2026-12-21
title: 积木桌宠的三档陪伴、点按回应与到点提醒
status: approved
owner: Codex
surface: [mini-widget, settings, today]
axioms: [A2, A3, A5, A6, A7]
files: [src/pet/PetWindow.tsx, src/pet/types.ts, src/pet/companion.ts, src/app/PetSync.tsx, src/App.tsx, src/components/settings/PetSettingsGroup.tsx, src/types.ts, src/storage/adapter.ts, src/i18n/locales/zh.ts, src/i18n/locales/en.ts]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

维护者反馈桌宠缺少主动提醒和日常反应。原来走动和待机动作与用户正在做的事情无关，单击也缺少回应。

## 设计决定

沿用 SURFACES §12 的 96×128 单块正面投影、原材质、2.6 秒进度气泡和 D-20261221-007 贴边规则。用现有分段设置切换安静、陪伴、活泼。按原动作的幅度和时长组合张望、伸展、小跳、轻点头、摇摆、打盹与双跳。相邻动作不重复。点按短暂回应，拖动不算点按，双击仍打开主窗。

沿用现有提醒队列和专注会话。只展示计数、时间与简短状态，遵守 VOICE 的双语和克制语气。安静模式只在点按时回应。陪伴模式按计划提醒，专注中暂停走动，到点仍须用户确认。活泼模式额外给未设时间的待办轻提醒，限本地 09:00 至 21:00，至少相隔一小时，每日最多两次。免打扰、专注、已完成、隐藏或无符合条件的待办时不发额外提醒。

## 取舍与被否方案

不加饥饿、惩罚、数值养成和新形象。不轮询用户活动，不上传数据，不增加系统通知和声音。减动下保留静态反馈；隐藏时停止绘制。提醒不创建打卡记录。

## 影响面

主窗同步、设置、桌宠画布、存档设置清洗及双语。保留既有设置合并与导出路径。无跨产品通信。

## 验收标准

走查三种模式、设置恢复、单击、双击、拖动、专注中和到点、打卡、定时提醒、合并与重复、隐藏、减动、中文和英文。复测动作边界与待机调度，运行仓库门禁。

## 变更履历

- 2026-12-21 created (Codex)
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
