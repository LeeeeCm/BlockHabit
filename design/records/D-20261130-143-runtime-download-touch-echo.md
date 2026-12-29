---
id: D-20261130-143
date: 2026-11-30
title: 低优先级架构清理：Tauri 判定、下载、触摸手势与回声去重
status: approved
owner: Claude Code
surface: [global]
axioms: [A2, A5]
files: [src/platform/runtime.ts, src/app/inTauri.ts, src/platform/http.ts, src/platform/credentials.ts, src/platform/updater.ts, src/platform/globalShortcut.ts, src/platform/petWindow.ts, src/platform/notify.ts, src/platform/detect.ts, src/platform/diagnostics.ts, src/platform/download.ts, src/pet/PetWindow.tsx, src/components/ArchiveDataPanel.tsx, src/components/SettingsDialog.tsx, src/components/TrayMenu.tsx, src/components/YearbookModal.tsx, src/components/MonthlyPosterModal.tsx, src/components/PolaroidModal.tsx, src/components/EchoCapsule.tsx, src/pages/Stats.tsx, src/pages/today/TodayEchoCapsule.tsx, src/pages/stats/StatsEchoCapsule.tsx, src/storage/backups.ts, src/storage/index.ts, src/storage/archive.ts, src/render/touchGesture.ts, src/render/showcase/touch.ts, src/render/buildscene/cameraGesture.ts, src/render/BuildScene.tsx, src/render/ShowcaseScene.tsx, src/logic/echo.ts, src/logic/echo.test.ts, src/pages/Today.tsx, src/main.tsx, src/components/HabitDialog.tsx, design/SURFACES.md]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

D-141 清理死代码后，剩余的低优先级工程债集中在重复实现：

- `__TAURI_INTERNALS__` 判定散落在 13+ 个文件（platform / storage / 组件 / main），语义调整要改多处；
- Blob/objectURL 下载在 8+ 处各写一份，且回收时机分叉（立即 revoke vs 延迟 1s）；
- 建造页与展台的 `beginSingleTouch` / `beginMultiTouch` / 单指拖动状态机逐字段重复；
- Today 与 Stats 各写一份回声选取与距今天数公式；
- `plusMinutes` 只在本文件使用却导出。

## 设计决定

- 新增 `src/platform/runtime.ts`：`isTauriRuntime()`（调用时判断）+ `inTauri` 启动常量；所有生产文件改为唯一入口，`app/inTauri.ts` 与 `platform/http.ts` 保留兼容 re-export。
- 新增 `src/platform/download.ts`：`downloadBlob(filename, blob, revokeDelay=1000)` 与 `downloadDataUrl`；统一延迟回收 objectURL（修复 Firefox/Safari 立即 revoke 取消下载），调用方保留自己的 toast/错误处理。
- 触摸状态机迁入 `render/touchGesture.ts`，`showcase/touch.ts` 变成 re-export，建造页与展台共用同一实现；`beginMultiTouch` 统一为 `(p1, p2, prev)`。
- 新增 `logic/echo.ts`：`pickEchoEntry` / `echoDaysAgo`，Today 与 Stats 共用，消除两处日期公式漂移；`EchoCapsule` 共用展示组件，两个页面只保留薄包装。
- `plusMinutes` 去掉 `export`（仍在本文件内使用）。
- 不改变任何视觉、动效参数、数据字段或同步语义。

## 取舍与被否方案

- **否掉把 `isTauriRuntime` 做成模块级常量**：测试与多窗口会在运行时改变 `__TAURI_INTERNALS__`；保留函数调用时判断，另给 `inTauri` 启动常量。
- **否掉下载 helper 立即 revoke**：浏览器兼容性风险；统一延迟 1s。
- **否掉合并 `checkIn`/`checkInDay` 的落成逻辑**：两者事务边界不同（打卡事实 vs 全勤 claim），本轮只做纯重复工具；落成逻辑去重另立记录。
- **否掉删除 `showcase/touch.ts`**：保留展台侧稳定导入路径，避免大范围改 import。

## 影响面

- 代码：仅重复实现收口；运行路径、视觉、数据、同步不变。
- 测试：runtime/touch/download 复用既有测试；新增 echo helper 用例；下载延迟回收由现有导出测试覆盖。

## 验收标准

1. 生产代码不再出现裸 `__TAURI_INTERNALS__` 判定；浏览器/桌面分支行为不变。
2. 所有 Blob/dataURL 下载走统一 helper，objectURL 延迟回收；导出/诊断/档案下载仍工作。
3. 建造页与展台触摸手势共用同一状态机，双指缩放/单指平移行为不变。
4. Today/Stats 回声条目一致；`echo` helper 单测通过。
5. `npx tsc --noEmit`、`npm test`、`npm run design:check`、Prettier 通过。

## 变更履历

- 2026-11-30 created (Claude Code)：按“继续完成剩余任务”实施；status=proposed，等待人工审核。
- 2026-11-30 implemented (Claude Code)：Tauri 判定、下载、触摸状态机与回声选取已收口；新增 `runtime.ts` / `download.ts` / `echo.ts` 与测试。`tsc`、1380 项测试、`design:check`、Prettier 通过，桌面版已重建。
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
