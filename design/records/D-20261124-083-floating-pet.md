---
id: D-20261124-083
date: 2026-11-24
title: 透明悬浮桌宠：无卡片背景、自由移动与对话气泡
status: approved
owner: Claude Code
surface: [mini-widget]
axioms: [A2, A4, A5, A6]
files: [src-tauri/tauri.conf.json, src-tauri/capabilities/default.json, src/App.tsx, src/components/MiniDeskToy.tsx, src/components/minidesk/PetAvatar.tsx, src/components/minidesk/petPanels.css, src/platform/petRoam.ts, src/app/usePetRoamWindow.ts]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

用户看到的仍是摆件卡片：白色矩形背景、标题栏与底部信息把桌宠包住，既不像 QQ 宠物，也不能自由移动。用户明确要求：桌宠悬浮在桌面上，无白色外框，可自由移动，并主动用对话气泡提醒打卡。此记录取代 [D-059](D-20261110-059-widget-tiers.md) 中“桌面摆件必须保持卡片窗口”的部分；D-059 的尺寸/置顶历史仍保留。

## 设计决定

- 现有主窗口在桌宠模式改为透明、无边框、始终置顶、隐藏任务栏。只渲染桌宠与气泡，不再显示卡片、标题栏、进度条或底部清单。
- 桌宠可拖动：按住宠物移动超过阈值后调用原生窗口拖动；单击左右半区仍是短跳，右键打开菜单。主动漫游会在工作区内小步移动，悬停、菜单或气泡打开时暂停；遵循减少动态。
- 气泡使用现有提醒/专注数据，显示在宠物上方；气泡有独立背景与圆角，但宠物四周透明。确认后才写入打卡，不自动完成。
- 窗口尺寸收敛为宠物足迹；打开右侧菜单时沿用现有临时扩窗与贴边移动，不新建 webview，也不改文档结构。
- 设置页将“摆件”相关项收进独立分组并移除重复的尺寸说明；详细重组在后续切片完成。

## 取舍与被否方案

不做独立原生宠物窗口或第二个 webview：会带来跨窗口 store/同步与权限复杂度。不使用点击穿透：透明区域保持最小，优先保证拖动与右键可靠。不保留三档卡片尺寸作为桌宠主形态；面板临时尺寸仍复用既有布局计算。

## 验收标准

- 桌宠窗口四周透明、无白色矩形、无标题栏；置顶且不出工作区。
- 拖动可自由移动；单击左右仍跳跃；右键/键盘可开菜单；减少动态时漫游与跳跃停止。
- 提醒/专注到点显示气泡，关闭气泡无写入，确认后落块；主窗口与桌宠共享同一数据。
- `tsc`、测试、`design:check`、`tauri build` 通过；浏览器不能验证原生透明窗口，需真机走查。

## 变更履历

- 2026-11-24 created（Claude Code），按用户“QQ 企鹅式悬浮桌宠”要求重做，人工已明确要求。
