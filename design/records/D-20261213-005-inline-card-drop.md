---
id: D-20261213-005
date: 2026-12-13
title: 日常打卡改为卡内短促落块：首块与落成保留完整落块弹窗，随笔/心境/撤销入口不变
status: approved
owner: devin
surface: [today]
axioms: [A3, A5, A6]
files: [src/components/HabitRow.tsx, src/components/habitrow/CardBlockDrop.tsx, src/pages/Today.tsx, src/pages/today/TodayHabitSections.tsx, src/components/ui-drop.css, src/i18n/locales/zh/today.ts, src/i18n/locales/en/today.ts]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

G-003 实测：每次普通打卡都弹出全屏落块弹窗，不操作时从挂载到消失约 5.22 秒；弹窗落地后自动聚焦随笔输入框，抢走键盘焦点；连续打卡几项就要等待或反复跳过。SURFACES §1 规定今日页是「唯一允许演出落块的入口」，但演出的强度与频率不应相同：首块与落成是里程碑，日常一块是例行反馈。CPU 剖析（40 习惯样本）还显示每次打卡挂载弹窗内 BuildScene 的 `resize` 约 20 ms。

## 设计决定

1. **分级**：
   - 完整落块弹窗（`BlockDropModal`，行为不变）只在两种时刻出现：本次打卡使建筑落成（`res.complete`），或这是当前施工建筑的第一块（打卡前该蓝图已落块数为 0，含用户的第一块积木）。全勤领取的落成弹窗不变。
   - 其余掉块的打卡：不弹窗、不抢焦点，在该卡片内播放一次短促落块（下述 `CardBlockDrop`），同时状态勾变为完成。
   - 没有掉块的打卡（建筑已全部落成等）：保持现有说明 toast（F2）。连击奖励块 toast 保持。
2. **卡内落块 `CardBlockDrop`**：卡片右上角、「更多」按钮左侧一个 40×48 CSS 像素的透明画布，用 `getCubeSprite` 与 `paletteFromDocument()` 画**本次实际落下的那块积木**（`res.placed` 的颜色/类型），与建造页同一等距投影与着色（A3）。时间线直接复用 `sceneMotion.cascadeState`（`BLOCK_T` 640 ms：4.5 块高快落 → 果冻回弹，底边为锚），落定后停留 `--dur-scene`（1150 ms）再在 `--dur-md` 内淡出并卸载。总时长约 2 s，不阻塞任何操作；再次点击卡片/撤销会立即中断并卸载。`prefers-reduced-motion` 下直接画静止积木，停留后淡出（时长归零）。
3. **可访问性**：画布 `aria-hidden`；卡内追加一个视觉隐藏的 `aria-live="polite"` 区域朗读 `t.blockDrop.plusOne`（「+1 积木」）。
4. **随笔、心境、撤销**：完成态卡片内的随笔/心境区（HabitReflectionSection）不变，撤销仍在状态按钮。完整弹窗内的随笔与心境不变。
5. 卡片原有的「+1」绿色浮标在掉块时由卡内积木取代；量化步进的 `+250 ml` 浮标保留。

## 取舍与被否方案

- 否：所有打卡都去掉弹窗。首块需要解释「积木去哪了」（`firstBlockHint`），落成是全应用最重要的时刻（A5、AESTHETIC）。
- 否：用 CSS 伪 3D 方块做卡内反馈。违背 A3「等距是唯一的立体语言」。
- 否：卡内反馈排队。连续打卡时每张卡各播各的，互不阻塞。

## 影响面

今日页打卡反馈；`HabitRow.onCheck` 回调改为返回反馈级别（`'modal' | 'inline' | 'none'`），由今日页根据打卡前施工建筑的已落块数决定。测试：分级判定（首块/落成→弹窗、其余→卡内）、卡内落块卸载与减少动态效果、快速连续打卡无遗漏。

## 验收标准

- 第一块与落成：完整弹窗与现状一致。第二块起：无弹窗，焦点留在原处，卡内积木约 2 s 后消失，记录与积木各 +1。
- 连续快速完成 3 项：3 条记录、3 块积木、每张卡各自出现一次卡内落块，无弹窗。
- 减少动态效果：无下落位移，静止积木停留后消失。
- 五项门禁通过；四主题下卡内积木颜色与建造页一致。

## 补充澄清（2026-12-13 二轮）

- **浮标与落块避让**：计数浮标移到状态钮与落块画布之间的位置（left calc(50% - 44px)，ellipsis 截断），不与「更多」按钮/落块画布重叠；reduce 下浮标 animation:none 保持可读。
- **脉冲收口**：聚焦脉冲计时统一走 scheduleFeedbackReset，repeat 可取消替换。

## 变更履历

- 2026-12-13 created (devin)
- 2026-12-13 补充澄清：浮标避让与脉冲收口 (devin)

## 补充澄清（2026-12-13，devin）

- 里程碑弹窗快照蓝图：打卡结果携带 `placement.blueprintId`，弹窗按快照蓝图渲染，避免「上一建筑落成的弹窗」误用下一个施工蓝图的数据。
- 防止过期反馈：被规则拒绝（`res.reason`）的点击一律无震动/无脉冲/无浮标；快速重复点击时取消并替换未完成的脉冲与浮标计时器；撤销、再次点击卡片与组件卸载都会中断卡内落块并清理计时器与 rAF。

## 变更履历（续）

- 2026-12-13 补充澄清：里程碑弹窗蓝图快照、过期震动/脉冲防护 (devin)

## 维护者决定

2026-12-14，维护者 LeeCM 在 Orca 任务 6（e48 提问、e50 原答）明确决定「保留全部八项设计」。由组长转达，按原决定登记 D-20261213-001 至 008 为 approved。实机体验另行验收。
