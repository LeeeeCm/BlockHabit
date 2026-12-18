---
id: D-20261213-004
date: 2026-12-13
title: 空场景取景与提示：建造页零积木按地基取景，展台无建筑时只给一个去今日的入口、有建筑可放时才提示拖动
status: approved
owner: devin
surface: [build, showcase]
axioms: [A3, A4]
files: [src/render/buildscene/cameraGesture.ts, src/render/framing.ts, src/pages/Showcase.tsx, src/App.tsx, src/i18n/types.ts, src/i18n/locales/zh/build.ts, src/i18n/locales/en/build.ts]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

G-003 实测 900×600：

- 建造页零积木时取景盒是整座蓝图（含高度），地基虚线落在画布下沿、紧贴底栏，上方大半画布空白。
- 展台尚无建筑时，顶栏已提示「拖拽建筑摆放 · 右键建筑可旋转或收拢」，左下说明卡又遮住沙盘一角；当已有落成建筑但当前沙盘为空时，说明仍写「还没有落成的建筑」，与事实不符。

## 设计决定

1. **建造页零积木取景**：`placedCount === 0` 时取景盒改为地基轮廓（全部积木投影到 z=0 的包围盒，含现有 0.6 格余量），放大上限仍按整座蓝图计算（`EARLY_ZOOM_CAP` 不变）；第一块落下后回到现有 D10 取景（只框已放积木，随进度平滑过渡到整座）。左下开荒说明不变，但地基不得与其重叠（900×600 验收）。
2. **展台顶栏提示**：`dragHint` 仅在存在可陈列或已陈列的落成建筑时显示。
3. **展台空态**：
   - 尚无任何落成建筑：说明卡显示现有 `emptyHint`，并附一个次按钮「去今日」（`btn ghost`，切到今日页）。
   - 已有落成建筑但当前沙盘为空：说明卡改为 `emptySandboxHint`——zh `从右侧「堆场」选一座建筑放上来。`，en `Pick a building from the Yard on the right.`
   - 说明卡改为画布底部水平居中（`left: 50%` + `translateX(-50%)`，`bottom: 24px`），外观沿用现有卡片（`--surface 90%`、`blur(8px)`、`1px --line`、`--r-md`）。

## 取舍与被否方案

- 否：零积木时显示整座蓝图的半透明轮廓。会提前剧透建筑形态，并与 D10「第一块就有存在感」相悖。
- 否：空展台隐藏沙盘。沙盘本身说明了这里是什么。

## 影响面

建造页开荒期相机、展台顶栏与空态、App 向展台传入切页回调。测试：`framing`/`cameraGesture` 取景单测、`Showcase.test.tsx` 空态与提示条件。

## 验收标准

- 900×600 零积木：地基四角完整可见，不与左下说明重叠；第一块落下后相机行为与现状一致。
- 展台无落成建筑：无拖动提示，说明卡含「去今日」按钮且可用；有落成建筑但沙盘为空：显示堆场提示；有陈列时：显示拖动提示、无说明卡。
- 五项门禁通过。

## 变更履历

- 2026-12-13 created (devin)

## 维护者决定

2026-12-14，维护者 LeeCM 在 Orca 任务 6（e48 提问、e50 原答）明确决定「保留全部八项设计」。由组长转达，按原决定登记 D-20261213-001 至 008 为 approved。实机体验另行验收。
