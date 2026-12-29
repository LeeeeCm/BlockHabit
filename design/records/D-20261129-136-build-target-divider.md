---
id: D-20261129-136
date: 2026-11-29
title: 建造目标与图鉴查看解耦，桌面底栏补分割线
status: approved
owner: Claude Code
surface: [today, build, gallery, global]
axioms: [A4, A6]
files: [src/logic/blueprint.ts, src/logic/blueprint.test.ts, src/store/appStore.ts, src/store/buildTarget.test.ts, src/pages/Today.tsx, src/app/TraySync.tsx, src/components/MonthlyPosterModal.tsx, src/components/GalleryDialog.tsx, src/components/GalleryDialog.test.tsx, src/components/ui-base.css, design/SURFACES.md]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

用户反馈：在建造页图鉴中选择一座**已经建成**的蓝图后：

1. 今日页不再显示新的、尚未完成的在建蓝图；
2. 打卡不再给新的在建蓝图加积木；
3. 新建蓝图画满后也不会自动顺延到下一座；
4. 还伴随卡顿。

代码事实：`activeBlueprintId` 同时承担“图鉴当前查看的建筑”和“打卡落块目标”两个语义。`chooseBlueprint` 允许 `canSelectBlueprint` 为真的已完成蓝图，于是 `checkIn` / `checkInDay` 把积木落到已完成蓝图（`nextSlot` 为 null），今日页也按已完成蓝图显示进度；完成后没有目标顺延。

另外，桌面底部 `.tabbar` 只有内容，没有与主页面之间的分割线；标题栏有 `1px --line` 下边线，视觉边界不一致。

## 设计决定

- 新增纯函数 `currentBuildBlueprintId(completed)`：始终返回 `blueprintOrder` 中第一座未完成建筑；全部完成时回退到最后一座（由 `allBlueprintsDone` 提示）。
- `activeBlueprintId` 保留“图鉴查看 / 建造页展示”语义；打卡、全勤领块、今日页进度、托盘 tooltip、月度画报与图鉴“建造中”标记统一改用 `currentBuildBlueprintId`。
- `checkIn` / `checkInDay` 只向当前目标落块；如果 `activeBlueprintId` 正好就是该目标且本次完成，则把 `activeBlueprintId` 顺延到下一座；如果用户正在查看已完成建筑，则不被打卡强行切走。
- 图鉴仍允许查看已完成建筑（卡片 + 档案入口不删）；“建造中”标记与状态行改为跟随施工目标，而不是查看目标。
- 桌面 `.tabbar` 增加 `border-top: 1px solid var(--line)`，与标题栏下边线同一条视觉语法；移动端 `BottomTabBar` 已有 `0.5px` 顶边，不再改。
- 不新增颜色、圆角、字号；不引入新状态字段，不升级 schema。

## 取舍与被否方案

- **否掉禁止选择已完成蓝图**：会失去图鉴查看已完成建筑的能力；档案入口也不能替代 3D 展示。
- **否掉在 `chooseBlueprint` 里把已完成 id 改成第一未完成**：用户点的是已完成卡，却切到另一座，操作反馈错误。
- **否掉每次打卡后无条件把 `activeBlueprintId` 设为目标**：会把正在查看已完成建筑的用户强行拉走；只在“查看的正是施工目标且它完成了”时顺延。
- **否掉给底栏加阴影**：A4 禁止阴影堆叠；1px `--line` 已足够表达边界。

## 影响面

- 数据：零 schema 变更；`activeBlueprintId` 的持久化值仍是查看目标。
- 交互：已完成蓝图可继续查看；打卡落块始终进入第一座未完成建筑；目标完成后自动顺延。
- 视觉：桌面底栏多一条 1px 分割线；图鉴“建造中”标记可能落在不同卡片（正确的施工目标）。

## 验收标准

1. 图鉴选择已完成建筑后，今日页显示第一座未完成建筑，打卡积木落到该建筑。
2. 施工目标画满后，下一次打卡/全勤落块进入下一座；若当前查看的就是该目标，查看目标也顺延。
3. 图鉴可继续查看已完成建筑，档案入口可用；看已完成建筑不会被打卡强行切走。
4. 桌面底栏与主页面之间有 1px `--line` 分割线，四主题可见。
5. `npx tsc --noEmit`、`npm test`、`npm run design:check`、Prettier 通过。

## 变更履历

- 2026-11-29 created (Claude Code)：按用户反馈提出；status=proposed，等待人工审核。
- 2026-11-30 implemented (Claude Code)：施工目标改用 `currentBuildBlueprintId`，Today/Tray/Poster/图鉴统一；打卡与全勤落块按目标，目标完成后顺延；桌面底栏加 1px 分割线。`tsc`、1375 项测试、`design:check`、Prettier 通过，桌面版已重建。
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
