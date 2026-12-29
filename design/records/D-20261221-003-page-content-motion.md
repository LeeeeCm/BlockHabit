---
id: D-20261221-003
date: 2026-12-21
title: 四个主页面仅在内容区做短距离交叉过渡
status: approved
owner: Codex
surface: [global, today, build, showcase, stats]
axioms: [A5, A6]
files: [src/App.tsx, src/app/usePageTab.ts, src/components/ui-motion.css]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

维护者试用 D-20261221-001 后明确要求页面内容也平滑切换。此前按 D-20261213-006 避免整页动画，导航滑块移动时正文直接替换。

## 设计决定

按本次明确要求调整切页反馈范围。今日、建造、展台、统计的内容区按底栏顺序交叉淡化，左右移动沿用下拉面板的 4px。按 TOKENS §9，使用与底栏一致的 --dur-md 和 --ease-standard。标题栏与底栏不进入内容快照。首次加载、同页点击和系统减动不播放。

## 取舍与被否方案

浏览器提供视图过渡时只对内容区合成新旧帧。保留单个活动页面，避免两个画布或监听器同时工作。快速反向操作以最后请求为准。缺少接口时用 --dur-sm 与 --ease-out 单独过渡新内容。弹窗交接与减动优先，禁止等待动画结束才切换业务状态。

## 影响面

桌面、移动布局的底栏、数字快捷键和页内导航。页面内部的滚动、落块与存档不变。

## 验收标准

验证正反向切换时的内容中间帧和底栏位置，首屏和同页不重播。连续操作不回跳，弹窗与画布保持正确定位，减动即时响应。运行五项门禁和生产构建。

## 变更履历

- 2026-12-21 created (Codex)
- 2026-12-21 Chromium 发现统计页在交叉过渡后重复播放一次局部入场。在 src/pages/Stats.tsx 将局部动画限定为实际切换分段时播放（Codex）。
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
