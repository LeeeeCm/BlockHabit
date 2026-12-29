---
id: D-20261130-140
date: 2026-11-30
title: 展台复用建造页取景策略：窗口缩放时沙盘重新居中或保持相对位置
status: approved
owner: Claude Code
surface: [showcase]
axioms: [A2, A4]
files: [src/render/ShowcaseScene.tsx, src/render/showcase/camera.ts, src/render/showcase/camera.test.ts, design/SURFACES.md]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

用户反馈：展台在页面缩小/放大时，沙盘不会像建造页那样保持居中；希望直接复用建造页的取景方式。

代码事实：`ShowcaseScene` 的 resize 只在 `viewRef.current.fitted` 为 false 时调用 `fitShowcaseView`。首次取景后 `fitted=true`，之后窗口尺寸/浏览器缩放变化不再重新居中，也不会按比例跟随。建造页已有成熟策略：未手动取景时每次 resize 重新 `fitSceneView`；已手动拖拽/缩放后使用 `followSceneResize` 保持模型在窗口内的相对位置。

## 设计决定

- 展台新增 `interactedRef` 与 `prevSizeRef`，与建造页同语义：
  - 用户未手动拖拽/缩放时，窗口或 DPR 变化重新调用 `fitShowcaseView`，沙盘回到视口中心（保持既有的中心偏上 20px 基线）；
  - 用户已手动平移/缩放后，调用新的 `followShowcaseResize`，按窗口面积比等比缩放并保持沙盘中心在视口中的相对位置。
- 切换沙盘（`viewFitKey` 变化）时重置交互标记并重新 fit，避免上一沙盘的视图把新沙盘推出视口。
- 手动交互包括：鼠标拖拽平移、触摸单指平移、双指捏合、滚轮缩放；拖拽建筑本身不算相机交互。
- `followShowcaseResize` 复用 `isoGeometry.followResize`，中心取沙盘 `G/2, G/2` 的投影点，与 `fitShowcaseView` 同一几何口径。
- 不新增颜色、阴影、圆角或动效令牌；resize 直接重绘，不加过渡动画（与建造页一致）。

## 取舍与被否方案

- **否掉每次 resize 无条件 fit**：用户手动放大查看细节后，窗口稍微变化就会把视图拉回全景，体验倒退；建造页的“未交互才 fit”策略更稳。
- **否掉只改 `fitted` 判断为 `false`**：无法处理已手动取景后的窗口变化，最大化/还原会丢失相对位置。
- **否掉用 CSS 缩放画布**：会模糊 canvas 且不改变命中/拖拽坐标；仍应走视图矩阵。

## 影响面

- 代码：`ShowcaseScene` 增加交互/尺寸 ref 与 resize 分支；`showcase/camera.ts` 新增 `followShowcaseResize` 与测试。
- 交互：窗口最大化/还原、拖拽窗口边缘、浏览器缩放后沙盘居中或保持相对位置；切沙盘仍重置取景。
- 数据/同步/schema：零改动。

## 验收标准

1. 未手动操作时缩小/放大窗口，沙盘重新居中，不被裁到一侧。
2. 手动拖拽/滚轮缩放后改变窗口大小，沙盘按窗口比例缩放并保持相对位置；再次点击「自动排列」不影响相机（仅布局）。
3. 切换沙盘后重新居中；四主题下行为一致。
4. `npx tsc --noEmit`、`npm test`、`npm run design:check`、Prettier 通过。

## 变更履历

- 2026-11-30 created (Claude Code)：按用户反馈提出；status=proposed，等待人工审核。
- 2026-11-30 implemented (Claude Code)：`ShowcaseScene` 增加交互/尺寸标记与 resize 分支，`followShowcaseResize` 新增并补相机测试；`tsc`、1377 项测试、`design:check`、Prettier 通过，桌面版已重建。
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
