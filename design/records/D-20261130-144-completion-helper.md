---
id: D-20261130-144
date: 2026-11-30
title: 落成结算去重：checkIn 与 checkInDay 共用 applyCompletionBlock
status: approved
owner: Claude Code
surface: [global]
axioms: [A6]
files: [src/store/appStoreHelpers.ts, src/store/appStore.ts, src/logic/builds.capacity.test.ts, design/SURFACES.md]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

`checkIn` 与 `checkInDay` 各自复制了一份「追加积木 → 判断完成 → 追加 completed → +1 修复砖 → 自动上展台」逻辑。D-20261128-133 修 `checkInDay` 的 `Math.min(2, …)` 时就是因为两处漂移；如果后续再改落成奖励/完成判定，很容易只改一边。

`builds.capacity.test.ts` 还重复了 `builds.test.ts` 的 `buildsMatchFacts` / `removeBlocksAndCompact` 用例，行为变更要改两处。

## 设计决定

- 新增 `applyCompletionBlock`（`store/appStoreHelpers.ts`）：接收 builds、completed、repair、目标蓝图、总块数与新块，返回新的 builds / completed / repair / complete；完成奖励统一用 `REPAIR_MAX`。
- `checkIn` / `checkInDay` 只负责构造块（habit/day 来源、bonus、时间戳）与展台自动落位，落成结算交给同一 helper。
- 保留两者的事务差异：checkIn 写 checkIns，checkInDay 写 dayClaims；不强行合并。
- `builds.capacity.test.ts` 只保留容量钳制用例；`buildsMatchFacts` / `removeBlocksAndCompact` 的重复用例删除，保留 `builds.test.ts` 的版本。

## 取舍与被否方案

- **否掉完全合并 checkIn/checkInDay**：一个写打卡事实、一个写全勤 claim，合并会制造新的条件分支。
- **否掉把展台自动落位也放进 helper**：展台状态在 store 闭包里，helper 保持纯函数更易测；落位逻辑仍两处但短且已有测试。
- **否掉删除整个 capacity 测试文件**：容量钳制是 A8 独有回归，保留。

## 影响面

- 代码：落成结算单点化；checkIn/checkInDay 行为不变。
- 测试：删除 5 个重复用例；落成/容量/目标顺延用例仍覆盖。
- 数据/视觉：零改动。

## 验收标准

1. 打卡落成与全勤落成都只经 `applyCompletionBlock`，修复砖上限为 `REPAIR_MAX`。
2. 目标顺延、自动上展台、checkInDay 全勤块行为不变。
3. `npx tsc --noEmit`、`npm test`、`npm run design:check`、Prettier 通过。

## 变更履历

- 2026-11-30 created (Claude Code)：按“继续修剩余”实施；status=proposed，等待人工审核。
- 2026-11-30 implemented (Claude Code)：`applyCompletionBlock` 落地，checkIn/checkInDay 共用；删除 capacity 测试中的 5 个重复用例。`tsc`、1375 项测试、`design:check`、Prettier 通过，桌面版已重建。
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
