# AGENTS.md —— BlockHabit 协作规则（AI 代理与人类共同遵守）

> 本规则适用于所有参与者。任何 AI 代理在开始本仓库的工作前，必须先读完本文件的全部规则。接手或修改项目时按 §7 核对台账，涉及可见变化时同时执行 §1。
> 视觉与设计细则的**唯一入口**是 [`design/README.md`](design/README.md)。

---

## 0. 项目一句话

BlockHabit —— 极简黑白风格的桌面端习惯打卡应用（Tauri 2 + React 19 + TypeScript + Vite + zustand + 手写 Canvas 2D 等距渲染 + vitest）。
每次有效打卡掉落一块 2.5D 等距圆润积木，按蓝图逐块拼成建筑。**黑白灰为骨，琥珀为魂。**

---

## 1. 用户可见改动的设计流程（必需）

> 触发条件：任何会改变用户**看得见**的东西的改动——颜色、字体、圆角、间距、图标、布局、动效、文案、建筑数据、品牌资产。

```
① 读 design/README.md（唯一入口）+ §1 设计公理
② 按需读 TOKENS.md / ART.md / SURFACES.md / VOICE.md，参数必须抄令牌，禁止发明数值
③ 查 design/RECORDS.md，避免重复已否决方案
④ 在 design/records/ 新建记录（status: proposed），写清背景/决定/取舍/影响面/验收
⑤ 改代码实现
⑥ 在 design/RECORDS.md 与 design/index.json 登记
⑦ npm run design:check 通过
⑧ 提交人类审核；approved 之后才算"完成"
```

**记录先于代码。** 没有记录的视觉改动视为未完成工作。

---

## 2. 不可逆操作与人工审批

1. **禁止删除** `design/` 下任何文件、章节、表格行、记录。想淘汰 → `status: deprecated` / `superseded`，全文保留。
2. 物理删除必须先写 `design/APPROVALS.md` 申请（`pending`），**由人类填 `approved`** 后才可执行；执行后填 `done` 并留墓碑。
3. 同样适用于设计性资产：`design/logo/**`、`src/theme.css` 的令牌、`src/logic/blueprints/generators.ts`（及 `generatorsV3.ts` / `generatorsV6.ts`）的建筑数据、`src-tauri/icons/**`。
4. `npm run design:check` 会对照 git 检测未审批删除；**任何情况下不得修改校验脚本来绕过它**（改校验脚本本身需要人类批准）。
5. 不得用 `git checkout`/`reset --hard`/`clean -fd` 清理他人的未提交成果。

---

## 3. 五条硬约束

| # | 约束 | 说明 |
|---|---|---|
| 1 | **不改视觉语言** | 黑白灰 + 唯一琥珀点缀色、圆润积木、1px 线、不用阴影堆叠。新增颜色/渐变/阴影/圆角档位必须先有记录并人工批准 |
| 2 | **不引入 UI 组件库** | `src/components/` + `ui.css` 就是设计系统；引入 Antd/MUI/Tailwind 等于换掉视觉语法 |
| 3 | **本地优先** | 任何新功能不得引入"必须联网"的主路径；无账号、无遥测上传 |
| 4 | **双语齐全** | 所有用户可见文案必须走 `src/i18n/`，zh 与 en 必须同时补齐；禁止 `lang === 'zh' ? a : b` 内联三元（画布绘制类例外需注释说明） |
| 5 | **数据诚实** | 完成态只能由规则函数（`habitMetOnDay`）判定；删除数据必须级联回收积木/连击/全勤 |

---

## 4. 工程约定

