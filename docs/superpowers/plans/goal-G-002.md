# G-002 BlockHabit 0.2.5 发布记录

[根台账](../../../GOAL.md) · [完成日志](../../../DONE.md) · [发布说明](../../release/notes-v0.2.5.md)

## 版本与基线

- 【复核】维护者确认发布与本地一致的 0.2.5，沿用 Windows 正式版和 macOS 实验性预发布两个通道。
- 【实测】接手时本地 `main` 为 `f792049`，远端为 `c557a82`，GitHub 最新正式版是 `v0.2.4`。本地桌面快捷方式指向 `local-builds/f792049-2/blockhabit.exe`，产品版本和文件版本均为 0.2.5。
- 【实测】发布构建提交为 `b2c51fbfcff9eb6be9a1f2ce63304e92216267b7`。相对 `f792049` 只增加发布文档和 Windows CI 的测试并发配置，应用代码及 Tauri 构建配置一致。三个构建入口和 npm、Cargo 锁文件均为 0.2.5。

## 跨版本证据

| 旧版本 | 旧源码标签或提交 | 本地存档验证 |
| --- | --- | --- |
| 0.2.1 | `v0.2.1` · `8ac03c9` | 【实测】升级并保留数据。旧版重新打开升级后的文件时保留原字节。 |
| 0.2.2 | `v0.2.2` · `da20cb6` | 【实测】同上。 |
| 0.2.3 | `v0.2.3` · `f374812` | 【实测】同上。 |
| 0.2.4 | `v0.2.4` · `c3b6683` | 【实测】额外验证量化值、旧桌宠蓝图积木的身份与落位，以及升级后被旧版读取时的保护。 |

- 【实测】7 个跨版本用例通过。用公开标签的真实读写适配器操作隔离目录，模拟 Tauri 文件桥与 WebDAV 传输。存档 schema 保持 2，蓝图内容版本从 3 或 4 迁至 6。习惯、打卡和积木关联保留。
- 【实测】0.2.5 用旧快照的 ETag 发出条件 PUT，写入新版内容。0.2.4 遇到新版 WebDAV 快照时只执行 GET 并报告不兼容。
- 【复核】0.2.1 至 0.2.4 与 0.2.5 使用相同应用标识、存档文件名、更新端点和签名公钥。旧 Windows 应用内安装更新前已接入 `forceFlush`。
- 【复核】共享同一 WebDAV 存档的设备全部更新到 0.2.5 后再同步。兼容性证据来自隔离存档回放、WebDAV 回归及发布签名检查。

## 门禁与任务

| ID | 任务 | 状态 | 证据 |
| --- | --- | --- | --- |
| T-047 | 核对构建版本并准备发布说明 | 已完成（2026-12-12，codex） | 【实测】本地五项门禁全绿，143 文件 / 1,464 例，147 条设计记录。 |
| T-048 | 推送主分支并发布、验证 GitHub Release | 已完成（2026-12-12，codex） | 【实测】发布提交的 CI 和 CodeQL 通过，两条发布工作流使用同一提交。 |
| T-049 | 校准 Windows CI 覆盖率作业并发 | 已完成（2026-12-12，codex） | 【实测】原云端作业两次在跨时区差分用例超过 5 秒。并发由 8 改为 2 后，云端该用例耗时 2.48 秒，全部 1,464 例通过。用例、超时、既有断言和覆盖率门槛保持一致。 |

- 【实测】云端 CI 同时通过 Node 类型检查、Hooks lint、生产构建与 Rust 格式和 7 个测试。覆盖率为语句 74.40%、分支 66.87%、函数 66.22%、行 76.15%。[GitHub CI](https://github.com/LeeeeCm/BlockHabit/actions/runs/48835688773) · [CodeQL](https://github.com/LeeeeCm/BlockHabit/actions/runs/48835688853)
- 【实测】正式版切换前对 `v0.2.4` 的公开清单运行 `npm run release:check -- --version 0.2.4 --download`，14 项通过。

## 发布产物

- 【实测】两个远端标签 `v0.2.5` 和 `v0.2.5-macos` 均指向 `b2c51fb`，两份双语发布说明与仓库发布说明一致。GitHub Latest 解析到 Windows `v0.2.5`，旧版的两个发布入口保留。
- 【实测】Windows 正式版下载通道独立校验 14 项通过，包含公开 `latest.json`、实际下载的安装包 SHA-256 和 Minisign 更新签名。MSI 内部 `ProductVersion` 为 0.2.5。[Windows Release](https://github.com/LeeeeCm/BlockHabit/releases/tag/v0.2.5) · [Windows 构建](https://github.com/LeeeeCm/BlockHabit/actions/runs/48836565627)
- 【实测】macOS 通用 DMG 下载后经 SHA-256 校验，与发布校验文件及 GitHub 摘要相符。macOS 交付为手动安装的预发布包，本次验收覆盖构建与公开包完整性。[macOS 预发布](https://github.com/LeeeeCm/BlockHabit/releases/tag/v0.2.5-macos) · [macOS 构建](https://github.com/LeeeeCm/BlockHabit/actions/runs/48836576930)

| 文件 | SHA-256 |
| --- | --- |
| `BlockHabit_0.2.5_x64-setup.exe` | `3c21ff3e01ade2242400cee3e77d7d421400958fbcdfd69a38c546ec77658d54` |
| `BlockHabit_0.2.5_x64_en-US.msi` | `8727c14349005cf9ce5499f4bd36f0b405b0f232c163071a6b52522fb391ef2c` |
| `BlockHabit_0.2.5_universal.dmg` | `443d4f054aea1470fa537d0ea863053bdf047298397a1442fec7cbc4d285d588` |
