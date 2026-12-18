---
id: D-20261213-002
date: 2026-12-13
title: 今日首屏精简：移除重复简报与专注入口条，习惯卡管理动作收进「更多」菜单，卡片去重复说明，桌面底栏改横排，首启空态前置主动作
status: approved
owner: devin
surface: [today, global]
axioms: [A2, A4, A6]
files: [src/pages/Today.tsx, src/pages/today/TodayHabitSections.tsx, src/pages/today/TodayEmptyState.tsx, src/pages/today/TodayCategoryFilter.tsx, src/components/HabitRow.tsx, src/components/habitrow/HabitRowHeader.tsx, src/components/habitrow/HabitCounterSection.tsx, src/components/habitrow/HabitCardMenu.tsx, src/components/Icons.tsx, src/components/ui-cards.css, src/components/ui-base.css, src/i18n/types.ts, src/i18n/locales/zh/today.ts, src/i18n/locales/en/today.ts]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

G-003 实测（8 个习惯、4 个分类）：首排卡片从约 415 px 才开始。最小窗口 900×600 的滚动区在 518 px 结束，卡内专注按钮从 531 px、加减量按钮从 565 px 开始，首排不可操作；默认 1100×760 也只完整露出一排。重复信息：

- 今日简报再次报数（「今天 8 件」= 顶栏 `0 / 8`）、再次报建筑进度（= 顶栏蓝图胶囊），问候语不承载信息；「开始第一个」只是滚到第一张卡，而第一张卡就在眼前。
- 专注入口条与专注卡自身的「专注 (25 分钟)」按钮是同一动作。
- 卡片：四个常驻管理按钮（置顶/编辑/归档/删除）占据右上角且与打卡无关；底部「点击完成打卡」在每张卡重复；元信息重复（时段 = 分组标题；专注时长 = 开始按钮；量化目标 = 进度数值；「瞬时打卡」= 默认）。
- 桌面底栏为图标在上、文字在下的竖排，约 80 px 高。
- 首启空态有三段说明与五个模板，中央「新建习惯」在最小窗口首屏之下。

## 设计决定

1. **今日页结构**：页头（日期 + 蓝图胶囊 + 完成数 + 新建，不变）→ 分类胶囊（有分类时）→ 全勤卡 / 回声 / 提醒横幅 / 晚间提醒授权（均保持条件出现）→ 习惯分组。移除今日简报卡与专注入口条（D-20261110-052 简报、D-20261110-064 入口条在今日页的部分由本记录取代；`timerStore`、摆件与专注卡自身的开始入口不变）。滚动容器内距 `24px … 80px` 改为 `16px … 32px`（取 TOKENS §5 偶数档）。分类胶囊行外距改为 `0 0 12px`。
2. **时段标题**：只有一个非空分组且它是「任意时段」时不显示标题；多个分组时照旧。
3. **习惯卡**：
   - 右上角只保留一个「更多」按钮（新增 `IconMore` 三点图标，与现有 `Svg` 线宽一致），桌面 28×28、移动端 44×44，`--ink-2`，悬停 `ink 7%` 底（同 `.icon-btn`）。点击打开卡内菜单 `HabitCardMenu`：置顶/取消置顶、编辑、归档、删除（删除项文字 `--danger`，仍走现有确认框）。菜单 `role="menu"`，项 `role="menuitem"`；↑↓/Home/End 移动，Enter/空格执行，Esc 或点外部关闭并把焦点还给「更多」按钮，Tab 关闭。外观：`--surface` 底、`1px --line`、`--r-sm`、内距 4px、项高 32px（移动端 44px）、`--fs-body`；阴影复用 `SelectMenu` 列表已有的单层阴影，不新增档位；入场 `opacity 0→1 + scale .96→1`，`--dur-sm` / `--ease-out`，原点右上；减少动态效果下直接出现。
   - 置顶状态以名称前一个 14px `IconPin`（实心、`--ink-2`）表达，不再用 accent（顺带收回 TOKENS §7「置顶 ⛔ 越界」）。
   - 元信息行只保留有信息量的项：`#分类`、非「每天」的频次、温和风化/休整接续/今日免战、连续天数（`t.stats.currentStreak`，>0 时）。不再显示时段、专注时长、量化目标、「瞬时打卡」。
   - 移除卡片底栏（「点击完成打卡」「已完成」徽章与连续天数）：完成态由状态勾表达，撤销入口为状态按钮（行为与提示不变）；连续天数移入元信息行。
   - 量化卡：`0 / 2000 ml` 数值与 `−250 / +250` 步进按钮同一行（数值左、按钮右），进度条在下方，6px 高不变。
   - `.habit-card` 去掉 `min-height: 172px`（同排卡片由网格拉齐），内距 `15px 15px 14px` 不变。
