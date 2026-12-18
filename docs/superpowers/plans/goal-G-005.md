# G-005 BlockHabit 0.2.6 交付记录

2026-12-18 至 19 日，维护者授权升级、更新桌面版与安装包、提交推送、发布 GitHub 版本及验证后删除旧发布。

- T-107 已完成。接手 main e6c0fac，95 项本地变更。功能提交 cdfcc11，版本提交 8ddc4ea9bdc5795eb3e0306ca46f9552770ec4b3。独立 AGENTS.md 措辞调整留在本地。
- T-108 已完成。Windows 本机构建从桌面快捷方式启动，进程 37568 响应正常，版本 0.2.6，启动前后主存档哈希一致。目标为 %LOCALAPPDATA%\BlockHabit\local-builds\0.2.6-8ddc4ea\blockhabit.exe，SHA-256 为 67A28DE175374DF344F228C4DB814BFC634BC3D94D5B1772983C85C111634653。旧版 0.2.5 程序已删除，保留数据备份。下载目录为 %USERPROFILE%\Downloads\BlockHabit-0.2.6。
- T-109 已完成。版本提交通过 CI、CodeQL、[Windows 发布](https://github.com/LeeeeCm/BlockHabit/actions/runs/50297949038) 与 [macOS 发布](https://github.com/LeeeeCm/BlockHabit/actions/runs/50297939917)。两个新标签均指向版本提交。Windows 为 Latest，macOS 为未签名通用预发布。三份安装包 SHA-256 与发布资产相符，MSI 版本及 DMG 尾部结构核验通过，未执行系统安装或 macOS 实机启动。验证后删除 v0.2.4、v0.2.5 及对应 macOS Releases，四个历史标签的提交未变。
