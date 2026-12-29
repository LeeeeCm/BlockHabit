---
id: D-20261130-142
date: 2026-11-30
title: 读档失败/需升级挂起后，导入备份必须恢复持久化并立即落盘
status: approved
owner: Claude Code
surface: [settings]
axioms: [A6, A7]
files: [src/store/persistence.ts, src/store/appStore.ts, src/store/persistence.import-recover.test.ts, design/SURFACES.md]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

`initPersistence` 在读档失败（IO/权限/占用）或存档来自更高版本时挂起持久化：不安装订阅、`flushNowImpl` 为空。此时用户在设置页导入一份合法备份：

- `importData` 校验成功、`set` 进内存、`requestFlushNow()` 是空操作，返回 `true`；
- UI 提示“导入成功”，但导入结果从未写盘；
- 重启后仍读回原来的坏档/高版本档，用户数据丢失且误以为已恢复。

这是审查遗留的中优先级边界，不是正常启动路径。

## 设计决定

- `initPersistence` 在挂起分支注入一个恢复函数；把原有保存管线抽成 `startSaving(initialState?, refreshAllowance?)`。
- 新增 `resumePersistenceAfterImport()`：导入成功后安装订阅、恢复 `flushNowImpl`，并把**当前 store 状态**立即写一次（不依赖导入前的订阅）。
- `importData` 成功时清除 `loadFailed`/`needsUpgrade`/`saveError`，调用恢复函数，再 `requestFlushNow()`。
- 恢复时不再执行 `refreshRepairAllowance()`，避免导入语义被月初补砖改变；只保存导入内容。
- 正常启动路径行为不变；没有挂起时恢复函数为空操作。

## 取舍与被否方案

- **否掉重启应用让用户再导入一次**：导入已提示成功，重启丢失是数据诚实问题。
- **否掉在挂起时直接订阅所有变更**：会重新引入“空态覆盖真实存档”的风险；只在显式导入成功后恢复。
- **否掉把导入写入另一个文件**：用户预期导入就是当前存档恢复，另存文件会让下一次启动仍然读坏档。

## 影响面

- 代码：持久化保存管线抽成内层函数；新增恢复入口；`importData` 调用。
- 数据：导入成功后立即写盘；失败仍返回 false，不恢复。
- 正常启动/同步/视觉：零变化。

## 验收标准

1. 模拟读档失败 → `initPersistence` 挂起 → `importData` 合法备份返回 true → `save` 被调用一次且内容为导入后的习惯。
2. 导入非法 JSON 不恢复订阅、不写盘。
3. 正常启动仍按 150ms 防抖保存；`persistence.loadfail`/`upgrade` 零写入用例保持通过。
4. `npx tsc --noEmit`、`npm test`、`npm run design:check`、Prettier 通过。

## 变更履历

- 2026-11-30 created (Claude Code)：按“继续完成剩余任务”实施；status=proposed，等待人工审核。
- 2026-11-30 implemented (Claude Code)：保存管线抽为 `startSaving`，挂起分支注入恢复函数；`importData` 成功后恢复订阅并立即落盘，新增 `persistence.import-recover` 用例。`tsc`、1378 项测试、`design:check`、Prettier 通过，桌面版已重建。
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
