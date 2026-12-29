---
id: D-20261130-145
date: 2026-11-30
title: Keyring 探测失败时在设置会话内有限重试，避免整会话退回明文
status: approved
owner: Claude Code
surface: [settings]
axioms: [A7]
files: [src/sync/useSync.ts, design/SURFACES.md]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

`probeCredentialStore` 把探测结论缓存在模块级。`useSync` 只在挂载时调用一次 `hydrateWebDavCredentials`；若启动瞬间 IPC/Windows 凭据管理器临时不可用，整个设置会话都会保持 `unavailable`，`persistableWebDavConfig` 随即把 WebDAV 密码写回 localStorage（旧回退行为），违反 keyring 的隐私承诺。

## 设计决定

- `useSync` 在设置页挂载期间增加一个有限重试 effect：
  - 仅 Tauri 运行时、未确认可用、且用户没有关闭「记住密码」时启用；
  - 首次 400ms 后重试，之后每 5s 一次，最多 3 次；用户修改 endpoint/username/password/rememberPassword 会重新计数；
  - 每次重试调用 `hydrateWebDavCredentials`：探测成功后按既有迁移逻辑把明文字段搬进 keyring，并把配置重写为 `credentialStore='os'`；
  - 组件卸载/依赖变化时清理 timer 并忽略迟到结果。
- 不改变浏览器预览行为（`isTauriRuntime()` 为 false 直接不排 timer）。
- 不改变 `persistableWebDavConfig` 的既有回退语义；本记录只缩小“临时失败被误判为永久不可用”的窗口。

## 取舍与被否方案

- **否掉无限重试**：凭据管理器被企业策略永久禁用时会持续 IPC；3 次后停止，重新打开设置页再试。
- **否掉同步路径强制探测**：`saveWebDavConfig` 是同步函数，无法等待 IPC；放到 effect 里在保存防抖窗口前尝试。
- **否掉直接禁掉 localStorage 密码回退**：会改变旧环境可用性；等 keyring 确认可用后迁移即可。

## 影响面

- 代码：仅 `useSync` 增加 effect；密码仍只在内存/凭据管理器/既有回退路径流转。
- 数据/视觉/schema：零改动。

## 验收标准

1. 模拟首探失败、第二次成功：设置页保持打开时配置最终迁移为 `credentialStore='os'`，localStorage 不含明文密码。
2. 三次仍失败：停止重试，不产生无限 IPC/timer。
3. 浏览器预览不启动重试。
4. `npx tsc --noEmit`、`npm test`、`npm run design:check`、Prettier 通过。

## 变更履历

- 2026-11-30 created (Claude Code)：按“继续修剩余”实施；status=proposed，等待人工审核。
- 2026-11-30 implemented (Claude Code)：`useSync` 增加 400ms 首试、5s 间隔、最多 3 次的 keyring 重试，成功后按既有逻辑迁移明文；卸载/依赖变化清理 timer。`tsc`、1375 项测试、`design:check`、Prettier 通过，桌面版已重建。
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
