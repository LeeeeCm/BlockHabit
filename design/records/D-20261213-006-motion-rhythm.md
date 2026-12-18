---
id: D-20261213-006
date: 2026-12-13
title: 动效节奏统一：按压统一 0.97、卡片悬停去位移与叠加阴影、状态勾去旋转、toast 避让新底栏
status: approved
owner: devin
surface: [today, global]
axioms: [A4, A5]
files: [src/components/ui-overlay.css, src/components/ui-cards.css, src/components/ui-base.css, src/components/habitrow/HabitRowHeader.tsx]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

- 按压反馈 `.btn/.icon-btn/.card-action/.pill-action/.seg button:active` 为 `scale(0.95)`，与 A5 写明的「按压 0.97 缩放」不一致；底栏按钮与状态按钮没有按压反馈。
- `.habit-card:hover` 上移 2 px 并叠加两层阴影，违反 A4「拒绝阴影堆叠」，且在鼠标划过列表时整排卡片上下抖动。
- 打卡时状态按钮 `scale(1.25) rotate(90deg)`，旋转属于无物理意义的炫技（A5 反例）。
- toast `bottom: 86px` 按旧底栏高度写死；D-20261213-002 后桌面底栏变矮，toast 与内容之间留白过大。

## 设计决定

1. 按压：上述控件及 `.tabbar button`、`.status-btn`、卡片「更多」按钮的 `:active` 统一 `scale(0.97)`，过渡 `--dur-2xs` / `--ease-out`。
2. 卡片悬停：去掉 `transform` 与第二层阴影，只保留 `border-color: color-mix(in srgb, var(--ink) 18%, var(--line))`（`--dur-xs`），基础单层阴影不变。
3. 状态按钮打卡脉冲：`scale(1.25)`、去掉 `rotate(90deg)`，曲线仍为 `--dur-lg` / `--ease-bounce`（落地压扁回弹的同一语汇）。
4. toast：桌面 `bottom` 改为底栏实际高度之上 16 px（以 CSS 变量或计算值表达，不新增令牌）；移动端沿用现有 `--tabbar-height` 规则。
5. 减少动态效果：全部依赖现有令牌归零机制，不另写分支。

## 取舍与被否方案

- 否：给卡片加按压缩放。卡片是打卡热区，缩放整卡会让文字抖动；反馈交给状态勾与卡内落块（D-20261213-005）。
- 否：页面切换动画（A5 反例：整页转场）。

## 影响面

全局按钮按压手感、今日卡片悬停、toast 位置。守卫：`themeMotion.test.ts`（只用令牌）。

## 验收标准

- 鼠标划过卡片列表无位移；按压各类按钮缩放一致。
- toast 位于底栏上方 16 px（900×600 与 1100×760 实测）。
- 五项门禁通过。

## 变更履历

- 2026-12-13 created (devin)

## 补充澄清（2026-12-13，devin）

- 隐藏页面暂停画布：`document.hidden` 期间 BuildScene 不再调度绘制帧；`visibilitychange` 返回时取消待执行帧并立即重绘一次落定动画状态，不重启整段动画。
- 减少动态效果：`matchMedia` 切换到 reduce 时，进行中的动效落定一次而非重启；按压/悬停等微交互在 reduce 下不做缩放量（时长归零的既有机制之外，:active 缩放本身也跳过）。

## 变更履历（续）

- 2026-12-13 补充澄清：隐藏画布暂停、reduce 下定落而非重启 (devin)

## 维护者决定

2026-12-14，维护者 LeeCM 在 Orca 任务 6（e48 提问、e50 原答）明确决定「保留全部八项设计」。由组长转达，按原决定登记 D-20261213-001 至 008 为 approved。实机体验另行验收。
