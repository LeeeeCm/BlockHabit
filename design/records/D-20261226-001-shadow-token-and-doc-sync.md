---
id: D-20261226-001
date: 2026-12-26
title: 清理 UI 硬编码 rgba 阴影技术债、补守卫测试并同步设计规范漂移
status: proposed
owner: Antigravity
surface: [global, today, build, stats, settings, tray, mobile]
axioms: [A1, A4]
files: [src/components/ui-overlay.css, src/components/ui-drop.css, src/components/ui-cards.css, src/components/ui-misc.css, src/components/BottomSheet.tsx, src/components/MonthlyPosterModal.tsx, src/pages/Build.tsx, packages/ui/src/GuideTip.tsx, src/theme.css, src/theme.test.ts, src/components/GuideTip.test.tsx, design/TOKENS.md, design/SURFACES.md, design/VOICE.md, docs/release/updater-and-keyring-assessment.md]
supersedes: []
reviewer: pending
---

## 背景与问题

1. `design/TOKENS.md` §8 长期登记了一项历史技术债：UI 层存在 12 处硬编码 `rgba(0, 0, 0, .x)` 的 `box-shadow`（弹窗、落块弹窗、toast、拍立得、月度画报预览、托盘菜单、读砖气泡、下拉菜单、移动端 BottomSheet、建造页旋转控件、以及组件库 `GuideTip`），在燕麦/雾灰主题下未随主题底色色相自适应，且缺少源码守卫测试防止回流。
2. `design/SURFACES.md`、`design/VOICE.md`、`src/theme.css` 末行注释以及 `docs/release/updater-and-keyring-assessment.md` 的历史清单存在滞后描述（如设置页仍写 4 组且称桌宠未合入、WebDAV 预设旧段未标注取代、`VOICE.md` §5 未标明源码违规已清零）。

## 设计决定

1. **阴影令牌化（零新令牌、零新透明度档位）**：
   - 将全部 12 处 UI 硬编码 `rgba(0, 0, 0, .x)` 阴影统一改为基于既有 `--overlay` 令牌的 `color-mix(in srgb, var(--overlay) P%, transparent)`，严格复用 `TOKENS.md` §6 已有透明度档位（`18% / 35% / 45% / 55%`）：
     - 原 `0.20 / 0.22` → `55%`（`.dialog` 主阴影、`.toast`、`.drop-modal`、`.tray-menu-card`、月度画报预览；纸白下等效 alpha ≈ 0.209，燕麦/雾灰随暖褐/冷蓝灰自适应，墨黑为纯黑投影且不发白光）；
     - 原 `0.16 / 0.18` → `45%`（`.polaroid-face`、`.brick-inspect-popover`、`BottomSheet`；纸白下等效 alpha ≈ 0.171）；
     - 原 `0.12` → `35%`（`.select-menu-clip`；纸白下等效 alpha ≈ 0.133）；
     - 原 `0.06` → `18%`（`.dialog` 次阴影、建造页旋转控件、`packages/ui/src/GuideTip.tsx`；纸白下等效 alpha ≈ 0.068）。
   - 保持所有阴影模糊半径与扩散距离不变（托盘卡片仍为 `0 2px 8px`，远小于 22px 透明窗口留白）。
   - 保留 4 处非 UI 阴影的技术合法用法：`src/theme.css` 的 `--overlay` 定义、`src/render/isoCube.ts` 的透明渐变终点、`src/components/PolaroidModal.tsx` 实体相纸幽灵色。
2. **源码守卫测试**：
   - 在 `src/theme.test.ts` 新增源码扫描用例，阻止 `src/components/ui*.css`、`src/mobile.css`、`src/` 下非测试 TSX 及 `packages/ui/src/` 下非测试 TSX 再次出现硬编码 `rgba(0, 0, 0, ...)` 的 `box-shadow` / `boxShadow`。
3. **设计规范与台账文档校准（不删除任何历史章节与表格行）**：
   - `design/TOKENS.md`：更新 §6 与 §8 阴影基线说明，标记 12 处硬编码技术债已收口。
   - `design/SURFACES.md`：同步 §6 设置页现行 5 组与桌宠分组、在 §5.3 补充被 `D-20261126-114` 取代说明、去除已获批条目的「待审」字样。
   - `design/VOICE.md`：在 §5 违规清单顶部追加复核收口补注，原表全文保留。
   - `src/theme.css`：更新末行已过时的桌宠注释（不增删任何令牌）。
   - `docs/release/updater-and-keyring-assessment.md`：同步 §3.7 / §5 中已在 §8 落地的复选框，仍未实施的 Windows Authenticode 证书保持未勾选。

## 取舍与被否方案

- **否掉用 `color-mix(in srgb, var(--ink) N%, transparent)` 替换大阴影**：墨黑主题 `--ink` 为 `#fafafa`，在 16%–22% 浓度下会变成浅灰外发光，违背 `ART.md` 与 `AESTHETIC.md` 暗色分层原则；改用 `--overlay` 可在四套主题下都保持暗色投影（且燕麦、雾灰自带暖褐/冷灰调）。
- **否掉新增 `--shadow-*` 令牌**：新增颜色或阴影令牌档位会扩大主题矩阵与组件库白名单；`--overlay` 已在四套主题与 `packages/ui/projectUiStyles.mjs` 的 `SHARED_COLOR_TOKENS` 中就绪，复用现有令牌零成本且零侵入。
- **否掉删除 `SURFACES.md` / `VOICE.md` 历史章节**：严格遵守 `design/README.md` §5 不可删规则，全部采用补注方式保留历史轨迹。

## 影响面

- 样式与组件：4 个 `ui-*.css`、3 个应用组件（`BottomSheet.tsx`、`MonthlyPosterModal.tsx`、`Build.tsx`）、1 个独立组件库组件（`packages/ui/src/GuideTip.tsx`）、`src/theme.css` 注释。
- 测试：`src/theme.test.ts` 新增 1 个硬编码阴影守卫用例。
- 文档：`design/TOKENS.md`、`design/SURFACES.md`、`design/VOICE.md`、`docs/release/updater-and-keyring-assessment.md`。

## 验收标准

1. `npx vitest run src/theme.test.ts` 先失败复现 12 处硬编码阴影，替换后转绿。
2. `packages/ui/test/build.test.mjs` 与 `npm run ui:build` 通过，生成 CSS 无硬编码 `rgba(0, 0, 0, ...)` 阴影。
3. 仓库五项门禁（`npx tsc --noEmit`、`npm test`、`npm run design:check`、`npm run format:check`、`npm run check:versions`）及 `npm run lint`、`npx tsc -p tsconfig.node.json --noEmit`、`npm run build` 全部通过。

## 变更履历

- 2026-12-26 created (Antigravity)：按维护者清理设计规范漂移与小技术债的要求建立设计记录（先记录后改代码）。
- 2026-12-26 同步更新 `src/components/GuideTip.test.tsx` 的阴影契约断言以匹配新令牌值。
