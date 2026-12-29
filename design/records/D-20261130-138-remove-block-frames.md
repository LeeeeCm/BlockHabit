---
id: D-20261130-138
date: 2026-11-30
title: 移除积木上方的黄色方框标记（奖励块与星标块）
status: approved
owner: Claude Code
surface: [build, showcase, polaroid, archive]
axioms: [A1, A2, A4]
files: [src/render/isoCube.ts, src/render/spriteCache.test.ts, design/ART.md]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

用户截图指出：同一座建筑里有些积木顶面有黄色方框、有些没有，明确表示不想要这个标记。

代码事实：`drawCube` 对 `starred` 积木画顶面轮廓 + 点缀色凸点，对 `bonusTier='streak'` 画顶面单环；D-20261128-134 只移除了 `attendance` 的双环，连击块与星标块仍保留上方黄框。用户看到的多个黄框来自这两类持久标记，不是悬停/新块高亮。

## 设计决定

- 删除 `bonusTier` / `bonus` 的顶面描边绘制；全勤块、连击奖励块都不再出现上方黄框。
- 星标块只保留点缀色凸点（顶面中心小圆），不再画顶面轮廓；保留“有星标随笔”的可辨识性，同时去掉黄色方框。
- 保留 `highlight`（悬停/透视考古/新落块）剪影描边，它是临时交互反馈，不是持久装饰；保留 `starred` 凸点。
- 不删除 `DrawCubeOptions.bonus/bonusTier` 字段，避免调用方大范围改动；字段变为元数据，不参与绘制。
- 不新增颜色、阴影、圆角档位。

## 取舍与被否方案

- **否掉只移除连击块**：用户已明确“有些有、有些没有”并且“不想要这个”，只改一类会继续出现黄框。
- **否掉连星标凸点一起删**：星标是用户主动标记的随笔线索，保留一个小圆点不构成方框；若后续用户仍觉得多余再单独移除。
- **否掉改积木材质色**：不是颜色问题，是轮廓标记问题；改颜色会破坏建筑配色。
- **否掉移除 highlight**：悬停/新块/透视考古需要即时反馈，且不是持久黄框。

## 影响面

- 渲染：建造页、展台、拍立得、建筑档案中的积木奖励/星标顶面轮廓消失；积木形体、材质、阴影、凸点不变。
- 数据/同步/schema：零改动；`bonus`/`starred` 元数据继续保留，弹窗文案与统计不受影响。
- 视觉走查：四主题下建造/展台；悬停与新落块高亮仍可见。

## 验收标准

1. 已完成建筑中，全勤块、连击奖励块、星标块顶面不再出现黄色方框。
2. 星标块仍有顶面中心点缀色凸点；普通积木无变化。
3. 悬停、透视考古、新落块高亮仍按原逻辑显示。
4. `npx tsc --noEmit`、`npm test`、`npm run design:check`、Prettier 通过。

## 变更履历

- 2026-11-30 created (Claude Code)：按用户截图反馈提出；取代 D-20261128-134 §5 中“连击奖励块保留单环”的部分。status=proposed，等待人工审核。
- 2026-11-30 implemented (Claude Code)：删除 `bonus` / `bonusTier` 顶面描边与 `starred` 顶面轮廓，保留星标凸点与 `highlight` 临时描边；ART §7 同步。`tsc`、1375 项测试、`design:check`、Prettier 通过，桌面版已重建。
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
