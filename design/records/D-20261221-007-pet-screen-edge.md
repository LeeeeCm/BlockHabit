---
id: D-20261221-007
date: 2026-12-21
title: 桌宠按可见头顶贴近工作区上缘
status: approved
owner: Codex
surface: [mini-widget]
axioms: [A3, A5]
files: [src/pet/PetWindow.tsx, src/pet/petEdge.ts, src/platform/petMotion.ts, src/platform/petWindow.ts, src-tauri/src/pet_region.rs]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

维护者提供的截图显示，桌宠拖到顶部时头顶留白仍远大于脚底。D-20261221-006 收短鼠标命中范围，窗口位置限制仍包含顶部透明条。

## 设计决定

依据 SURFACES §12、D-20261124-104 和 D-20261221-006，沿用 96×128 画布、工作区 8px 边距和角色 10px 余量。按静止轮廓计算三个尺寸的最高位置，保留左右和底部原边界。原生窗口留在工作区，角色可在窗口内继续上移。Windows 下方腾出的透明区域同步让出点击。

贴顶时按可用高度收敛上跳幅度，保持水平行走节奏。气泡沿用原尺寸和边距，头顶空间不足时移至下方。拖动、减动、尺寸切换、恢复位置和自主走动使用同一边缘约束。

## 取舍与被否方案

不整体缩小角色、不压缩画布，也不允许原生窗口跨过显示器上缘。沿用本地窗口坐标，不引入习惯存档字段。

## 影响面

桌宠窗口与 Windows 原生点击区域。菜单和主窗口不变。

## 验收标准

逐档核对贴顶与贴底距离、普通位置不偏移、顶部跳跃不裁切、气泡与角色分离、走动和重启不回落。执行前端及 Rust 门禁，实测 Windows 顶部命中区域。

## 变更履历

- 2026-12-21 created (Codex)
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