- **测试文化**：纯逻辑（`src/logic/**`）必须有 vitest 单测；修 bug 先写失败用例再修。不许用改测试的方式让测试变绿。
- **运行环境**：Node.js `^22.13.0 || >=24.0.0`，npm >=10；CI 使用 Node 22。
- **提交前自检**：`npx tsc --noEmit` 零错误 + `npm test` 全绿 + `npm run design:check`、`npm run format:check`、`npm run check:versions` 通过；任一不过不要提交。CI 另运行 `npx tsc -p tsconfig.node.json --noEmit`、`npm run lint`（Hooks 规则）、`npm run test:coverage`（全量测试及覆盖率门禁）、`npm run build`，以及独立 Rust 格式与测试作业。
- **提交信息**：沿用 conventional 前缀 `feat:` / `fix:` / `perf:` / `refactor:` / `chore:` / `docs:` / `test:`，中文描述，单次提交只做一件事。
- **不要**：`npm install` 新依赖（先问）、改 `package.json` 版本号、改 `src-tauri/target/`、提交 `dist/` 与 `.tmp*` 产物、格式化无关文件。
- **文件不要无限长大**：单文件超过 800 行时，新增逻辑应拆到新文件（大规模重构需先有设计记录）。
- **仓库结构导航**：`src/logic` 纯逻辑 / `src/render` 等距渲染 / `src/store` zustand 与持久化 / `src/storage` 存档与导入导出 / `src/sync` WebDAV 同步与合并 / `src/pages` 页面 / `src/components` 组件 / `src/platform` 平台能力（窗口、通知、快捷键、凭据）/ `src/i18n` 文案 / `src/app` 应用级挂件（标题栏、托盘同步、计时监听）/ `src/pet` 桌宠窗口 / `src/audio` 音效 / `src/assets` 图标 / `src/testSupport` 测试支撑（仅测试引用）/ `src-tauri` 桌面壳。
- **文档归口**：设计类 → `design/`；方案与计划 → `docs/superpowers/specs|plans/`；决策记录 → `design/records/`；目标与任务 → 根目录 `GOAL.md`（唯一入口）；完成日志 → `DONE.md`。
- **存档字段白名单**：`src/store/serializeState.ts` 是唯一白名单。给 `AppState` 加了字段却不加进去 = 不保存、不导出、不同步（只有 `serializeState.test.ts` 守着）。同步相关的字段还要在 `src/sync/merge.ts` 里合并、在 `src/storage/adapter.ts` 里校验与清洗。
- **窗口入口**：只有一个 `index.html` → `src/main.tsx`；四个窗口（main / tray-menu / pet / pet-menu）共用这份 bundle，在 `src/main.tsx` 按窗口 label 分流（`src-tauri/tauri.conf.json`）。
- **分层**：`src/logic` 是唯一的纯逻辑层（不得 import store 或 React）。存档迁移与内容版本门在 `src/storage/adapter.ts`；同步合并是纯函数 `mergeAppState`（`src/sync/merge.ts`），删除靠墓碑收敛。
- **打卡事实查询走索引**：达标 / 连胜 / 热图都经 `src/logic/checkInIndex.ts`；不要在渲染体里对整张 `checkIns` 做 filter（那正是统计页曾经一打开就卡住的原因）。索引按数组引用缓存，沿用 store 的不可变更新约定，不要原地改数组。
- **守卫测试**：设计规则靠源码扫描测试守住——`src/theme*.test.ts`、`src/components/dialogA11y.test.ts`、`src/logic/blueprints/content.test.ts`、`src/designLedger.test.ts`。改相关源码前先读它们。
- **常见任务去哪改**：加习惯字段 → `src/types.ts`、`adapter.ts` 校验、`merge.ts`；加设置项 → `AppSettings`、`adapter.ts` 的 `normalizeState` 默认值、`src/components/settings/`；加文案 → `src/i18n/locales/zh.ts` 与 `en/`（键集由类型强制一致）；加蓝图 → `src/logic/blueprints/`（设计资产）并升 `manifest.ts` 的内容版本。

---

## 5. 常用命令

```bash
npm run dev              # 浏览器预览（Vite，端口 1420）
npm run tauri dev        # 桌面窗口（首次 Rust 编译 3-10 分钟）
npm test                 # vitest
npx tsc --noEmit         # 类型检查
npm run design:check     # 设计台账一致性 + 未审批删除检测
npm run design:fix       # 按记录重新生成 design/index.json
npm run format:check     # Prettier 检查（范围与 CI 一致）
npm run check:versions   # 版本号一致性（package.json / tauri.conf.json / Cargo.toml）
npm run build            # 生产构建（tsc + vite build）
npm run release:check    # 发布后自检
node scripts/bench-logic.mjs   # 逻辑层性能基准（冷 / 热两档）
npm run tauri build      # 出安装包
```

> Git Bash 下跑 cargo 需把 MSVC `link.exe` 目录放到 PATH 最前，详见 README。

---

## 6. 违规处理

- 未登记的设计改动 → 视为未完成，需补记录（不是补口头的）。
- 删除设计记录 → 保留现场，取得恢复授权后仅恢复本次误删内容并补 `APPROVALS.md` 流程。
- 修测试/改校验脚本让 CI 变绿 → 不得据此通过验收。记录问题，在授权范围内仅恢复本次违规改动。
- 改视觉语言而没有人工批准 → 暂停交付，在授权范围内仅回滚本次违规改动。

---

## 7. 目标与任务台账（GOAL.md / DONE.md）

> 根目录 [`GOAL.md`](GOAL.md) 是**所有目标和任务的唯一入口**，[`DONE.md`](DONE.md) 是**完成日志**。
> 任何 AI 代理与人都不凭对话记忆干活：任务从这里认领，发现与决策写回这里。

1. **开工先读**：每次会话读完本文件后必须读 `GOAL.md`，按其「使用说明」先跑门禁、与台账对账；对不上就先问维护者，再动手。
2. **先登记再动手**：开工时先把任务登记进 `GOAL.md` 并改为「进行中」，注明日期；遇到不是自己置为「进行中」的任务不要动，先问维护者。
3. **随手记**：过程中的发现、决策、阻塞当场写进 `GOAL.md` 对应任务的进度里，不要攒到最后。
4. **完成的定义**（全部满足才算完成）：门禁全绿（`npx tsc --noEmit`、`npm test`、`npm run design:check`、`npm run format:check`、`npm run check:versions`）；涉及用户可见改动的已有设计记录；`DONE.md` 已登记；`GOAL.md` 状态已更新。后两步必须在同一次改动里完成。
5. **没有验证证据不得标记完成**：证据（跑了哪些命令、关键输出的数字）写进 `DONE.md`。
6. **与既有归口的关系**：`design/` 的设计记录流程不变，`GOAL.md` 只按记录 ID 引用，不复制内容；`CHANGELOG.md` 面向用户，`DONE.md` 面向开发，互不重复。
7. **同一提交**：同一任务的代码和台账更新放在同一个提交里。

台账的格式、体积控制（`GOAL.md` 超过约 800 行必须归档到 `docs/superpowers/plans/goal-<目标ID>.md`）与 `DONE.md` 的只追加规则，以 `GOAL.md` 的「使用说明」为准。