4. **桌面底栏**：`.tabbar` 按钮改为图标与文字横排（`gap: 6px`、`padding: 7px 0`），`.tabbar` 内距 `8px 14px 10px`；黑色胶囊选中态、1px 顶边线、`--r-md` 不变。移动端 `BottomTabBar` 不变。
5. **首启空态**：图标块 → 标题 → 一句说明 → 主按钮「新建习惯」→ 模板胶囊 →「看看建造页」次按钮。移除三步说明列表；图标块底色由 `accent 14%` 改为 `ink 4%`、图标 `--ink`（收回 TOKENS §7 空态越界）。说明文案改为不再指向右上角：
   - zh：`每完成一个习惯，就为「{bp}」落下一块积木。`
   - en：`Each completed habit drops a block onto "{bp}".`
   不再使用的 `emptyHint`、`onboardingStep1–3Title/Body` 键从 schema 与 zh/en 移除。

## 取舍与被否方案

- 否：把问候语并入页头。页头已有日期，问候不承载决策信息。
- 否：管理按钮悬停才显示。触屏与键盘用户无法发现，且悬停出现会造成卡片内容跳动；单一「更多」按钮常驻、低对比是更稳的折中。
- 否：保留「开始第一个」。首屏已能看到第一张卡，滚动定位没有收益；提醒跳转仍用 `focusHabitCard`。
- 否：缩小卡片字号换密度。字号阶梯不动，密度来自删重复内容。

## 影响面

- 代码：见 `files`；删除 `src/components/TodayBrief.tsx`、`src/pages/today/TodayFocusEntry.tsx`、`src/components/habitrow/HabitRowFooter.tsx`（随功能移除；`src/logic/todayBrief.ts` 若不再被引用一并移除，其单测随之移除并在 DONE.md 说明）。
- 文案：新增 `today.emptyHintShort`、`today.moreActions`；移除上述旧键。
- 测试：卡片菜单键盘与焦点、归档/删除/置顶经菜单可达、元信息去重、首屏几何（浏览器实测）。
- 规范：SURFACES §1 追加本记录条目（原「右上角动作组固定为置顶/编辑/归档/删除」与「专注入口」条目标注为由本记录取代，原文保留）。
- 人工走查：今日页四主题 × 中英 × 900×600 / 1100×760 / 大窗口 / 移动端。

## 验收标准

- 同一 8 习惯样本：900×600 首排卡片（含专注开始按钮与量化步进按钮）完整可见可操作；1100×760 两排常规卡完整可见。
- 卡片菜单：键盘可打开、移动、执行、Esc 关闭且焦点返回；删除仍需确认；归档后卡片离开列表。
- 首启空态在 900×600 首屏内看到「新建习惯」按钮。
- 五项门禁通过；`themeTypography` / `themeMotion` / `dialogA11y` 守卫测试通过。

## 补充澄清（2026-12-13 二轮）

- **焦点归还**：从卡片「更多」菜单进入编辑对话框后，Esc/关闭必须把焦点还给触发菜单的按钮（对话框 initialFocus 指向名称输入框，关闭时回到 opener）。
- **提醒焦点与分类过滤**：打卡后滚动聚焦的提醒若被当前分类过滤排除，先清除分类过滤再聚焦；focusHabitCard 对同一卡片的重触发取消上一次未决的滚动定时器。

## 变更履历

- 2026-12-13 created (devin)
- 2026-12-13 补充澄清：焦点归还与过滤下提醒聚焦 (devin)

## 补充澄清（2026-12-13，devin）

- 卡片菜单浮层阴影不用硬编码 rgba：以 `color-mix(in srgb, var(--ink) 4%, transparent)` 表达，与卡片单层阴影同一语汇，不新增阴影档位。
- 菜单打开方向：下方空间不足（按钮下沿到容器底部放不下菜单高度）且上方更宽时向上展开，`transform-origin` 随之换为 bottom right。
- 焦点保持：菜单打开时 `focus({ preventScroll: true })` 落到第一项；执行动作后先把焦点还给「更多」按钮再打开后续对话框；Tab 保持自然焦点顺序（关闭菜单）；卡片打卡/撤销等操作不得抢走用户当前焦点。

## 变更履历（续）

- 2026-12-13 补充澄清：浮层阴影令牌化、菜单向上展开、焦点保持 (devin)

## 维护者决定

2026-12-14，维护者 LeeCM 在 Orca 任务 6（e48 提问、e50 原答）明确决定「保留全部八项设计」。由组长转达，按原决定登记 D-20261213-001 至 008 为 approved。实机体验另行验收。
