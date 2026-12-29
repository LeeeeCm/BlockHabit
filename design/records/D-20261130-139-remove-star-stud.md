---
id: D-20261130-139
date: 2026-11-30
title: 移除星标积木的黄色凸点，所有积木统一无特殊标记
status: approved
owner: Claude Code
surface: [build, showcase, polaroid, archive]
axioms: [A1, A2, A4]
files: [src/render/isoCube.ts, design/ART.md]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

D-20261130-138 移除奖励块与星标块的顶面黄框后，用户又截图指出：仍有积木顶面中心出现黄色凸点；明确要求“所有的积木都不要有特殊效果，就平常的跟其他积木一样”。

代码事实：`drawCube` 的 `starred` 分支仍会画一个 `--accent` 椭圆凸点；这是截图中的黄色点。奖励块描边已在 D-138 移除。

## 设计决定

- 删除 `starred` 分支的黄色凸点绘制；星标积木与普通积木外观完全一致。
- 保留 `DrawCubeOptions.starred` 字段作为元数据（调用方、弹窗、统计仍可读取），不再参与 canvas 绘制。
- 已移除的奖励块顶面框、星标顶面轮廓不再恢复；`highlight`（悬停/透视考古/新落块）仍是临时交互反馈，不属于持久积木标记。
- 不新增颜色、阴影、圆角；不改变积木形体、材质、凸点（普通凸点保留）。

## 取舍与被否方案

- **否掉保留黄色点作为“星标提示”**：用户明确要求所有积木一样；星标信息仍可在随笔/档案文案中查看。
- **否掉移除普通凸点**：普通凸点是积木造型的一部分，不是特殊标记；只移除点缀色覆盖。
- **否掉同时移除 highlight**：悬停和新落块需要即时反馈，且不是持久黄点；用户截图是静态建筑。

## 影响面

- 渲染：建造页、展台、拍立得、建筑档案中的星标积木不再有黄色点；其它积木不变。
- 数据/同步/schema：零改动；星标数据保留。
- 视觉走查：四主题下静态建筑无任何持久黄色标记；悬停/新块高亮仍可见。

## 验收标准

1. 星标积木顶面与普通积木一致，无黄色点/黄框。
2. 奖励块无黄框；所有静态积木无持久黄色特殊标记。
3. 悬停、透视考古、新落块高亮仍按原逻辑显示。
4. `npx tsc --noEmit`、`npm test`、`npm run design:check`、Prettier 通过。

## 变更履历

- 2026-11-30 created (Claude Code)：按用户截图反馈提出；取代 D-20261130-138 中“星标保留凸点”的部分。status=proposed，等待人工审核。
- 2026-11-30 implemented (Claude Code)：删除 `starred` 点缀色凸点，星标积木与普通积木外观一致；ART §7 同步。`tsc`、1375 项测试、`design:check`、Prettier 通过，桌面版已重建。
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
