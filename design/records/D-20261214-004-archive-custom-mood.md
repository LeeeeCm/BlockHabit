---
id: D-20261214-004
date: 2026-12-14
title: 读砖、建筑档案和拍立得沿用打卡的自定义心境
status: approved
owner: Codex
surface: [build, gallery]
axioms: [A5, A6]
files: [src/logic/buildingArchive.ts, src/components/BuildingArchiveModal.tsx, src/components/PolaroidModal.tsx, src/components/BrickInspectPopover.tsx, src/render/buildscene/cameraGesture.ts, src/render/buildscene/sceneTypes.ts]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

D-20261110-065 的关键块与 D-20261129-137 的背面手账只投影预设心境。D-20261126-118 新增自定义内容后，手账能检索，读砖和档案却缺失同一条信息。

## 决定与取舍

已关联的有效记录取非空自定义文本优先，否则沿用预设。沿用现有图标、字号和胶囊样式；拍立得只在原本展示的随笔旁补心境，不把纯心境伪装成随笔。原始存档与卡片容量不变。

## 影响面与验收

覆盖读砖数据、里程碑、拍立得背面。检查墓碑、带预设或自定义的记录、中文和英文、移动端、保存当前面和 Esc 逐层关闭。此为委托下的实现选择，仍待人工设计审核。

- 2026-12-18 维护者 LeeCM 确认同意本方案，状态更新为 approved。
