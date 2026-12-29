---
id: D-20261129-137
date: 2026-11-29
title: 拍立得双面 3D 翻转与手账背面排版修正
status: approved
owner: Claude Code
surface: [polaroid, showcase, build, memorabilia]
axioms: [A2, A5]
files: [src/components/PolaroidModal.tsx, src/components/PolaroidModal.test.tsx, src/components/ui-overlay.css, design/SURFACES.md]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

用户反馈：

1. 点击「翻转手账背面」/「查看相片正面」时，画面瞬间切换，没有真正的翻转动画；
2. 背面手账中来自随笔的记录出现错位：部分日期/正文跑到时间轴左侧，甚至贴到纸张边缘。

代码事实：

- `PolaroidModal` 只有一个 `<canvas>`，按钮只切换 `isBack` 并重绘，既没有 3D 翻转，也没有两张面。
- 背面循环里，画心境标签时把 `ctx.textAlign` 设为 `'right'` 后没有归位；下一条的元信息与正文仍以右对齐绘制，`fillText(text, 62, …)` 变成“右端对齐到 62”，文字向左溢出，造成截图中的错位。
- 元信息没有按右侧心境标签宽度截断，长习惯名也可能与心境重叠。

## 设计决定

- 改为两张画布：正面 `frontCanvasRef`、背面 `backCanvasRef`，使用 `.polaroid-flip`（`perspective: 1200px`）+ `.polaroid-flip-inner`（`transform-style: preserve-3d`）承载；`.is-flipped` 时 `rotateY(180deg)`，背面画布预旋转 180° + `backface-visibility: hidden`。
- 动画参数走既有令牌：`--dur-lg`（300ms）+ `--ease-standard`；`prefers-reduced-motion` 由全局令牌归零；不新增关键帧、颜色或阴影档位。
- 正反面都在数据变化时重绘；复制/保存按当前可见面取对应画布。
- 背面每条记录绘制前强制 `textAlign = 'left'`，心境标签绘制后再归位；元信息先按“可用宽度 - 心境标签宽度”截断，避免与右侧心境重叠。
- 不改变卡片内容、字号、纸色、时间轴间距（82px）与 4 条记录上限。

## 取舍与被否方案

- **否掉单画布 90° 换面**：需要在旋转中途重绘，仍然会看到镜像/闪烁；双画布是真正的正反面。
- **否掉给画布加 CSS `rotateY` 动画但不加背面**：背面内容会镜像。
- **否掉把背面改成 DOM 文本**：导出图片必须走 canvas，DOM 预览与导出会分叉。
- **否掉用 `ctx.save/restore` 包每条记录**：会在循环里增加栈开销；显式归位 `textAlign` 更直观。

## 影响面

- 代码：`PolaroidModal` 改为双画布与共享绘制函数；`ui-overlay.css` 增加 3D 翻转类；新增组件测试。
- 交互：翻转 300ms；正反面内容一致；复制/下载跟随当前面。
- 数据/同步/schema：零改动。

## 验收标准

1. 点击翻转按钮，卡片以 3D `rotateY` 在约 300ms 内平滑翻到背面；再点回到正面，无镜像。
2. 背面所有随笔条目的元信息与正文都从 x=62 左对齐开始，不再越过时间轴；长习惯名不与右侧心境重叠。
3. 复制图片/保存 PNG 取当前可见面。
4. `prefers-reduced-motion` 下无 3D 过渡。
5. `npx tsc --noEmit`、`npm test`、`npm run design:check`、Prettier 通过。

## 变更履历

- 2026-11-29 created (Claude Code)：按用户反馈提出；status=proposed，等待人工审核。
- 2026-11-30 implemented (Claude Code)：双画布 3D 翻转与背面 `textAlign` 归位/元信息截断落地；新增组件翻转测试。`tsc`、1375 项测试、`design:check`、Prettier 通过，桌面版已重建。
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
