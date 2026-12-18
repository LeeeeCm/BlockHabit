---
id: D-20261213-008
date: 2026-12-13
title: 准确性与焦点收口：连击文案按真实周数/单位、月报只计存活分钟、统计窄屏指标换行、移动端抽屉焦点归还、滚轮插值中途落定
status: approved
owner: devin
surface: [today, stats, global]
axioms: [A2, A4]
files: [src/types.ts, src/store/appStore.ts, src/pages/Today.tsx, src/components/HabitRow.tsx, src/pages/stats/StatsMetricsView.tsx, src/components/MonthlyPosterModal.tsx, src/components/BottomSheet.tsx, src/components/HabitDialog.tsx, src/platform/smoothScroll.ts, src/i18n/locales/zh/today.ts, src/i18n/locales/en/today.ts, src/i18n/locales/zh/stats.ts, src/i18n/locales/en/stats.ts, src/components/ui-misc.css, src/mobile.css]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

验收实测（`.tmp-g004/shots/final/ordinary-drop.png` 等）发现一组准确性与窄屏/焦点缺陷，均属 T-056/T-060/T-068 范围：

1. **连击文案失实**：打卡 toast 写死「连击 7 天」，而卡片上显示的是真实值 91；周频习惯的连胜单位是「周」却被文案写成「天」。根因：`CheckInResult` 不带本次结算后的连胜数，Today 只能硬编码。
2. **月报海报不诚实**：墓碑（已删除）记录的分钟数仍计入月度海报的打卡时长；「最长连续」把天数与周数混在一个单位里比较展示。
3. **统计页 390px 窄屏指标错位**：Current/Best 与 Total 行基线不在同一行（y345 vs y406），内联 flex/minWidth 与移动端覆盖互相打架。
4. **移动端菜单/编辑 Esc 焦点落 BODY**：BottomSheet 自己管 Escape，不用 useDialogA11y，关闭后无人把焦点还给触发者；`aria-labelledby` 固定 id 在嵌套抽屉下重复。
5. **滚轮插值中途切减少动态**：prefers-reduced-motion 在动画进行中开启时，残留 rAF 继续写 scrollTop 直到有新滚轮输入才清理。

## 决定

1. `CheckInResult` 增加**瞬态** `streakAfter`（不落盘、不进存档 schema）：store 在成功打卡返回中带上结算后的连胜数；toast 用真实值与单位（周频 = 周）。`today.streakBonusToast` / `stats.currentStreak` / `stats.bestStreak` 签名加可选 `weekly` 参数，双语保留原「天」文案、新增「周」文案；HabitRow 与 StatsMetricsView 按习惯频率传 weekly 旗标。
2. 月报：`monthEntries` 一次过滤 `!c.deletedAt && 月份前缀`，分钟合计只算存活；「最长连续」按单位分开取最大值，混合时显示 `Nd / Nw`，canvas fillText 用 maxWidth 防重叠。
3. 统计指标行加 `stats-metric-row` class；内联 flex/minWidth 移到 ui-misc.css 普通规则，mobile.css 用覆盖实现首行占满、其余等分（保持桌面不变）。
4. BottomSheet 加 `initialFocusRef` 并统一走 useDialogA11y（Esc/焦点归还/陷阱），`aria-labelledby` 用 useId；HabitDialog 移动端传入 nameRef，输入框去掉 autoFocus。useDialogA11y 焦点归还链与桌面一致。
5. smoothScroll `tick` 开头检查 prefersReducedMotion，中途开启即 `cancelActive()` 落定，不等下一次滚轮输入。

## 取舍与被否方案

- 否：streakAfter 持久化进存档 —— 它是结算时刻的投影，存档 schema 不变（本记录明确要求）。
- 否：改变奖励/连胜计算规则 —— 只把已有的计算结果如实展示，不动口径。
- 否：月报仍然单单位显示 —— 周/天混比会误导。

## 影响面

今日页打卡 toast 与卡片连胜文案、统计页连胜指标与窄屏布局、月报海报数字、移动端所有 BottomSheet 的焦点行为、滚轮插值。守卫：themeMotion、dialogA11y、既有 BottomSheet/MonthlyPoster/Today.drop/smoothScroll 测试。

## 验收标准

- 13 天每日历史 + 当天打卡：toast「连击 14 天」、卡片「连续 14 天」；周频 6 周历史：「连击 7 周」「连续 7 周」；英文输出同步断言。
- 月报：墓碑 120 分钟不计入（fillText 0.5h 而非 2.5h）；混合频率显示 `2d / 1w`。
- 移动端 HabitDialog：名称输入框聚焦、Esc 关一次、焦点还 opener、嵌套 Esc 不关父层。
- 插值进行中切减少动态：无新输入 scrollTop 也不再变化。

## 补充澄清（二轮复核，2026-12-13）

桌面 Chromium 的 390px 触摸模拟 复现两个边缘案例（`.tmp-g004/repro/week-focus.cjs`）：

1. **周频按日休整多加一周**：每周两次、近 6 周达标 + 本周一/周三各打卡一次，卡片显示「8 周 · 昨日休整已接续」而 toast 为「连击 7 周」——`currentStreakWithResilience` 的「昨日休整」以**日**为单位，对以**周**结算的配额型周频不适用，两次打卡之间的空白日（周二）被当作断卡后的休整日又多续了一周。修复：`src/pages/today/TodayHabitSections.tsx` 在计算卡片连胜时，周频习惯关闭 gentle-decay 休整（`enableGentleDecay && habit.frequency.type !== 'weekly'`）。**不改** `currentStreak`/`currentStreakWithResilience` 核心算法与其 oracle 回归测试——休整机制对日频仍然成立。
2. **嵌套确认框 Shift+Tab 逃逸**：丢弃确认弹窗自身打开时焦点落在面板容器（不是任何可聚焦子项），此时 Shift+Tab 原判断 `active === first || !inside`——`active` 是面板本身，既非 first 也在面板内（inside=true），两个条件都不命中，焦点未被圈回末项而逃逸到父层。修复：`src/components/useDialogA11y.ts` Shift+Tab 分支增加 `active === panel` 条件。

涉及文件：`src/pages/today/TodayHabitSections.tsx`、`src/components/useDialogA11y.ts`；测试：`src/pages/Today.drop.test.tsx`（周频两次空白日不多加一周）、`src/components/useDialogA11y.test.tsx`（焦点在面板上 Shift+Tab 圈回末项）。

## 变更履历

- 2026-12-13 created (devin)

## 维护者决定

2026-12-14，维护者 LeeCM 在 Orca 任务 6（e48 提问、e50 原答）明确决定「保留全部八项设计」。由组长转达，按原决定登记 D-20261213-001 至 008 为 approved。实机体验另行验收。
