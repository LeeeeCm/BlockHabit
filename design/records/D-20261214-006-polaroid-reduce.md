---
id: D-20261214-006
date: 2026-12-14
title: 拍立得在减动下直接切换当前面
status: approved
owner: Codex
surface: [polaroid]
axioms: [A2, A5]
files: [src/components/ui-overlay.css, src/themeMotion.test.ts]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

D-20261129-137 要求减动时没有 3D 过渡。全局兜底把过渡缩短到 0.01 毫秒，浏览器仍可能创建过渡。本轮燕麦主题实测在背面已经可访问时，合成层仍短暂保留正面变换。

## 决定与取舍

减动时单独取消相纸翻转层的过渡属性，直接显示终态。保留正反画布、背面方向和复制下载路径，正常模式继续使用原令牌。全局兜底与其他组件不变。

## 验收

- 正常偏好下两个方向保留原翻转，减动下不创建过渡，正反切换后视觉和可访问状态一致。
- 沿用长名称排版与导出检查，保留 D-20261129-137 全文。方案由委托选择，仍待人工审核。

## 变更履历

- 2026-12-14，Orca 任务 task_a1dd777b04dc，组长按用户委托决定保留本项实现。此为实现取舍，保留 proposed 与 reviewer: pending，未代签真人审核或实机验收。

- 2026-12-18 维护者 LeeCM 确认同意本方案，状态更新为 approved。
