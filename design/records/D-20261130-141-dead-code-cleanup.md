---
id: D-20261130-141
date: 2026-11-30
title: 低优先级清理：死代码、死 CSS、死 i18n 与测试盲区
status: approved
owner: Claude Code
surface: [global]
axioms: [A2, A4]
files: [src/logic/blueprint.ts, src/logic/checkin.ts, src/audio/sound.ts, src/logic/showcaseState.ts, src/platform/petWindow.ts, src/storage/archive.ts, src/components/Icons.tsx, src/components/ui-misc.css, src/components/ui-cards.css, src/components/ui-overlay.css, src/sync/providers.ts, src/i18n/types.ts, src/i18n/locales/zh.ts, src/i18n/locales/en/common.ts, src/i18n/locales/en/today.ts, src/i18n/locales/en/build.ts, src/i18n/locales/en/webdav.ts, src/i18n/locales/en/focusCompanion.ts, src/i18n/index.test.ts, src/logic/userScenarios.test.ts, src/store/persistence.loadfail.test.ts, src/store/persistence.upgrade.test.ts, src/store/appStore.test.ts, src/logic/streak.test.ts, package.json, package-lock.json, design/TOKENS.md]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

全仓审查剩余的低优先级问题：死导出/死图标、死 CSS、死 i18n 键与测试盲区。它们不影响当前界面，但会增加维护噪音、让后续搜索误判入口，并让部分回归测试“看起来绿但没测到”。

已确认的典型项：

- `blueprintProgress` / `validPlacedBlocks` / `BlueprintProgress`、`canUndoCheckIn`、`getMasterVolume`、`findPlacementAcrossSandboxes`、`PET_LABEL`、`ARCHIVE_BUILDING_PX` 无任何调用；
- 4 个图标（`IconCancel` / `IconDayCheck` / `IconExpand` / `IconMiniWidget`）无 JSX 引用；
- `.time-stepper` 整块、`.gallery-section-head/-heading/-title/-count`、`@keyframes slideUp`、`.dialog-actions` 无 className 使用；
- ~21 个 i18n 键无生产调用，`providers.ts` 的 `nameKey/hintKey` 指向不存在的路径；
- `userScenarios` 展台回滚用例只写 legacy 镜像，断言恒真；persistence 测试等待短于 150ms 防抖；appStore 测试依赖执行顺序；streak 无墓碑过滤测试；TOKENS 字体说明与 package.json/main.tsx 相反。

## 设计决定

- 删除上述无引用导出/图标/函数与死 CSS；保留 AGENTS §2 要求的历史数据（`generatorsV4.ts`、`palette.ts`、`contentPackKit.ts`）与测试工具 `archiveTestUtils.ts`。
- 删除无引用的 i18n 键（`common.dateHeader`、`today.timerDoneNotify`、`build.ambient*`、`settings.webdav.provider*`、`focusCompanion` 的 8 个旧面板键），同步 zh/en/types；`providers.ts` 删除失效的 `nameKey/hintKey` 字段。
- 测试修正：展台回滚用例补 `showcaseSandboxes`；persistence 等待覆盖 150ms 防抖；appStore 重置 `repairBrickMonth`；streak 增加墓碑过滤用例。
- `TOKENS.md` 字体表按当前 `main.tsx`（Rubik latin/ext 8 个 CSS、MiSans Medium/Bold）与 package.json 更新。
- 移除未使用的 `sharp` devDependency 及 package-lock 中对应的 `@img/sharp-*` 平台包；不新增依赖。
- 不合并重复的 Tauri 运行时判断/下载/手势实现（跨层重构，另立记录）。

## 取舍与被否方案

- **否掉删除历史蓝图生成器/调色板/内容包脚手架**：AGENTS §2 明确保护建筑数据与历史记录。
- **否掉为了删死代码而改 `tsconfig`/校验脚本**：不绕过门禁。
- **否掉删除 `.time-stepper` 时顺手改时间控件的样式**：死代码清理零视觉变化，时间控件已迁到 `.tw-*`。
- **否掉保留 `sharp`**：全仓无引用，且会拖入整套平台原生包；已在 package.json / lockfile 一并删除。

## 影响面

- 代码：仅删除无引用项；运行路径、视觉、数据、同步均不变。
- 测试：更严格；不会通过放宽断言变绿。
- 文档：TOKENS 字体节与现状一致。

## 验收标准

1. `git grep` 确认删除项无引用；`npx tsc --noEmit` 通过。
2. `npm test` 全绿；展台回滚、persistence 防抖、appStore 独立运行、streak 墓碑用例有效。
3. `npm run design:check`、Prettier 通过。
4. 四主题页面截图与清理前无可见差异（死 CSS 无引用）。

## 变更履历

- 2026-11-30 created (Claude Code)：按用户「继续修剩余问题」实施；status=proposed，等待人工审核。
- 2026-11-30 implemented (Claude Code)：死导出/图标/函数、死 CSS、死 i18n 与测试盲区已清理；`sharp` 及 lockfile 中的 `@img/sharp-*` 已移除；TOKENS 字体表校准。`tsc`、1378 项测试、`design:check`、Prettier 通过，桌面版已重建。
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
