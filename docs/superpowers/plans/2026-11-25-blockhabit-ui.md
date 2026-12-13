# BlockHabit UI 组件库实施计划

**目标**：其他项目可安装 BlockHabit 通用 UI 或通过 Claude Skill 复用其设计，不依赖习惯打卡应用。

**设计**：[D-20261125-114](../../../design/records/D-20261125-114-portable-ui-kit.md)。React 19、原生 DOM/CSS、Vite 7、TypeScript，不新增依赖或改产品版本。CSS 和主题由应用现有源码生成，不重置宿主网页。React 组件接收宿主状态和文案；Canvas、应用布局和平台能力不随包发行。

- [x] 按公开导出写组件与键盘回归用例，按实际生成的包输出写作用域和令牌验收；先看到缺功能而失败。
- [x] 将通用实现提到 `packages/ui/src/`，原应用路径做兼容出口；弹窗的业务、移动/桌面分支保留原处。新增基础原语和无障碍状态测试。
- [x] 在 `packages/ui/vite.config.mjs` 建立单独的库构建；投影主题、动效和通用规则，输出 CSS、ESM 与类型声明。准备可本地 `npm pack` 的 MIT 包和独立消费示例。
- [x] 把设计迁移指引放在 `packages/ui/skills/blockhabit-ui/`，随包交付。检查目录、参考链接，并回放 React / 非 React / 无关请求三个案例。
- [x] 运行应用全量检查、实际安装 tarball 的消费构建和浏览器验证。登记台账并保留人工审核状态；不提交、不发布、不做全局安装。

## 验证记录

- 128 个 Vitest 测试文件、1,244 项测试通过；TypeScript、格式、设计台账和生产 Web 构建通过。对打包 `index.js` 的 Node/V8 运行冒烟实测行覆盖率 100%、分支 83.77%（不是全仓源码覆盖率）。未打包 Tauri 安装器。
- 独立目录离线安装 tarball 后，Vite 构建、Bundler/NodeNext 类型解析和 Node ESM 导入通过。
- Chromium 验证四主题、1440/1024/768/390 宽度、宿主样式隔离、弹窗双向焦点回绕、转场禁用和提示反馈。验证的是桌面浏览器和窄视口，不等同于真机或辅助技术认证。
- Skill 通过目录、元数据和引用结构检查及三案决策回放；未测不同宿主的自动触发率。设计记录保持 `proposed`。
