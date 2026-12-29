---
id: D-20261130-146
date: 2026-11-30
title: 发布自检增加 minisign 公钥验签（--download）
status: approved
owner: Claude Code
surface: []
axioms: [A7]
files: [scripts/check-release.mjs, scripts/check-release.test.mjs]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

`scripts/check-release.mjs` 只比对 `.sig` 文本与 `latest.json` 的 signature 字符串，未用 `tauri.conf.json` 的 updater 公钥验签。签名由错误私钥或错误产物生成时自检仍全绿，用户端 updater 才会失败。

## 设计决定

- 新增纯函数 `verifyMinisignSignature({ publicKeyBase64, signatureText, data })`：
  - 解析 Tauri 的公钥文本（base64 包裹）与 `.sig` 资产（同样是 minisign 文本的 base64）；
  - 校验公钥 42B/签名 74B/`Ed`/`ED` 标记与 key id 一致；
  - `Ed` 直接对文件字节验签，`ED` 对 BLAKE2b-512 预哈希验签（Tauri 当前使用 `ED`，已用 v0.2.4 真实产物验证）；
  - 任何格式/公钥/签名不匹配返回 false，不抛异常。
- `check-release.mjs --download` 下载安装包后自动调用验签，并把结果加入 `buildChecks` 的「安装包 minisign 签名验证通过」项；未加 `--download` 时不做该项（不会伪装成已验证）。
- 公钥从 `src-tauri/tauri.conf.json > plugins.updater.pubkey` 读取；不读取/打印私钥。

## 取舍与被否方案

- **否掉默认下载安装包**：每次自检多下载约 9MB；保留 `--download` 显式开关，发布验收时使用。
- **否掉只比对 `.sig` 文本**：无法发现密钥/产物错配，正是要修的假阳性。
- **否掉引入 minisign 依赖**：Node 24 自带 Ed25519/BLAKE2b，零新依赖即可验签。
- **否掉把未下载时的验签项标为通过**：会误导；直接不生成该项。

## 影响面

- 工具：发布后自检多一项（仅 `--download`）；不影响应用运行、数据与视觉。
- 测试：新增合成密钥的通过/篡改/失败项用例。

## 验收标准

1. `node scripts/check-release.mjs --version 0.2.4 --download` 对真实 Release 输出「安装包 minisign 签名验证通过 ✔」。
2. 篡改安装包字节或以错误签名调用纯函数返回 false。
3. 未加 `--download` 时输出不出现验签项，不谎报已验证。
4. `npx tsc --noEmit`、`npm test`、`npm run design:check`、Prettier 通过。

## 变更履历

- 2026-11-30 created (Claude Code)：按“继续”实施；status=proposed，等待人工审核。
- 2026-11-30 implemented (Claude Code)：`verifyMinisignSignature` 支持 Ed/ED；`--download` 自动验签。用真实 v0.2.4 Release 跑通 14 项自检，新增 3 个合成密钥用例。`tsc`、1378 项测试、`design:check`、Prettier 通过，桌面版已重建。
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
