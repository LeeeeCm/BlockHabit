---
id: D-20261221-002
date: 2026-12-21
title: 折叠区首次展开保留起始帧，组间距跟随高度收拢
status: approved
owner: Codex
surface: [global, settings, habit-dialog, today]
axioms: [A4, A5]
files: [src/components/Collapse.tsx, packages/ui/src/Collapse.tsx, src/components/ui-motion.css]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

Chromium 逐帧复测发现，习惯指定星期首帧高度已为 77px，实验室首帧已为 523px，收起卸载时各再跳 7px 和 10px。首次渲染与展开被合并，外层 gap 在卸载时才消失。

## 设计决定

按 SURFACES 的 D-20261127-126 和 TOKENS §9，沿用 --dur-md 与 --ease-standard，挂载时先确定折叠态，让原来的间距与内容一起展开、收拢。下拉补充同样的 CSS 起始态。默认已展开的区域不重播。

## 取舍与被否方案

仅在折叠态挂载时读取一次起始样式，避免额外等一帧。保留减动、惰性挂载、inert 与还焦机制。

## 影响面

应用折叠区和设置分组共用的组件库实现。原有展开高度、字段间距不变。

## 验收标准

在正式构建中逐帧测量指定星期及实验室，开合均有中间高度，卸载前后的父容器等高。减动下即时切换。

## 变更履历

- 2026-12-21 created (Codex)
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
