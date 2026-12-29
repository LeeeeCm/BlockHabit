---
id: D-20261209-001
date: 2026-12-09
title: 量化习惯连胜按当日达标计算
status: approved
owner: codex
surface: [today, stats, build]
axioms: [A6, A7]
files: [src/logic/checkInIndex.ts, src/logic/streak.ts, src/store/appStore.ts, src/types.ts, src/storage/adapter.ts, src/sync/merge.ts]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

Q-01 决定量化习惯须当天达标才计入连胜。现有连胜把部分进度当作完整一天，可能提前发放里程碑修复积木，造成数字和完成态不一致。

## 设计决定

按有效记录累计当日数值，达到当前目标才计入连胜；周频按达标日计数，保持原有未完成本周不立即中断、自定义休息日及韧性规则。显式补签保留连胜但不虚构数值。累计值回落、再达标或撤销重打不重复领取同一习惯同一天的修复积木里程碑；建筑均完成时亦适用。保持既有样式与文案，遵守设计公理 A6 与 A7。

## 取舍与被否方案

历史无标记的无数值记录无法区分补签与普通记录，不推测其来源；因此不能自动恢复此类历史补签的量化连胜。同步合并保留明确标记与墓碑。

## 影响面

今日与统计连胜、奖励积木、补签、存档及同步。历史量化连胜可能下降。

## 验收标准

部分进度、跨线、回落重跨、撤销重打、建筑完工、周频、自定义、韧性、补签及存档同步均有回归；五项门禁通过，提交人类审核。

## 变更履历

- 2026-12-09 created (codex)
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
