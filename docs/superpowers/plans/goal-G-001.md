# G-001 审计与详细台账

> T-032 审计和归档已于 2026-12-09 验收。G-001 于 2026-12-10 结项，摘要见 [GOAL.md](../../../GOAL.md)，完成证据见 [DONE.md](../../../DONE.md)。本页记录审计实测及归档时的完整历史台账。

## 五项成功标准审计

| 标准 | 结论 | 证据与边界 |
| --- | --- | --- |
| 性能 | 部分达成 | T-002 的历史对照记录冷路径 4–39 倍、热路径 24–1144 倍，100 倍仅出现在部分热路径。本次复测覆盖当前实现，旧版数据见 T-002。T-011、T-015 有受控浏览器交互与像素对照，不能推断全部场景均无变化。T-012 已验收 Windows 原生桌宠的眨眼、走动与点击。 |
| 精简 | 未达成减半；整体断言零丢失未证实 | 统一口径下 63,716 → 65,911 行，净增 2,195 行（3.45%），分组见下表。T-017 逐项比较 1,450 个运行用例名及状态；T-018 对照 203 个原用例体。T-020 退役功能及相关用例有单独批准和记录，不能以总用例数推断所有历史断言零丢失。F-23 的死代码调查和测试精简估计说明现有无损精简空间有限，具体调查口径见 F-23。 |
| 边界 | 部分达成 | T-002…T-009、T-034…T-046 的复现与修复证据见完成日志；T-010 的 S-01、S-03…S-06 已修，S-02 是既有库存合并取舍。真实服务商兼容性、无 ETag 并发和旧档时区歧义等仍有边界，无法证明穷尽所有极端情况。T-008 已由维护者验收。 |
| 技术重估 | 文档产出达成 | [技术方案重评估](../specs/2026-12-07-blockhabit-architecture-review.md) 比较渲染、存储、规则位置、同步和测试环境，给出建议、试点及回退条件。T-023 没有新增性能测量，迁移效果不能视为已验证。 |
| 工程标准 | 部分达成 | T-027 纳入原排除测试、Node 配置与脚本；T-031 增加 Hooks lint 和覆盖率门禁并同步 CI 文档。关键路径已有测试，但覆盖率不能证明正确性。T-012 已验收，T-033 已完成本地和获批的远端清理，原位保存两个工作树的未提交内容。 |

## 性能复测

【实测】2026-12-09 空闲时在 Node v24.14.0 运行 `node scripts/bench-logic.mjs`。三档数据各测 7 次取最小值。冷态每次更换打卡数组，热态复用数组，脚本校验冷热结果一致。下表是当前 30 个习惯、50,000 条打卡的结果。与旧版的对照见 T-002 的历史记录。

| 场景 | 冷 ms | 热 ms |
| --- | ---: | ---: |
| 统计页热图 | 7.68 | 2.34 |
| 今日页 | 6.54 | 0.02 |
| 月度海报 | 6.98 | 0.63 |
| 统计行 | 6.28 | 0.14 |

## 分组行数快照

【实测】2026-12-09 比较 `c557a82` 与未提交工作树，基线通过 `git archive --format=tar c557a82` 读取，当前路径通过 `git ls-files -z --cached --others --exclude-standard` 去重并排除已删除文件；逐文件统计换行符，非空且末尾无换行时另计一行。两侧统一按以下范围计数，排除 JSON 夹具、设计及文档：`src/` 的 TS、TSX、CSS、SVG；`scripts/` 的 TS、TSX、JS、MJS、CJS、HTML；`src-tauri/src/` 的 Rust。文件名含 `.test.` 或 `.spec.` 归测试，其余归非测试命名组；**非测试命名组包含 `src/testSupport/`、`archiveTestUtils.ts` 等测试支撑，不能等同运行时代码**。

| 类别 | 基线文件 / 行 | 当前文件 / 行 | 行数净变化 |
| --- | ---: | ---: | ---: |
| src 非测试命名 | 219 / 40,524 | 240 / 40,409 | −115（−0.28%） |
| src 测试命名 | 136 / 21,164 | 139 / 23,339 | +2,175（+10.28%） |
| scripts 非测试命名 | 7 / 1,171 | 6 / 1,256 | +85（+7.26%） |
| scripts 测试命名 | 3 / 348 | 4 / 400 | +52（+14.94%） |
| Rust | 3 / 509 | 3 / 507 | −2（−0.39%） |
| 合计 | 368 / 63,716 | 392 / 65,911 | +2,195（+3.45%） |

以上为记录时点的工作树快照。JSON 无损压缩带来的行数变化不计入代码精简。

## 验证边界与收尾

【实测】T-008 后独立五项门禁通过：143 文件 / 1,464 用例、147 条设计记录；Node 类型检查、lint 和生产构建通过。覆盖率门禁通过，143 文件 / 1,464 用例、60.34 s，语句 74.34%、分支 66.87%、函数 66.17%、行 76.08%。T-031 的 1,455 个用例全名与状态均保留，新增 9 例。Rust 格式检查通过，locked/offline 测试 7/7。构建处理 274 个模块，主 JS 分块 508.06 kB，仍有超过 500 kB 提示。

- T-008：维护者于 2026-12-09 确认验收通过，复跑证据见 `DONE.md` [T-008/人工验收]。
- T-012：维护者于 2026-12-10 确认 Windows 原生桌宠验收通过，证据和采集边界见 `DONE.md` [T-012]。
- T-020：2026-12-10 按 AP-20261127-001 删除 25 行退役蓝图生成器并留墓碑，公开旧档迁移保留。验收证据见 `DONE.md` [T-020]。
- T-033：本地分支清理后只剩 `main`，两个旧工作树在原路径保留全部未提交内容。合并提交 `0b58cfa` 保留两个旧分支的提交历史。远端按 Q-13 已清理 8 条，见 `DONE.md` [T-033] 及 [T-033/已授权清理]。

## 详细台账快照

# G-001 详细台账归档

> 本文件保存归档时的完整台账快照；现行入口和未结事项见 [GOAL.md](../../../GOAL.md)。

# GOAL.md —— 目标与任务台账（唯一入口）

> 本文件是本项目**所有目标和任务的唯一入口**；[`DONE.md`](../../../DONE.md) 是完成日志（只追加）。
> 任何 AI 代理与人都不凭对话记忆干活：从这里认领任务，把发现、决策、阻塞随手写回这里。规则见 `AGENTS.md` §7。
> 建立于 2026-12-07：维护者明确要求以本文件 + `DONE.md` 作为唯一台账，优先于 `/goal` 技能「不要手动创建 goal 文件」的默认约定。

## 使用说明

**接手步骤（每次会话照做）**

1. 读完 `AGENTS.md` 后读本文件：先看文末「文档更新记录」，再看「进行中的目标」里的「当前进度 / 门禁快照」。
2. 跑门禁并看工作树：`npx tsc --noEmit`、`npm test`、`npm run design:check`、`npm run format:check`、`npm run check:versions`、`git status`。
3. 与「门禁快照」对账（用例数、失败数、HEAD、未提交文件）。**对不上就先问维护者，再动手**——可能有人改了代码没回写台账，或台账没记全。
4. 按「剩余步骤」的顺序认领第一个「待办」且不阻塞的任务：把它的状态改成「进行中」，写上日期与认领人，再开始干。已被别人置为「进行中」的任务不要动，先问维护者。
5. 干的过程中：发现、决策、阻塞当场写进该任务的「进度」；新发现的问题另开新任务 ID（ID 只增不减、不复用）。
6. 完成时按 `AGENTS.md` §7 的「完成的定义」收尾：门禁全绿 → `DONE.md` 追加一条 → 本文件状态更新；后两步与代码放在同一次改动、同一个提交里。

**任务状态**：待办 / 进行中 / 阻塞（写明等谁、等什么）/ 待验收（实现完成且门禁全绿，但需要维护者人工验收，例如可见改动的走查）/ 已完成 / 已取消（写明原因）。

**确认级别**（每条结论必带其一）：

- 【实测】本会话亲自跑命令或测试得到；数字附测量方式。
- 【复核】本会话亲自读代码或配置确认。
- 【子代理】审计子代理报告称已验证，本会话未逐条复核；行号以子代理读取时的工作树为准（HEAD `c557a82`，这些文件本会话未改动；本会话抽查了 20 余处，全部与当前文件一致）。
- 【推断】由推理得出，未验证。

**体积控制**：目标完成后，细节移到 `docs/superpowers/plans/goal-<目标ID>.md`，本文件只留摘要和链接；本文件超过约 800 行必须归档（与「只读快照」约定的关系见 Q-05）。

---

## 进行中的目标

### G-001 BlockHabit 大整顿：性能 · 精简 · 边界情况 · 技术方案重估 · 一流标准

- **状态**：进行中 · 负责人：ZCode agent · 起于 2026-12-06
- **背景**：维护者要求对仓库（Tauri 2 + React 19 + TypeScript + zustand + 手写 Canvas 2D；HEAD `c557a82`；版本 0.2.5）做一次大整顿，并给了参考案例（另一个项目的结构性精简：合并目标、清废弃层、测试参数化、本地化压缩）。

**五条目标**

1. 性能提升 100 倍。
2. 删除一半代码，同时保留所有功能。
3. 找出所有潜在的极端情况和逻辑错误。
4. 假设有无限时间，重新评估整个技术方案。
5. 完善到一流工程师的标准。

**约束（维护者原话）**：UI 和动效不要进行太多改动，如果一个页面非得靠这些东西才看得懂，那就去修改布局。每个决定都要同时提升用户体验（UX）、开发者体验（DX）和智能体体验（AX），而且不能弄坏任何东西。

**仓库硬规则**：`AGENTS.md` 全部条款（设计流程、`design/` 不可删、五条硬约束、不擅自装依赖等）。

**成功标准（逐条可验证）**

1. 性能：热点有可复跑的基准与前后数字；「100×」只在热路径成立（D-08），冷路径如实报告；无功能与像素变化。
2. 精简：给出实际删减行数与占比，断言零丢失（运行时用例数与断言数不减）；说明「减半」可达或不可达的依据。
3. 边界：每个确认的 bug 都是「先写失败用例 → 修复 → 门禁全绿」；未确认的疑点逐条有结论；属于产品语义判断的列入 Q 表交维护者。
4. 重估：产出评估文档（现行方案评价、替代方案、建议、迁移路径），放 `docs/superpowers/specs/`。
5. 一流：类型检查覆盖全部源码与测试（无排除项）、CI 与文档一致、`AGENTS.md` 能独立指引新 agent、关键路径有测试。

**当前进度（2026-12-09 12:11 更新）**

- 任务 46 个：已完成 41（T-001…T-007、T-009…T-011、T-013…T-019、T-021…T-031、T-034…T-046），待验收 2（T-008、T-012），待审批 1（T-020），进行中 1（T-032，codex），待办 1。Q-10 等待维护者登记人工批准。
- 门禁快照（2026-12-09 12:11，T-008 五项全绿）【实测】：
  - `npx tsc --noEmit` → 0 错误
  - `npx tsc -p tsconfig.node.json --noEmit` → 0 错误，覆盖 Vite、TS 和 MJS 脚本
  - `npm test -- --maxWorkers 8` → 143 文件 / 1,464 用例通过，66.68 s
  - `npm run design:check` → 通过，147 条记录
  - `npm run format:check` → 通过
  - `npm run check:versions` → 通过，0.2.5
  - Rust：2026-12-09 复跑 `cargo fmt --manifest-path src-tauri/Cargo.toml --check`；`cargo test --locked --offline` 用独立临时目标目录构建并通过 7 个用例。
  - `git status` → HEAD `c557a82`；188 项变更（已跟踪 155 个文件 +6473 / −33399，未跟踪 33 项）；全部未提交。
- 提交拆分提示：T-003、T-005、T-006、T-007、T-009 都改了 `src/store/appStore.ts`；T-003、T-005、T-006、T-007 改了 `src/storage/adapter.ts`、`src/sync/merge.ts`、`src/types.ts`；T-002 与 T-005 共用 `src/logic/checkin.ts`、`checkin.test.ts`。按任务拆提交需要按 hunk 暂存（Q-07）。
- 子代理：性能、测试、文档与工具链、死代码与重复四份审计已返回并并入；T-010 与 T-023 派出的子代理失败（平台额度 / 限流），未产出任何结论，台账已标注。

**基线数字（改动前，HEAD `c557a82`）【实测 2026-12-06 23:06】**

| 项 | 数值 |
|---|---|
| `npx tsc --noEmit` | 0 错误 |
| `npm test` | 139 文件 / 1,378 用例通过，21.94 s |
| `src/` | 61,654 行 = 非测试 40,524 行 / 219 文件 + 测试 21,164 行 / 136 文件 |
| `scripts/` | 9,263 行，其中 `fixtures/demo-state.json` 7,803 行 |
| `src-tauri/src` | 509 行 / 3 文件 |
| `design/`（只增不删） | 13,352 行 / 169 文件 |
| `docs/` | 29,063 行 / 24 文件 |
| 工具链 | 无 ESLint、无覆盖率工具、无 `@types/node`；CI 共 6 步（版本号、tsc、vitest、design:check、format、build） |

代码总量（不含 `design/`、`docs/`）≈ 63.7k 行 = 非测试 40.5k + 测试 21.2k + `scripts` 1.5k + Rust 0.5k。

**当前数字（建账时，T-002…T-005 之后）**：`src/` 非测试 40,777 行 / 223 文件（+253 行、+4 文件），测试 21,741 行 / 136 文件（+577 行）。

#### 任务详情

每个任务：证据（file:line）→ 方案 → 验收 → 进度。已完成的任务追溯登记于 2026-12-07（规则建立前完成）。

##### T-001 建立任务台账 · 已完成 · G-001

- **证据**：维护者 2026-12-07 明确要求（本会话）。此前无任务台账，进度只存在于对话记忆；`/goal` 技能的 `CreateGoal` 工具在本环境不可用。
- **方案（已做）**：新建 `GOAL.md`（本文件）与 `DONE.md`；`AGENTS.md` 新增 §7「目标与任务台账」并在 §4 补归口；`CONTRIBUTING.md` §8 补一句指向 `GOAL.md`。保持 `AGENTS.md` 原有结构与内容不重排。
- **验收**：五项门禁全绿；`git status` 多出 `GOAL.md`、`DONE.md`，`AGENTS.md` 与 `CONTRIBUTING.md` 被修改；`AGENTS.md` 除新增一节与归口一行外无其它 diff。
- **进度**：已完成（2026-12-07 00:20，ZCode agent；验证证据见 `DONE.md` 的 [T-001]）。未提交。

##### T-002 打卡索引与连胜重写（修复非法排期死循环）· 已完成 · G-001

- **证据**：HEAD `src/logic/streak.ts:51-60`，custom 习惯逐日回溯 `for (let step = 0; ; step++)` 没有上界——`days` 里没有 1..7 的合法值时永远等不到「应执行日」；`:69` weekly 的 `while (weekCount(...) >= times)` 在 `times <= 0` 时同样无界。两者都会卡死主线程。【实测】在未修复代码上跑新用例：vitest worker 卡死，37.34 s 后被强杀（退出码 124）。性能：`habitMetOnDay` / `weekCountFor` / `currentStreak` 每次调用都 filter 整张 `checkIns`【复核 HEAD 代码】；统计页热图是「每个习惯 × 91 格 × 全表扫描」（`src/components/Heatmap.tsx:43-50,52-80`【复核】）。
- **方案（已做）**：新增 `src/logic/checkInIndex.ts`——按「习惯 × 本地日期」单遍建表，按数组引用 + 长度缓存（`checkInIndexOf` :121），依赖 store 的不可变更新约定（已 grep 确认生产代码没有原地修改 `checkIns`）。`checkin.ts`、`streak.ts` 改为整数日序号运算，所有循环只在有限的打卡日表上推进（`streak.ts` 的 `customCurrent` :85、`weeklyCurrent` :106）；对外签名不变。`src/store/habitSelectors.ts` 改走索引（:68-93）。新增 `src/testSupport/`（`random.ts` 的 mulberry32、`env.ts` 的 processEnv）。重写过程中我自己写错过两处（`duePrefix` 前缀表差一位、`bestStreak` 区间闭开），都被新加的差分测试抓到。
- **验收**：
  - 差分测试：`src/logic/streak.test.ts:430` 起把重写前的逐日回溯算法原样留作参考实现，1200 组随机数据（含墓碑、同日重复、乱序）逐一相等，并在 4 个时区（含夏令时切换周，且断言时区偏移确实变了）重复；`src/logic/checkin.test.ts:293` 起对 `dayCheckInsFor` / `weekCountFor` / `habitMetOnDay` / `habitDoneOnDay` / 完成比例做同样差分。
  - 防御用例：`src/logic/streak.test.ts:150` 起 3 个（无合法星期 → 0；混入非法星期只认合法的；weekly `times <= 0` → 0）。
  - `npx vitest run src/logic/streak.test.ts src/logic/checkin.test.ts` → streak 23 个（原 17）、checkin 25 个（原 22）通过；全量 `npm test` 1,390 通过。
- **性能【实测】**。方式：esbuild 把 HEAD 版与工作区版的 `logic` 同时打包，Node 直接运行；数据 = H 个习惯（50% daily、20% weekly×3、30% custom 一三五，其中 15% counter），每习惯 ⌈C/H⌉ 条、每天 1 条、10% 墓碑；每场景取 7 次最小值。「冷」= 每次用 `slice()` 得到新数组（store 变更后的首次渲染，需重建索引）；「热」= 同一数组（打卡未变时的重复渲染，索引命中）。测量时点为本任务完成时，之后的 T-005 不涉及这些路径、未重测；新旧实现在全部数据上结果逐一相同。脚本放在 OS 临时目录、未入库（已删，补固化见 T-016）。

  | 场景 | 习惯 / 打卡条数 | 旧 ms | 新·冷 ms（提速） | 新·热 ms（提速） |
  |---|---|---|---|---|
  | 统计页热图（习惯 × 91 格） | 10 / 5,000 | 16.9 | 1.33（12.7×） | 0.69（24×） |
  | 今日页（连胜 + 完成 + 简报） | 10 / 5,000 | 2.02 | 0.43（4.7×） | 0.02（133×） |
  | 月度海报（31 天 × 全习惯） | 10 / 5,000 | 12.6 | 0.69（18.3×） | 0.21（61×） |
  | 统计行（连胜 + 最佳） | 10 / 5,000 | 3.26 | 0.67（4.9×） | 0.03（126×） |
  | 统计页热图 | 20 / 10,000 | 51.7 | 2.45（21.1×） | 1.38（37×） |
  | 今日页 | 20 / 10,000 | 3.56 | 0.90（4.0×） | 0.01（297×） |
  | 月度海报 | 20 / 10,000 | 26.7 | 1.47（18.1×） | 0.40（66×） |
  | 统计行 | 20 / 10,000 | 7.27 | 0.99（7.3×） | 0.03（249×） |
  | 统计页热图 | 30 / 50,000 | 309 | 7.93（38.9×） | 2.45（126×） |
  | 今日页 | 30 / 50,000 | 25.7 | 6.14（4.2×） | 0.02（1144×） |
  | 月度海报 | 30 / 50,000 | 154 | 6.19（24.9×） | 0.71（216×） |
  | 统计行 | 30 / 50,000 | 41.8 | 5.89（7.1×） | 0.14（290×） |

- **注意**：索引返回的数组是内部数据，调用方只读（`dayCheckInsFor` 头注释已写）；原地修改 `checkIns` 数组会让缓存过期（长度变化会自动重建，同长度原地改字段不会）。
- **改动文件**：`src/logic/checkInIndex.ts`（新）、`src/logic/checkin.ts`、`src/logic/streak.ts`、`src/store/habitSelectors.ts`、`src/logic/streak.test.ts`、`src/logic/checkin.test.ts`、`src/testSupport/random.ts`、`src/testSupport/env.ts`（后两类中的 `checkin.ts`、`checkin.test.ts` 与 T-005 共用）。
- **进度**：已完成（2026-12-06 23:40 – 12-07 00:00；2026-12-07 追溯登记）。未提交。

##### T-003 读档时修复非法排期，而不是放行或丢习惯 · 已完成 · G-001

- **证据**：HEAD `src/storage/adapter.ts:184-196`，宽松谓词对 custom 只查 `Array.isArray(f.days)`；`:316-331` 只兜底空 `days`——`[0, 8, 9]` 这类非法值原样进入内存，随后触发 T-002 的死循环。【实测】新用例在未修复代码上红：`sanitizeState` 返回 `{ type: 'custom', days: [0, 8, 9] }`。另：weekly `times` 非法时整个习惯被丢弃（历史成了孤儿）；合并侧 `merge.ts` 的 `clampHabit` 另写一份、同样只兜底空 `days`（两处规则已经漂移）。
- **方案（已做）**：新增 `src/logic/habitFrequency.ts`（`isValidWeekday`、`repairCustomDays`、`repairFrequency`）。严格校验 `adapter.ts:123` 复用 `isValidWeekday`；宽松清洗 `adapter.ts:184`（谓词）与 `:315`（修复）；`src/sync/merge.ts:50` 的 `clampHabit` 改用同一规则。custom days：去重保序、只留 1..7，全部非法 → 工作日；weekly times 非法 → 每周 1 次（原来丢掉整个习惯，见 D-05）。
- **验收**：`src/storage/adapter.test.ts:254`（全非法 → 工作日；`[3, 0, 1, 7.5, '2']` → `[3, 1]`；非数组 → 工作日；weekly `times: 0` → 1 且习惯保留；排期类型本身损坏的仍然丢弃）；`npx vitest run src/storage src/sync` → 20 文件 / 245 用例通过；全量 1,390。
- **改动文件**：`src/logic/habitFrequency.ts`（新）、`src/storage/adapter.ts`、`src/storage/adapter.test.ts`、`src/sync/merge.ts`。
- **进度**：已完成（2026-12-06 23:54；追溯登记）。未提交。

##### T-004 读档失败时禁止同步，防止覆盖本地存档 · 已完成 · G-001

- **证据**：HEAD `src/sync/useSync.ts:299` 只判 `hydrated` 与 `needsUpgrade`。读档失败时 `src/store/persistence.ts:86-90` 已把 `hydrated` 置 true 并挂起持久化，于是启动 2 s 后的自动同步照常执行：`importData` 会恢复持久化，把只是暂时读不出来的本地档用「空态 ∪ 远端」覆盖，无需用户任何操作。【实测】新用例在未修复代码上红：`fetch` 被调用 2 次。
- **方案（已做）**：`src/sync/useSync.ts:301-302` 同步前加 `loadFailed` 守卫，静默拒绝（与 `needsUpgrade` 同口径：不发请求、不报错）。
- **验收**：`src/sync/useSync.test.ts:125`（`loadFailed: true` → `ok === false`、`fetch` 零调用、状态保持 idle）；全量 1,390。
- **改动文件**：`src/sync/useSync.ts`、`src/sync/useSync.test.ts`。
- **进度**：已完成（2026-12-06 23:54；追溯登记）。未提交。

##### T-005 本地日口径：不再把 UTC 日期前缀当成本地日 · 已完成 · G-001

- **证据**（【实测】两个新用例在未修复代码上红）：
  1. `appStore.ts` 的 `useRepairBrick` 用 `createdAt.slice(0, 10)`（HEAD :410）当创建日——UTC+8 下凌晨 0–8 点创建的习惯被算成前一天创建，给「习惯还不存在的日子」补签会被放行。
  2. `habitActiveOnDay`（HEAD `checkin.ts:141-142`）用 `new Date(iso)`：纯日期时间戳按 UTC 零点解析，西半球落到前一天。
  3. 导出文件名与「导出日期」取 UTC 日期：`src/pages/Stats.tsx`（HEAD :130、:168）、`src/components/ArchiveDataPanel.tsx`（HEAD :35）——早上 8 点前导出会写成昨天。
- **方案（已做）**：`src/logic/dates.ts:41` `parseTimestamp`（纯日期按本地零点）与 `:46` `localDateKeyOf`；调用点 `src/logic/checkin.ts:131-132`、`src/store/appStore.ts:411-412`、`src/logic/buildingArchive.ts:113-115`、`src/pages/Stats.tsx:131,169`、`src/components/ArchiveDataPanel.tsx:36`（改用 `todayKey()`）。
- **验收**：`src/store/appStore.test.ts:317`（TZ = Asia/Shanghai + 假时钟）、`src/logic/checkin.test.ts:386`（TZ = America/New_York）；全量 1,390。无需设计记录（只修正日期取值，没有视觉或文案设计变化）。
- **改动文件**：`src/logic/dates.ts`、`src/logic/checkin.ts`、`src/logic/checkin.test.ts`、`src/store/appStore.ts`、`src/store/appStore.test.ts`、`src/logic/buildingArchive.ts`、`src/pages/Stats.tsx`、`src/components/ArchiveDataPanel.tsx`。
- **进度**：已完成（2026-12-07 00:02；追溯登记）。未提交。

##### T-006 同步：展台上撤下 / 移走的建筑被旧设备合并复活；沙盘删除没有墓碑 · 已完成 · G-001

- **证据（修复前）**：HEAD `c557a82` 的 `src/sync/merge.ts:254-313` `mergeShowcaseSandboxes`，落位按 blueprintId 做「远端 ∪ 本地、本地优先」（`:269-270`）。设备 A 撤下或移走一座建筑后，未同步的设备 B 合并时把它加回来，A 再同步时又并回去——用户的操作被撤销。沙盘删除：`:252` 注释自述「已知限制：沙盘删除没有墓碑，远端旧数据可能把已删沙盘复活」。【复核】代码走查推演，复现用例见下。
- **方案（已做）**：落位新增可选字段 `placedAt`（`src/types.ts:149`），落位 / 拖拽 / 旋转时打时间戳（`src/store/appStore.ts:279,449-451,473,546,656`）；新增两类删除墓碑 `showcaseTombstones`（按蓝图记撤下时间）与 `deletedSandboxes`（`src/types.ts:231-233`）：收拢建筑（`appStore.ts:520`）、删除沙盘（`:584`）时写入，重新上架时清掉（`:549`）。纯逻辑集中在新增的 `src/logic/showcaseTombstones.ts`（103 行）。合并（`src/sync/merge.ts:252-345`）：先按墓碑过滤两侧再做并集（`:258`）；同一建筑有多个落位时时间戳新者胜（`:285`）；跨沙盘重复保留最新的那次（`:301`）；两侧沙盘全被清空时回落到未被删除的默认沙盘（`:332`）。存档白名单（`src/store/serializeState.ts:29-30,60-61`）、严格校验与宽松清洗（`src/storage/adapter.ts:219-270,321-327,523,704-705`）同步补齐。
- **验收**：`src/sync/merge.test.ts:745` 起 9 个用例（撤下后两个方向都不复活、重新上架保留、跨沙盘移动不回弹、删沙盘不复活、同建筑落位新者胜、无时间戳旧档保持本地优先且遇墓碑则墓碑胜、不凭空多出字段、同一蓝图两个墓碑取更晚、两侧沙盘全清空时回落）；`src/store/showcaseSandbox.test.ts:222` 起 5 个；`src/store/serializeState.test.ts:46`；`src/storage/adapter.test.ts:414` 起 2 个。全量 `npm test` 139 文件 / 1,407 用例。
- **注意**：旧客户端不认识墓碑与新字段，在旧客户端上仍会看到复活，升级后收敛。没有时间戳的落位（旧档 / 旧客户端写的）视为最早。
- **进度**：已完成（2026-12-07 00:25 认领，00:33 完成；验证证据见 `DONE.md` 的 [T-006]）。未提交。实现中自己引入并被测试抓到 3 个问题（`mergeTombstones` 同一蓝图取值、自动排列丢时间戳、沙盘全清空时的空引用），均已修并各有用例。

##### T-007 同步：其余没有墓碑的删除 · 已完成 · G-001（低优先）

- **证据（修复前）**：HEAD `c557a82` 的 `src/sync/merge.ts:353-356` foundationNotes 是「本地优先的并集」——清空铭言（存空串）后，旧设备把旧文字推回来，两端永不收敛；`:361-372` reminderLog 取并集——已删习惯的「跳过今天」记录随合并复活（本地删除习惯时已清理）。【复核】复现用例见下。
- **方案（已做）**：铭言新增可选的写入时间表 `foundationNoteUpdatedAt`（`src/types.ts:237`），`setFoundationNote` 每次写入（含清空）都记录时间（`src/store/appStore.ts:205`）。合并时带时间戳的新者胜（`src/sync/merge.ts:234` `mergeFoundationNotes`），两侧都没有时间戳时保持本地优先；提醒记录只为合并后仍然存在的习惯保留（`merge.ts:410`）。存档白名单（`src/store/serializeState.ts:32,64`）、校验与清洗补齐；「按键取较晚时间戳」改名为通用的 `latestTimestamps`，与展台墓碑共用。
- **验收**：`src/sync/merge.test.ts:948` 起 5 个用例（清空后两个方向都保持清空、清空之后再写不被抹掉、旧档保持本地优先、不凭空多出字段、已删习惯的提醒记录不复活）；`src/store/appStore.test.ts:521`；`src/store/serializeState.test.ts`；`src/storage/adapter.test.ts:467` 起 2 个。全量 `npm test` 139 文件 / 1,416 用例。
- **进度**：已完成（2026-12-07 00:38 认领，00:41 完成；验证证据见 `DONE.md` 的 [T-007]）。未提交。

##### T-008 量化习惯的连胜口径与完成口径不一致 · 待验收 · G-001

- **证据**：连胜按「当天有任何有效记录」计一天（HEAD `streak.ts:5-12` `ownCheckIns`；现在的日期表同口径），而完成态要求当日累计 ≥ `targetValue`（`checkin.ts` 的 counter 分支）；`src/store/appStore.ts:245-246` 连击里程碑修复砖在当天未达标时也会发放。【复核】无设计记录可查（在 `design/`、`docs/`、`CHANGELOG.md` 检索「量化 / counter × 连胜」无条目）。是否属于设计意图未知。
- **方案（若维护者确认要改）**：索引里为量化习惯派生「达标日表」（按 `targetValue` 缓存），连胜只数达标日。可见影响：部分用户的连击数字会下降。
- **验收**：新增差分与防御用例；`npm test` 全绿。
- **进度**：2026-12-07 维护者选择「当天达标才计入连胜」。按 Q-01 落实，先登记可见口径变化的设计记录。
  - 2026-12-08 由 codex 认领。维护者确认显式补签恢复连胜，实际量化数值照旧。先准备设计记录与红例，T-031 的独立验收完成后接入共享工作树。
  - 【复核】按 D-20261209-001 实现达标日索引、保留真实累计值的补签事实，以及量化同日里程碑去重。已登记设计记录并保持 `proposed`，待人工审核。
  - 【实测】Terra 验红 5 例，修复后定向 124 例全绿，新增种子差分测试通过。主代理五项独立全绿，143 文件 / 1,464 用例。记录、同步及历史限制见 `DONE.md` [T-008]。

##### T-009 补签 30 天窗口改为由 store 强制 · 已完成 · G-001

- **证据（修复前）**：`src/logic/repairBricks.ts:82` `isWithinRepairWindow` 没有任何生产调用方；窗口只在界面层限制（`src/pages/stats/StatsMetricsView.tsx:65`）；`appStore.ts` 的 `useRepairBrick` 只拒绝未来日期与早于创建日。【复核】grep 结果。
- **实现要点**：拒绝顺序定为「早于创建日 → 超出窗口 → 未来 → 已打卡」：日期在习惯创建之前时，`before-creation` 对用户更准确（A12 用例因此无需改动）。新增拒绝原因 `out-of-window`，复用既有的 `t.stats.repairLimitToast` 文案（无需新增 zh / en 文案）。
- **顺带修掉的两个时间炸弹用例**：`useRepairBrick consumes a brick…` 与 `F8：跨月后第一次补签…` 用写死的 2026-08-20 当“过去日期”，此前能过只是因为 store 不强制窗口。已把它们冻结在 2026-09-01（`vi.useFakeTimers` + `finally` 还原），断言一字未改。**这是一个通用教训：测试里不要用相对真实时钟的写死日期。**

- **方案**：`useRepairBrick` 内调用 `isWithinRepairWindow`，界面限制保留；新增拒绝原因需同步补 zh / en 文案。
- **验收**：先写失败用例（31 天前 → 被拒绝且不扣库存）；`npm test` 全绿；`npx tsc --noEmit` 零错误。
- **进度**：已完成（2026-12-07 00:48 认领，01:05 完成；验证证据见 `DONE.md` 的 [T-009]）。未提交。

##### T-010 剩余模块的边界审计 · 已完成 · G-001

- **范围（本会话未读或未审）**：`src/storage/` 的 `archive.ts`（595 行）、`archiveZip.ts`（272 行，手写 ZIP）、`archiveManifest.ts`（256）、`backups.ts`（146）、`petBlueprintMigration.ts`（323）；`src/logic/` 的 `habitImport.ts`（346）、`yearbook.ts`（630）、`buildingArchive.ts`（372，只改过 1 处）、`blueprints/manifest.ts`、`contentPackKit.ts`；`src/sync/` 的 `webdav.ts`（283）、`providers.ts`（161）、`diagnose.ts`（561）；`src/store/` 的 `timerStore.ts`（190）、`reminderStore.ts`（82）与 `appStore.ts` 其余 action。
- **已记下的疑点（均【推断】，未验证）**：
  - S-01 v1 → v2 迁移给找不到对应全勤块的日期生成 `migrated-<日期>` 块并投影进当前蓝图（`adapter.ts` `migrateV1toV2`），可能凭空多出积木。
  - S-02 合并时修复砖取 `max(local, remote)`（`merge.ts:346`）：一端花掉的砖会被另一端补回，是否设计意图未知。
  - S-03 `initPersistence` 里 `adapter.load()` 若 reject：`persistenceStarted` 已置 true、`hydrated` 永不为 true，应用是否卡在加载态未验证。
  - S-04 `mergeCheckIns`（`merge.ts:98` 起）用合并后的习惯 `kind` 判断是否量化：一端改过习惯类型时口径可能变化。
  - S-05 `tauriStorage.save` 重命名失败后保留的 `.tmp` 文件会累积（`tauriStorage.ts:77-83`，【复核】）。
  - S-06 系统时钟回拨到更早月份会再次发放月度额度（`repairBricks.ts` `refreshMonthlyAllowance`，【复核】；上限 4 块）。
- **方案**：逐个读、对每个可疑点先写复现用例确认；确认的 bug 各开新任务 ID 修，排除的写明依据。
- **验收**：每个结论在本任务进度里写「确认 / 排除 + 依据（file:line 或用例名）」。
- **进度**：2026-12-07 10:49 由 codex 认领并直接审计。此前子代理未产出结论。【实测】五项门禁、HEAD 和 42 项未提交变更与交接匹配。Vitest 在 Windows 沙箱默认临时目录重命名失败，改用仓库忽略的进程级临时目录后全绿。
  - S-01【复核】历史规格记录了合成 ID，实际 v1 可在没有空槽时成功领取全勤（`git show 1b2e537^:src/store/appStore.ts` 的 `checkInDay`）。`migrateV1toV2` 对无落位领取写入当前蓝图，`rebuildBuilds` 会据此生成从未落位的积木。登记 T-036。
  - S-02【复核】确认旧库存能补回已消费的修复砖。`src/sync/merge.ts:392` 与 `merges repairBricks with math.max` 固定了此行为，历史设计 `docs/superpowers/specs/2026-09-30-blockhabit-optimization-design.md:287,533` 明确将其列为取舍。上限是库存容量；同一旧快照反复参与时的累计次数另受同步时序影响。
  - S-03【复核】`src/store/persistence.ts:76-111` 在 adapter 拒绝时只会放行 `persistenceReady`，水合状态和后续恢复入口都跳过。登记 T-034 做回归。
  - S-04【复核】生产入口允许改型，改为普通或专注后，合并用新类型把量化历史的同日多次步进合成一条。登记 T-037。
  - S-05【复核】`src/storage/tauriStorage.ts:72-83` 每次重命名失败保留独立 `.tmp`；历史设计 `docs/superpowers/specs/2026-11-10-blockhabit-optimization-plan.md:196` 明确保留失败快照供恢复。清理时机仍需检查，尤其是恢复成功后的行为。
  - S-06【复核】`src/logic/repairBricks.ts:49-53` 把较早的月份当成新月。登记 T-035 做回归。
  - 档案导出【复核】桌面端查找最终目录名时仍可收到取消；查重完成后直接提交。登记 T-039。
  - 【实测】T-036…T-039 的 6 个失败用例均已转绿并过全量门禁。存档损坏备份、旧档纯日期、习惯导入格式、自检和首次同步另有边界问题，已登记 T-040…T-044。
  - 【实测】T-040…T-044 修复前 13 个新用例失败，修复后 11 文件 / 223 用例通过，待全量门禁。另登记跨日提醒 T-045 与水合后清理计时 T-046。
  - 【实测】2026-12-07 11:19，T-034…T-046 全部通过五项门禁。基线 140 文件 / 1,423 用例，最终 142 文件 / 1,447 用例。证据见 `DONE.md` [T-010]。

| 疑点 | 最终结论与证据 |
|---|---|
| S-01 | 【实测】确认。无落位领取同步后会生成积木，双日期匹配也可重复关联同一块。T-036 修复，见 `src/storage/adapter.test.ts:381,391,411`。 |
| S-02 | 【复核】确认是已写明的库存取舍。现有 `merges repairBricks with math.max` 用例和历史规格 §7 共同约束现行行为。消费事件账本属于后续产品与同步设计决策。 |
| S-03 | 【实测】确认。适配器拒绝时旧实现跳过水合。T-034 进入既有失败状态且保留导入恢复，见 `src/store/persistence.load-rejection.test.ts:5`。 |
| S-04 | 【实测】确认。改型会压掉同日量化记录。T-037 保留带数值的历史事件和墓碑，见 `src/sync/merge.test.ts:250`。 |
| S-05 | 【实测】确认连续失败累积。T-038 保留本适配器最近的完整暂存，写出替代后清理；过去进程遗留与清理失败文件仍可供手工恢复。见 `src/storage/tauriStorage.test.ts:116`。 |
| S-06 | 【实测】确认跨月回拨重复发放。T-035 固定最近实际结算月份，见 `src/logic/repairBricks.test.ts:42`。 |

| 模块 | 审计处置与依据 |
|---|---|
| `storage/archive`、`archiveZip`、`archiveManifest` | 【实测】T-039 修复桌面提交前取消，T-041 修正日期。ZIP 的 STORE 降级、DEFLATE 解压、CRC 与 UTF-8 由 `src/storage/archive.test.ts:73,91,101` 覆盖。它是导出端 ZIP32，入口只生成固定数量的内部路径。 【复核】`archiveManifest.ts:86` 的解析器目前只被测试使用，恢复主入口读取状态 JSON。 |
| `storage/backups`、`petBlueprintMigration` | 【实测】T-040 守住旧原件与手动备份结果。旧桌宠保留迁移，容量不足、只剩事实、墓碑与全完成由 `src/storage/petBlueprintMigration.test.ts:128,144,222` 覆盖。 |
| `logic/habitImport`、`yearbook`、`buildingArchive` | 【实测】T-042 校正损坏行，T-041 校正三处落成日期。闰年、全勤墓碑与按容量判定落成由 `src/logic/yearbook.test.ts:181,215,294`、`src/logic/buildingArchive.test.ts:170,404` 覆盖。 |
| `logic/blueprints/manifest`、`contentPackKit` | 【实测】未来内容拒绝、v4 兼容与原始字节保护由 `src/storage/contentVersion.test.ts:79,103,154` 覆盖。 【复核】内容包脚手架只有测试消费者，保留政策仍为 Q-12。 |
| `sync/webdav`、`providers`、`diagnose` | 【实测】T-043 / T-044 修复条件创建、读回错误与不确定写入的清理，且既有本机双设备模拟通过。 【复核】`switchProvider` 只有测试消费者，生产仍用用户填写的地址。真实第三方服务器兼容性未走查。 |
| `store/timerStore`、`reminderStore`、`appStore` | 【实测】T-045 / T-046 验证跨日待办与水合后的孤立会话清理。专注恢复、TTL 和旧调用的空集合守卫由 `src/logic/focusSession.test.ts:359,405` 覆盖。 【复核】全勤与撤销沿用事实投影，库存合并引用 S-02，量化连胜政策仍为 Q-01。 |

##### T-011 React 层性能：热图、今日页、统计页、月度海报 · 已完成 · G-001

- **证据**：逻辑层已由 T-002 提速，本任务处理渲染层的重复派生。`src/components/Heatmap.tsx:72-73` 先算比例再判断是否未来格子（未来格子白算）【复核】；`:142-145` 每格内联 ref 回调【复核】。【子代理】`Heatmap.tsx:43-50,52-80`；`pages/today/TodayHabitSections.tsx:47-50` 渲染体内无 memo；`App.tsx:57-59` 订阅 habits / checkIns / builds 且 `:356-366` 传内联回调，10K / 20 习惯时每次打卡渲染约 12–15 ms 冗余扫描；`pages/stats/StatsMetricsView.tsx:40-77,111-115`；`pages/Stats.tsx:61-78` 手账视图下仍计算 rows（7–64 ms）；`MonthlyPosterModal.tsx:212-214,265-271` 换一句引言就重算整月并重绘 2K 画布，54 ms（10K / 20）、224 ms（50K / 30）。
- **方案**：热图跳过未来格子、卡片 memo、稳定回调、用事件委托替代逐格 ref；海报把矩阵与连胜移入 `useMemo`。不改像素与动效。
- **验收**：现有组件测试全绿；新增用例断言未来格子零计算；手动走查统计页 / 今日页无视觉变化（需人工验收）。
- **进度**：2026-12-07 由 codex 认领。【实测】五项门禁与 T-015 快照对账一致，147 文件 / 1,460 用例，HEAD `c557a82`，82 项变更。先新增回归并记录热图、今日卡片、统计视图和月度海报的现行口径。
  - 【实测】基线定向 4 文件、5 失败 / 12 通过。周三一周热图查 7 天，今日卡片在只替换编辑回调时重算，手账更新仍算指标连胜，换海报引言重复计算 30 格和连胜。
  - 【复核】透明未来格的旧提示可能包含已有周配额或未来时间戳同步产生的完成信息。首屏跳过完成度查询，悬停或聚焦未来格时沿用旧提示，保留 D-20261110-013 的逐格可达性。
  - 【实测】周三一周热图首屏 7 → 3 次查询，换引言的比例/连胜查询 30/1 → 0/0，只换今日卡片回调或更新手账视图时对应连胜查询 1 → 0。定向绿 4 文件 / 17 用例，保留既有断言。
  - 【实测】Chrome 中 30 习惯 / 5 万条打卡的指标页暖机后挂载中位数 42.1 → 26.5 ms，手账更新 10.2 → 1.4 ms，换海报引言 2.0 → 0.2 ms。今日与统计页 DOM 对照匹配，补签入口、未来格禁用和键盘焦点一致，海报两条引言的受控画布像素匹配。完整口径见 `DONE.md` [T-011]。
  - 【实测】五项门禁全绿，149 文件 / 1,465 用例；进入待验收，保留任务原定的统计页 / 今日页维护者走查。未提交。
  - 【复核】2026-12-08 维护者确认以已有 Chrome 前后对照和门禁为 T-011 验收依据。已验收，代码未提交。

##### T-012 桌宠窗口改为事件驱动渲染 · 待验收 · G-001

- **证据**：`src/pet/PetWindow.tsx:59` `DRAW_FPS_MS = 16`；`:196-202` `tick` 第一句就是 `requestAnimationFrame(tick)`，没有可见性或减弱动效检查；`:392` 常驻启动；桌宠缺省视为开启（`src/types.ts:186-187`）【复核】。【子代理】窗口启动即创建；至少 95% 的帧像素完全相同；实测 0.012 ms JS + 114 次上下文调用 / 帧，约 6,800 次 / 秒；眨眼 120 ms 每 2.4–5.4 s 一次、待机动作 900 ms 每 7–13 s、走动 1.2–2.4 s 每 6–16 s。耗电来自合成器唤醒而非 JS（推断）。
- **方案**：静止时只画一次，用 `setTimeout` 排到下一个事件（眨眼、决策、待机动作、碰撞结束）；只在动画进行中使用 rAF。像素输出必须不变。
- **验收**：新增纯逻辑单测（下一事件时刻的计算）；`npm test` 全绿；手动走查桌宠眨眼 / 走动 / 点击无异常（需人工验收）。
- **进度**：2026-12-07 由 codex 认领。【实测】固定时钟下，修复前前 2 秒静止绘制 125 次，至第一轮眨眼结束共 150 次。实际 Chrome 的 96×128 画布在固定 18 秒时间轴上有 1,125 次清屏，已记录 26 个时点的像素哈希。已改为按下一事件调度，待复跑对比。
  - 【复核】`src/pet/PetWindow.tsx` 将眨眼、走动决策、待机动作、气泡结束、主题与交互变化接到同一调度。姿势、画布渲染和持续时间沿用原实现。纯调度见 `src/pet/petFrameTiming.ts`。
  - 【实测】`paints the resting pixels once and wakes at both ends of the first blink` 修复前计数 125 / 140 / 150，修复后 1 / 2 / 3。定向 6 文件 / 17 用例。新增 4 个用例，保留既有断言。
  - 【实测】实际 Chrome，96×128，固定 16 ms 时间步长与随机数，在 18 秒内抽样 26 次，统一栅格条件下像素 SHA-256 全相同，清屏 1,125 → 285，减少 74.7%。首次逐帧读回出现 2 个静止样本差异，统一栅格重测消失，默认设置单次读取 2,000 ms 的样本也一致（125 → 1 次清屏）。普通预览点击通过，浏览器无页面错误。
  - 【实测】五项门禁全绿，144 文件 / 1,451 用例；`PetWindow.tsx` +67 / −10，另增调度模块和两份测试。 【复核】保留 Windows 原生窗口的眨眼、走动和点击人工验收，预览测量只覆盖固定时钟与 Chrome。未提交。

##### T-013 展台：占地足迹缓存与拖拽分配 · 已完成 · G-001

- **证据**：`src/logic/showcase.ts:159-208` `canPlaceModel` 对每个候选位置、每个已有落位重算 `getRotatedFootprint`（`:122`，对全部 blocks 做 map + 两次遍历）；`:257-306` `findNextAvailablePlacement` 两轮网格扫描【复核】。【子代理】拖拽时每个 pointer-move 事件产生约 298 KB 垃圾；`src/render/showcase/canvas.ts:180-203` 每次绘制 5,368 次上下文调用（9 个模型 1,324 个立方体）。
- **方案**：足迹按 blocks 数组引用缓存（蓝图数据是静态模块数据）。
- **不做**：剔除被完全遮挡的立方体（D-06）。
- **验收**：`src/logic/showcase.test.ts` 全绿；新增差分用例（随机落位下缓存前后 `canPlaceModel` 结果一致）。
- **进度**：已完成（2026-12-07 00:45 认领，01:00 完成；子代理两次因额度/限流失败后由主控实现；验证证据见 `DONE.md` 的 [T-013]）。未提交。

##### T-014 保存与启动路径、后台定时器 · 已完成 · G-001

- **证据**：`src/storage/tauriStorage.ts:65-85` 每次保存 5 次 IPC 往返（appDataDir ×2、mkdir、writeTextFile、rename）【复核】；`src/components/TrayMenu.tsx:21-38` 托盘菜单窗口只为读语言与主题而整档 load + 校验【复核】；`src-tauri/tauri.conf.json` 配了 4 个窗口（main、tray-menu、pet、pet-menu），都不指定 url、共用同一个入口【复核】；`src/app/TimerWatcher.tsx:49` 1 Hz interval 常驻（没有会话也在跑）【复核】；`src/logic/useTodayKey.ts:15` 10 s 轮询，4 处实例化【复核】。【子代理】整档解析 + 校验 5 ms（1 万条）、26 ms（5 万条）；一次保存 stringify 2.4 ms（10K，1.45 MB）到 14 ms（50K，7.3 MB）。
- **方案**：缓存 appDataDir、首次成功后跳过 mkdir；托盘菜单只读设置；`TimerWatcher` 没有会话时不轮询。
- **验收**：`src/storage/tauriStorage.test.ts`、`src/store/persistence*.test.ts` 全绿；新增用例断言 IPC 调用次数下降。
- **进度**：2026-12-07 由 codex 认领。【复核】本机已安装的 Tauri JS `path.js:731` 显示 `join` 也走 IPC，因此保存入口现有 6 次调用，旧轨迹的 5 次口径少计了 `join`。先实测保存、托盘只读和空闲计时入口，再优化。
  - 【实测】修复前，连续 3 次保存发出 appDataDir 6 次、join 3 次、mkdir 3 次、write 3 次、rename 3 次。5 个回归失败，另验证了受损备份进入托盘时会写辅助备份、无会话仍启动 1 Hz、两个日期消费者使用两只定时器。
  - 【复核】`src/storage/tauriStorage.ts:23,79` 同一适配器共享路径解析和目录准备，临时写失败后可重试，继续以唯一临时文件原子替换。托盘经 `src/storage/appearance.ts:7` 单次读取兼容存档，只提取语言和主题，保留 JSON 解析与最小兼容性检查。
  - 【实测】新适配器首次保存 6 → 5 次 IPC，目录已准备后的保存 6 → 2 次，连续三次 18 → 9 次。调用次数使用 Tauri JS API mock 计数，并逐项复核包装函数对应的 IPC。桌面托盘回归使用真实 JS 文件系统包装函数验证单次读 IPC；受损原档保持原样。
  - 【实测】空闲专注定时器 1 → 0，开始/取消会话时分别启动/停止，两个日期消费者 2 → 1，并在聚焦时同步刷新跨午夜日期。新增 7 个回归，定向 4 文件 / 20 用例，全量五项门禁通过，146 文件 / 1,458 用例。保留既有断言。
  - 【复核】2026-12-07 由 codex 完成。实测口径及改动量见 `DONE.md` [T-014]。未提交。

##### T-015 建造场景的每帧分配清理 · 已完成 · G-001

- **证据**（【子代理】）：`src/render/BuildScene.tsx:326-341` 每次进入建造页播级联【复核】；`sceneMotion.ts:63-82`；`isoGround.ts:14-39` 每帧两遍 `groundBoundsOf`；`buildscene/sceneDraw.ts:49,67,86-102`；`isoCube.ts:132,349-359`。每帧 0.13–0.15 ms JS、748–848 次上下文调用、60–114 KB 垃圾；城堡 7 层 220 帧 3.67 s，机器人 / 火箭 12 层 371 帧 6.19 s（减弱动效时会跳过，`BuildScene.tsx:330`）。
- **方案**：只做分配清理（预计算包围盒、复用对象）；不动动画时长与帧数（D-07）。
- **验收**：`src/render/` 现有测试全绿；用 T-016 的基准对比每帧分配量。
- **进度**：2026-12-07 由 codex 认领。先用同一蓝图、时间序列和画布接口记录级联绘制及分配的基线，再调整静态几何与逐帧绘制。
  - 【实测】改动前已用 esbuild 固定 Node 测量与 Chrome 画布对比的入口。定向基线 1 失败 / 1 通过，已落位积木每帧重新投影，并为每块分配独立选项。级联快落、回弹与收尾续帧断言已在基线通过。
  - 【实测】实现后 `src/render` 20 文件 / 210 用例通过。单块透视场景首次前后对比有 2 个哈希差异，旧版与自身独立重跑也出现 2 个差异。后续复核统一画布读回设置。
  - 【复核】`src/render/BuildScene.tsx:73,150` 按蓝图、旋转和放置进度派生地基、阴影、落位坐标与上方邻块，帧循环共用场景引用和当前帧的积木选项。普通精灵路径延后轮廓分配。级联落下、回弹和收尾时钟沿用原时间轴。
  - 【实测】按 T-016 的 esbuild / Node 方式，暖机后的相同级联中，城堡、机器人、火箭的每次绘制 JS 堆分配中位数分别减少 53.4%、55.2%、53.8%。统一 Chrome 主画布和精灵读回设置后，640×480 的 106 个样本和 569,807 条画布操作全部相同，完整级联续帧仍为 221 / 372 / 372。
  - 【实测】新增 2 个回归，定向红 1 失败 / 1 通过，绿 20 文件 / 210 用例。五项门禁全绿，147 文件 / 1,460 用例。既有断言保留。【复核】2026-12-07 由 codex 完成，完整指标与口径见 `DONE.md` [T-015]。未提交。

##### T-016 性能基准固化为可复跑脚本 · 已完成 · G-001

- **证据**：T-002 的对比基准脚本放在 OS 临时目录、未入库，后来者无法复跑那些数字。
- **方案**：`scripts/bench-logic.mjs`（只测当前实现，输出冷 / 热两档），不引入新依赖（esbuild 已随 vite 安装）；README 写明口径。
- **验收**：`node scripts/bench-logic.mjs` 可运行；数字写回本文件。
- **进度**：已完成（2026-12-07 00:45 认领，01:00 完成；验证证据见 `DONE.md` 的 [T-016]）。未提交。

##### T-017 测试共享夹具与挂载工具 · 已完成 · G-001

- **证据**（【子代理】AST 统计，基线 139 文件 / 21,512 行）：习惯工厂 11 份 + 3 份相同字面量；打卡工厂 16 份（6 种签名、3 种默认时间）；DayClaim 工厂 5 份；PlacedBlock 构造 9 处；AppState 工厂 9 份；store 重置 8 份约 114 行；canvas 假上下文 4 份（`BlueprintThumb.test.tsx:15`、`BuildingArchiveModal.test.tsx:19`、`buildingArchiveCanvas.test.ts:35`、`yearbookCanvas.test.ts:37`）；React 挂载样板 33 文件约 890 行（`render()` 包装 12 文件 223 行、9 个文件手写 `IS_REACT_ACT_ENVIRONMENT`、104 处显式 unmount）；`atLocal` 4 份；唯一的共享工具 `src/storage/archiveTestUtils.ts` 只被 2 个文件引用。预计可省 800–1,150 行。
- **方案**：扩展 T-002 已建的 `src/testSupport/`：`fixtures.ts`（习惯 / 打卡 / 领取 / 积木 / 状态工厂）、store 重置、canvas 假上下文、React 挂载助手；逐文件替换本地副本，只在语义完全相同时替换。
- **验收**：每替换一批跑 `npm test` 全绿；运行时用例名集合不变。
- **进度**：2026-12-07 由 codex 认领。以 T-021 导出的 1,450 个运行时名称及状态作为基线，对照夹具的默认字段与挂载生命周期后再替换。
  - 【实测】迁移 React 挂载、记录型 Canvas、存档 / 打卡 / 积木夹具与展台重置。跟踪变更增量 +108 / −557，新增共享工具 116 行，净减 333 行。前后 1,450 个运行时名称与状态完全相等，五项门禁全绿，见 `DONE.md` [T-017]。

##### T-018 测试表驱动化与同模块文件合并 · 已完成 · G-001

- **证据**（【子代理】）：机械合并可减 11–19%（2,370–3,970 行）——夹具去重 800–1,150、字面量换工厂 680–1,170、表驱动 750–1,450、文件合并 140–200；「减 96%」不可达（63% 的行是测试体）。文件可由 136 个并到 45–60 个（15 组、覆盖 65 个文件：store 14 个、HabitRow 5 个、adapter 5 个、iso 5 个、checkin / streak 5 个、设计守卫 6 个），jsdom 每文件约 2 s 环境准备，整体预计 22.6 s → 10–12 s。文件内近重复（行数 → 预计）：`streak.test.ts` 204 → 110–150；`merge.test.ts` 732 → 510–600；`diagnose.test.ts` 605 → 430–510；`appStore.test.ts` 486 → 345–390；`BottomSheet.test.tsx` 301 → 200–215；`showcase.test.ts` 349 → 280–300。注意 T-002 之后 `streak.test.ts` 与 `checkin.test.ts` 已变长（新增差分与防御用例）。
- **方案**：`it.each` 表驱动（用旧用例标题作行标题，保证用例名集合不变）；同模块的多个测试文件并成一个。
- **验收**：`npm test` 全绿；运行时用例名集合前后一致（`vitest --reporter=json` 导出比对）；表驱动行的断言与原用例逐条对应；记录前后行数。
- **进度**：2026-12-07 由 codex 认领。使用 T-017 的完整用例清单，比对合并前后的测试体和参数，保留独有 mock、运行环境或生命周期的文件边界。
  - 【实测】合并八个同模块测试文件，TypeScript AST 复核 203 个用例体；四组共 16 个用例逐行表驱动。净减 71 行，141 文件 / 1,450 用例，运行时用例全名与状态完全相等，五项门禁通过。见 `DONE.md` [T-018]。

##### T-019 i18n 精简 · 已完成 · G-001

- **证据**（【子代理】死代码与重复普查，用 TS 5.8 checker 按内容解析，基于 HEAD `c557a82`）：`src/i18n/types.ts`（790 行）是 `locales/zh.ts` 结构的手写镜像——`TranslationSchema` 有 700 个属性（660 个叶子），zh 与 en 的键完全一致，没有可选 / 只读属性或嵌套差异；可以改成 `export const zh = {...}` + `export type TranslationSchema = typeof zh`，净省约 640–700 行。代价：zh 不再被独立校验、成为唯一事实来源；91 个叶子是函数，zh 里 118 个未标注参数需要补显式类型；48 行 JSDoc 要搬到 zh。`src/i18n/index.ts` 必须继续导出 `TranslationSchema`（24 个文件在用，其中 7 个直接从 `i18n/types` 导入——留一个转发文件即可）；7 个测试从 `i18n/locales/zh`、2 个从 `i18n/locales/en` 导入，这两个路径不能变。en 拆成 10 个文件是 `c17708a`（2026-11-15）按 800 行规则拆的（D-20261115-076），当时没有动 zh 与 types；`zh.ts` 现在 806 行，超了线。没有未使用的文案键（660 个叶子里 630 个有直接的 `t.x.y` 引用，其余 30 个在动态下标下）。没有任何门禁检查键的齐全或 `t.*` 的使用。
- **方案**：zh 作为类型来源；`i18n/types.ts` 缩成转发；zh 按 en 的分组拆分以回到 800 行以内；加一条编译期断言保证 en 与 zh 键集一致（`en satisfies TranslationSchema`）。
- **验收**：`npx tsc --noEmit` 零错误；`src/i18n/index.test.ts` 与引用 zh / en 的 9 个测试全绿；行数变化写回本任务。
- **进度**：2026-12-07 由 codex 认领，先按原 schema 复核参数、注释及动态蓝图查找。
  - 【实测】中文分组和类型文件合计 1,596 → 920 行。AST 对齐 118 个函数参数，搬入 40 条原接口注释，保留各语言的键与顺序；逐项比对静态值以及每种语言 91 个文案函数的样本输出。五项门禁全绿，见 `DONE.md` [T-019]。

##### T-020 死代码、未用导出清理 · 待审批（2026-12-07，codex）· G-001

- **证据**（【子代理】死代码与重复普查，基于 HEAD `c557a82`；方法：TS 5.8 checker 解析 + 从 `src/main.tsx` 出发的引用闭包，每个死导出再用 `git grep -w` 复核）：965 个导出符号里，616 个被生产代码跨文件使用；**39 个只被测试引用且无其它用途**；118 个只被测试引用但在本文件内使用；**2 个零引用**——`makePetCatBlueprint`、`makePetBotBlueprint`（`src/logic/blueprints/generatorsV4.ts:9,19`，整个文件 26 行没有任何导入方）；190 个只在本文件内使用。不可达文件：`blueprints/palette.ts`（418 行，只被 4 个测试当作配色守卫）、`storage/archiveTestUtils.ts`（186 行，只被 2 个测试用）、`blueprints/contentPackKit.ts`（185 行，不在任何运行路径上）、`scripts/visual-harness.ts`（154 行，无引用）、`scripts/seed-demo.ts`（61 行，无引用）；`sync/providers.ts` 在导入图里可达但运行时无消费者（唯一的生产导入是给同样已死的 `detectProvider` 用的类型）。整块死代码：`blueprints/manifest.ts` 的内容包部分约 70 行（`CONTENT_PACKS`、`isFutureContentVersion`、三个 `*_IDS`）；`storage/archiveManifest.ts` 的读取 / 校验路径 57 行（`parseArchiveManifest`、`ARCHIVE_CONTENT_VERSION`）；`components/WebdavPanel.tsx:25,39,48` 的 `endpointHost` / `isJianguoyunEndpoint` / `detectProvider`（已删除的供应商预设的残留，D-20261126-114）。活跃文件里的小死函数（节选）：`isComplete`（`logic/blueprint.ts:9`）、`isDayComplete`（`logic/checkin.ts`，T-002 重写后仍只被测试使用）、`isWithinRepairWindow` 与 `daysBetweenKeys`（`logic/repairBricks.ts:76,82`，T-009 会改为调用）、`primarySessionId` / `formatRemaining`（`logic/focusSession.ts:186,262`）、`clearFocusSessions`（`store/timerStore.ts:123`）、`minutesToHHmm`（`logic/reminderScheduler.ts:140`）、`clearCrashLog`（`platform/errorLog.ts:146`）、`completionDateOf` ×2、`listArchiveBuildings`、`buildingRowRects`、`archiveFolderName`、`verifyStateRoundTrip`、`isArchiveExporting`、`cubeSpriteCacheStats`、`depth`（`render/isoGeometry.ts:44`，注释自认只为测试保留）。
- **可省行数（零功能损失）**：`providers.ts` + `WebdavPanel` 残留约 180（连带 `providers.test.ts` 146 行测试）；`contentPackKit.ts` + `manifest.ts` 死部分约 255（连带 163 行测试）；活跃文件里的小死函数约 224（其中约 40 行是测试钩子，测试要跟着改）；清单读取路径 57；`generatorsV4.ts` 26；`visual-harness.ts` + `seed-demo.ts` 215；v1 → v2 迁移约 70（政策问题，Q-11）。合计约 1,770–1,930 行；加上 `palette.ts`（418）与 `archiveTestUtils.ts`（186）约 2,370 行——占非测试代码约 41.6k 行的 6%。
- **不能删（看着能删）**：`src/storage/petBlueprintMigration.ts`（323 行；唯一公开版本 v0.2.4 带着 `CONTENT_VERSION = 4` 与 pet-cat / pet-bot 发布，每个升级用户都要走它）；`showcasePlacements` 镜像（每次保存都写）、`enableEcoProps` 读取（`adapter.ts:569`）、`WindowLayoutV1.mini`（`platform/windowLayout.ts:16,50`）；`src/vite-env.d.ts`（导入图不可达但必需）；`scripts/*.mjs`（经 `package.json` 与 CI 存活）；`sha256HexPure`（`archiveZip.ts:38`，是 WebCrypto 的回退实现）；`_reset*ForTest` 等测试钩子；190 个只在本文件使用的符号；全部 i18n 文案。
- **方案**：按上面三组分批做，每批一跑门禁；`generatorsV4.ts` 属蓝图数据，删除前必须在 `design/APPROVALS.md` 取得人工批准（Q-10）；`contentPackKit.ts` 与 `palette.ts` 删不删见 Q-12。
- **验收**：`npx tsc --noEmit` 零错误（`noUnusedLocals` 已开）；`npm test` 全绿；每批记录删减行数。
- **进度**：2026-12-07 由 codex 认领。Q-11 已批准退役 v1 → v2 迁移；Q-12 保留内容包脚手架和配色守卫。Q-10 等待维护者在 `design/APPROVALS.md` 登记批准，先处理其他项。
  - 【实测】已移除经授权退役的 v1 迁移、下线的服务商预设、无调用方的档案元数据解析和两个过时脚本及其生成 HTML，增量 +8 / −1,009。定向 132 例及五项门禁通过。保留公开 v0.2.4 桌宠数据迁移、蓝图几何和用于现行业务测试的探针。具体断言变动见 `DONE.md` [T-020/首批]。

##### T-021 store 与逻辑层的重复代码去重 · 已完成 · G-001

- **证据**：`src/store/appStore.ts:198-309` `checkIn` 与 `:568-647` `checkInDay` 重复「取施工目标 → 算空位 → `applyCompletionBlock` → 落成后自动上展台 → 顺延查看目标」约 40 行【复核】；`src/logic/showcase.ts:159-208` `canPlaceModel` 与 `:216-254` `canRotatePlacement` 重复边界与碰撞检测约 35 行【复核】。
- **重复 helper（【子代理】死代码与重复普查）**：`render/BuildScene.tsx:290-480` 与 `render/ShowcaseScene.tsx:271-640` 有约 40 行完全相同的 DPR / 朝向 / 陀螺仪 / rAF 清理 effect；`Math.min(window.devicePixelRatio || 1, 2)` 共 7 份（`BuildScene.tsx:291,310`、`ShowcaseScene.tsx:160,272,293`、`buildscene/sceneDraw.ts:33`、`isoCube.ts:356`、`modelStage.ts:240`）；焦点缩放 `buildscene/cameraGesture.ts:131` 与 `showcase/camera.ts:44` 完全相同；PNG 导出三处（`render/archiveCanvas.ts:118`、`render/yearbookCanvas.ts:653`、`render/buildingArchiveCanvas.ts:370`）；「相距几天」有 5 种实现且取整 / 含端点不同（`logic/buildingArchive.ts:119`、`logic/yearbook.ts:195`、`logic/repairBricks.ts:76`、`logic/echo.ts:22`、`pages/stats/StatsMetricsView.tsx:57`）；减弱动效检查两份（`platform/dom.ts:5`、`pages/today/todayUtils.ts:11`）；`IconRestore` 与 `IconRotateCcw` 的 SVG 完全相同（`components/Icons.tsx:141,161`）；localStorage JSON 读写 6 处手写 try / parse（`useSync.ts:60`、`eveningNudgePrefs.ts:16`、`windowLayout.ts:28`、`timerStore.ts:76`、`errorLog.ts:60`、`adapter.ts:680`）。逐字重复约 60 行，近似重复合并可省 100–150 行。「相距几天」的 5 种口径本身可能就是边界 bug，做本任务时先确认。
- **方案**：抽成纯 helper；行为零变化。
- **验收**：`src/store/`、`src/logic/`、`src/render/` 现有用例全绿；用例数不减。
- **进度**：2026-12-07 由 codex 认领。展台旋转已调用通用落位校验，继续复核打卡落成结算、相机与日期助手。
  - 【复核】共用施工目标、落成奖励与自动上展台；统一相机锚点、画布 DPR、动效设置、无效时间戳、部分日期距离与 PNG 编码。UTC 日差、含首尾日数和各存储失败策略保留各自合同。
  - 【实测】五项门禁全绿；全量 149 文件 / 1,450 用例及运行时名称逐一匹配，改动增量 +164 / −278。见 `DONE.md` [T-021]。

##### T-022 夹具、脚本与测试专用缝隙精简 · 已完成 · G-001

- **证据**（【子代理】）：`scripts/fixtures/demo-state.json` 7,803 行、没有任何消费者，内容还是 `schemaVersion: 1`、6 座蓝图 973 块（现为 35 座 3681 块）；压缩无损 184,857 → 128,345 字节（−31%）。`docs/release/fixtures/all-blueprints-complete.json` 20,011 行，只被人工验收清单引用（contentVersion 3、23 座）；压缩 475,697 → 330,786 字节（−30%）。`scripts/seed-demo.ts:4,10` 依赖未安装的 `vite-node`；`visual-harness.ts:148-149` 端口写 5173（实际 1420 + strictPort）。测试专用生产缝隙 8 处：`sound.ts:9`、`BottomSheet.tsx:7`、`platform/dom.ts:34`、`platform/credentials.ts:22,32`、`render/isoCube.ts:119`、`WebdavPanel.tsx` 的 `detectProvider`、`archiveManifest.ts:22`。
- **方案**：压缩两个 JSON（无损）；无消费者的夹具是否停止跟踪需维护者确认（Q-09）；缝隙在有替代方案后再清。
- **验收**：`npm test` 全绿；压缩后 JSON 解析结果逐字节等价。
- **进度**：2026-12-07 由 codex 认领。准备验证两个 JSON 的解析值和历史版本适配，Q-09 的跟踪策略单独决定。
  - 【实测】两个 JSON 分别减 56,511 和 144,910 字节，解析值、规范序列化与 SHA-256 一致。抽屉测试直接调用已有滚动锁重置器。五项门禁全绿，151 文件 / 1,474 用例。无实质替代的测试钩子继续覆盖现有断言，清理旧脚本归 T-020。

##### T-023 技术方案重评估文档 · 已完成 · G-001

- **范围**：现行方案 = Tauri 2（4 窗口共用单入口 bundle）+ React 19 + zustand 5 + 手写 Canvas 2D + 单 JSON 存档整体重写（临时文件 + 原子重命名）+ WebDAV ETag 条件写 + 事实层合并与墓碑（90 天 GC）+ 手写 ZIP。要评估的替代方向：渲染（Canvas 2D 对 WebGL / WebGPU / 离屏缓存）、存储（单 JSON 对 SQLite / 追加日志 / 分片）、逻辑位置（JS 对 Rust / WASM）、同步（LWW + 墓碑对 CRDT / 版本向量）、测试环境（jsdom 对 node）。
- **已知输入**：主场景每帧 JS 仅 0.13–0.86 ms，瓶颈不在 Canvas 代码【子代理】；存档 5 万条约 7.3 MB、整体 stringify 14 ms【子代理】；同步的已知限制（`merge.ts:252,334`）。
- **产出**：`docs/superpowers/specs/2026-12-07-blockhabit-architecture-review.md`（中文，250–400 行），结论摘要写回本文件。
- **验收**：文档给出每个方向的「保留 / 更换」结论、代价与迁移路径，并引用本文件的任务与数字。
- **结论**：【复核】保留 Tauri、React、TypeScript、Canvas 2D、单档 JSON、WebDAV 与 ZIP，实现时先完成已有热点与恢复任务。以实际瓶颈和兼容证据触发架构替换。测试按能力选择 Node 或 jsdom。
- **进度**：2026-12-07 由 codex 认领并完成。【实测】[评估文档](../specs/2026-12-07-blockhabit-architecture-review.md) 261 行，25 个文件链接可定位，五项门禁全绿。证据见 `DONE.md` [T-023]。

##### T-024 AGENTS.md 与门禁、导航对齐 · 已完成 · G-001

- **证据**：门禁清单四处不一致——`AGENTS.md:59` 3 条、`CONTRIBUTING.md:57-67` 5 条、PR 模板 5 条、CI（`.github/workflows/ci.yml`）6 步（多 `npm run build`），新增的 §7 是 5 条【复核】。`AGENTS.md:63` 目录导航缺 `src/pet`、`src/app`、`src/audio`、`src/assets`、`src/i18n`【复核】；`:68-80` 常用命令缺 `format:check`、`check:versions`、`release:check`、`design:fix`、`build`【复核】；【子代理】`AGENTS.md:38` 把设计资产只写成 `generators.ts`，而 35 座建筑里 17 座在 `generatorsV3.ts`（5）与 `generatorsV6.ts`（12）。没有文档的隐性规则：存档字段白名单在 `src/store/serializeState.ts`（漏加字段 = 不保存、不同步，只有一个手维护的测试守着）；`src/main.tsx:41-87` 按窗口 label 分流；logic 是唯一纯层，storage ↔ store、platform ↔ storage、components ↔ render 之间有环；设计守卫靠源码扫描测试（`theme*.test.ts`、`dialogA11y.test.ts`、`blueprints/content.test.ts`）；`src/designLedger.test.ts` 在 `npm test` 里重复跑了 `design:check`。
- **方案**：统一门禁清单为 CI 的口径；补目录导航与「常见任务去哪改」速查；把隐性规则写明。
- **验收**：`AGENTS.md` 每条命令可执行；`npm run design:check` 通过；文档间门禁清单一致。
- **进度**：已完成（2026-12-07 00:48 认领，01:02 完成；验证证据见 `DONE.md` 的 [T-024]）。未提交。

##### T-025 文档修复 · 已完成 · G-001

- **证据**：
  - `docs/handoff/pet-front-handoff.md:3` 自称「唯一的现状说明」，描述的 `src/render/petBlueprint.ts` 与 pet-cat / pet-bot 已被删除，版本还写 0.2.4——照它干会重建已删功能【复核 :1-4】。
  - `CHANGELOG.md`（800 行）：`[0.2.4]`（:6）排在 `[0.2.5]`（:35）上方；9 个 `[未发布]` 段；:44 写「contentVersion 升到 5、图鉴只保留 23 座」，而代码与 README 是 35 座 / 6【复核】；2026-11-27 之后 7 个提交未写入【子代理】。
  - `docs/` 没有 README 索引；`specs/` 里混着 2 份计划、3 份研究报告、1 份草稿【子代理】。
  - 用户可见的不准：`README.md:170`（platform 含存储适配）、`README.md:304-311`（把发布文档列为只读快照）、`SECURITY.md:30`（「当前 0.2.2」）、`:34`（锚点不存在）、`SECURITY.md:74` 与 `README.md:273`（「私钥只在 CI secrets」与 runbook 不符）、`.github/ISSUE_TEMPLATE/bug_report.yml:57,89`、`CONTRIBUTING.md:44,66`、`.prettierignore:11`（`src/locales/` 不存在）【子代理】。
  - 发布文档过期：`docs/release/release-runbook.md:69-71`（仍要求 `VITE_UPDATER_ENABLED=1`，已由 `vite.config.ts:12-33` 取代）；`real-device-acceptance.md`（目标 0.2.3、引用已删除的测试）【子代理】。
- **方案**：给 handoff 加过期声明（不删除，处置方式见 Q-04）；修 CHANGELOG 顺序与过期条目；补 `docs/README.md` 索引；逐条修正用户可见的不准。
- **验收**：文档里引用的文件、命令、锚点逐一存在；`npm run design:check` 通过。
- **进度**：2026-12-07 由 codex 认领。维护者确认旧桌宠交接原处保留并标记历史状态（Q-04）。
  - 【复核】修正版本顺序及档案索引，0.2.5 版本线补七个提交并标出 35 座 / 内容版本 6；双语 README、安全策略、贡献指南与发布手册对齐现行配置。
  - 【实测】检查 154 个本地链接、标题锚点及 npm 脚本引用。五项门禁全绿，151 文件 / 1,474 用例，见 `DONE.md` [T-025]。

##### T-026 design/README.md 修正与删除守卫 · 已完成 · G-001

- **证据**：`design/README.md:17` 把已废弃的 `REVIEW-QUEUE.md`（其 :3 自标 DEPRECATED 2026-11-24）当作人工审核入口；`:106` 模板 ID `D-2026-11-10-001` 不匹配 `scripts/design-ledger.mjs:46` 的 `RECORD_ID_RE = /^D-(\d{8})-(\d{3})$/`；`:18-19` 把「写记录」排在「设计并实现」之后，与同文件 :96 的「记录先于代码」矛盾【复核】。删除守卫：`scripts/design-ledger.mjs:261-291` 用 `git ls-tree HEAD` 对比工作区文件是否存在，且只查 5 种扩展名、只查整文件删除——CI 的全新检出里永远不触发；主题令牌、generators、图标不在检测范围【复核】。
- **方案**：README 只改不删；守卫改为对比 PR 基点 / 父提交并扩展到命名的设计资产——按 `AGENTS.md` §2.4，改校验脚本必须先有维护者批准。
- **验收**：`npm run design:check` 通过；`src/designLedger.test.ts` 覆盖「已提交的未审批删除会被检出」。
- **进度**：2026-12-07 维护者批准说明和守卫两项改动（Q-03、Q-08）。codex 已认领，先在隔离的 Git 夹具验证提交后无法检出的红例。
  - 【实测】原实现四个新回归失败。修复后定向九例通过，五项门禁全绿，141 文件 / 1,455 用例。守卫查 CI 比较范围、暂存区及工作区，按精确路径和人工审批保护指定设计资产；文件内结构的审核仍按设计纪律执行。见 `DONE.md` [T-026]。

##### T-027 类型检查补全（测试、node 配置、scripts）· 已完成 · G-001

- **证据**：`tsconfig.json:24-32` 排除 7 个测试文件。根因是缺 `@types/node`（`node_modules/@types` 只有 react、react-dom、chai、estree、deep-eql 和 babel__*）【复核 目录】；本会话在 `streak.test.ts` 用 `process.env` 时触发 TS2580【实测旁证】；【子代理】用临时 tsconfig 复现 31 个错误，装上 `@types/node@22.20.7` 后 27 个消失。连带：`src/store/persistence.ts:118` 计时器类型 `number` 需改 `ReturnType<typeof setTimeout>`【复核】；`vite.config.ts:9,22` 两处 `@ts-expect-error`【复核】；`tsconfig.node.json` 从未被 CI 执行、直接跑有 10 个错误；`scripts/` 没有任何类型检查，`seed-demo.ts:33`（`schemaVersion: 1` 对类型 2）、`:39`（缺 `language`）；`src/designLedger.test.ts:5` 的 `@ts-nocheck` 写在 import 之后无效。
- **方案**：安装 `@types/node`（devDependency，需批准）→ 去掉 exclude → 修暴露出的类型错误 → CI 加 `tsc -p tsconfig.node.json`。
- **验收**：`npx tsc --noEmit` 零错误且 tsconfig 无 exclude；`npm test` 全绿。
- **进度**：2026-12-08 由 codex 认领。维护者已批准 Q-02，先加入 Node 类型，再逐项覆盖被排除测试、Vite 与脚本。
  - 【实测】撤掉 7 个测试排除项，`tsc` 主配置和独立 Node 配置零错误。后者覆盖 Vite、`bench-entry.ts` 及全部 9 个 MJS，CI 独立执行。五项门禁全绿，生产构建通过，主 JS 分块提示 506.91 kB。见 `DONE.md` [T-027]。

##### T-028 CI 补强 · 已完成 · G-001

- **证据**：CI 不编译、不测试 Rust——PR 弄坏 Rust 也能全绿【复核 `ci.yml`】；Rust 测试数量子代理两处说法不一致（3 + 4 与 9），动手时以 `grep -c '#\[test\]'` 为准。CodeQL 只扫 JS / TS【复核】。【子代理】`npm run format` 与 `format:check` 范围不一致（前者会重写 5 个 CI 不检查的文件：`ci.yml`、`demo-state.json`、`visual-harness.html`、`seed-demo.ts`、`visual-harness.ts`）；版本号在 5 个文件里而 `check:versions` 只查 3 处，`release.yml:47-53` 与 `release-macos.yml:51-59` 各自内联重写了一遍版本比较；本地 `dist/assets/index-*.js` 501,976 字节，超过 `vite.config.ts:53-55` 注释声称已消除的 500 kB 线（gitignored 的本地构建，2026-11-30，推断）。
- **方案**：加 `cargo check` + `cargo test`（windows-latest）；统一 format 范围；工作流改调 `check:versions`。
- **验收**：CI 全绿；`npm run format` 后 `git status` 无变化。
- **进度**：已完成（2026-12-07 00:48 认领，01:10 完成；验证证据见 `DONE.md` 的 [T-028]）。未提交（`src-tauri/src` 有 rustfmt 的纯格式改动）。

##### T-029 测试卫生：真实等待、临时目录泄漏、canvas 噪声 · 已完成 · G-001

- **证据**：`src/components/TimeWheelPicker.test.tsx:57,68,120,128,188,207,213,238` 共 12 处真实 `setTimeout` 等待（30–320 ms）【复核】；`src/platform/errorLog.test.ts:135` 等待 1,100 ms【复核】；`scripts/check-versions.test.mjs:12` 与 `scripts/make-latest-json.test.mjs:80` 的 `mkdtempSync` 不清理，每次 `npm test` 在系统临时目录留 4 个目录【复核】。【实测】本会话到 2026-12-07 00:42 在系统临时目录累计清出 64 个泄漏目录（48 个 `bh-versions-*`、16 个 `bh-latest-*`，内容是 24 字节的 package.json、6 字节的 a.sig 之类的小夹具）。【子代理】单文件耗时：TimeWheelPicker 2,075 ms、errorLog 1,142 ms、webdavKeyring 461 ms、designLedger 437 ms、BottomSheet 428 ms；canvas 噪声每次运行 8 行，来自 `BuildingArchiveModal.test.tsx`（5）、`PolaroidModal.test.tsx`（2）、`archiveExport.test.ts`（1）。
- **方案**：真实等待改假计时器；临时目录在 `afterEach` 清理；`setupFiles` 里放一个 canvas 桩。
- **验收**：`npm test` 输出无 canvas 噪声、临时目录无残留；总耗时下降并记录。
- **进度**：2026-12-07 由 codex 认领。【实测】T-011 全量门禁使用新临时目录，通过 149 文件 / 1,465 用例，输出 8 条 Canvas 提示，残留 4 个目标脚本夹具目录。先测具名测试的真实等待和按脚本生成的目录，再改测试基础设施。
  - 【实测】单 worker 定向基线 2 文件 / 16 用例，测试执行 3.13 s，含加载总计 7.68 s。诊断日志的下载回收用例 1,117 ms。滚轮测试和日志回收用例保留原时长与原断言，测试时钟直接推进。
  - 【实测】定向 16 用例仍全绿，测试执行 0.46 s，含加载总计 7.04 s，下载回收用例 14 ms。针对脚本与 Canvas 来源的隔离验证 5 文件 / 32 用例通过，新增夹具残留 0、Canvas 提示 0。脚本用每个测试的结束钩子清理其创建的目录。
  - 【实测】全量五项门禁通过，149 文件 / 1,465 用例保持，耗时 78.37 → 75.90 s，隔离临时目录新增残留 4 → 0，Canvas 提示 8 → 0。保留原断言与绘制测试各自的上下文桩。【复核】2026-12-07 由 codex 完成，见 `DONE.md` [T-029]。未提交。

##### T-030 覆盖盲区补测 · 已完成 · G-001

- **证据**（【子代理】）：从未被任何测试执行的文件——`src/pet/PetWindow.tsx`（444 行）、`PetMenuWindow.tsx`（90）、`components/TrayMenu.tsx`（86）、`src/main.tsx`（87）。没有专属测试的大文件：`components/HabitDialog.tsx`（666）、`render/ShowcaseScene.tsx`（666）、`pages/Today.tsx`（501）、`MonthlyPosterModal.tsx`（485）、`pages/Build.tsx`（414）、`BlockDropModal.tsx`（409）；115 / 206 个模块没有专属测试。
- **方案**：按数据风险排序补：`main.tsx` 的窗口分流、TrayMenu 的设置读取、HabitDialog 的表单校验（排期合法性正是 T-003 的上游）。
- **验收**：新增用例全绿；在本任务记录新增覆盖的模块。
- **进度**：2026-12-07 由 codex 认领。【实测】复跑的五项门禁与 T-029 快照一致，149 文件 / 1,465 用例，HEAD `c557a82`，98 项工作树变更。【复核】T-014 已给 TrayMenu 补齐设置读取和受损存档保护回归。
  - 【实测】新增启动 6 例和表单 3 例，覆盖四类桌面窗口、浏览器桌宠预览、演示启动顺序、空星期、专注上限及提醒顺序。定向 4 文件 / 13 用例，全量 151 文件 / 1,474 用例，五项门禁全绿。证据见 `DONE.md` [T-030]。

##### T-031 基线卫生 · 已完成 · G-001

- **证据**（【子代理】，本会话确认 `package.json` 无 `engines`、仓库无 `.nvmrc` / `.editorconfig`）：缺 `engines` / `.nvmrc` / `.editorconfig` / `packageManager`；Dependabot 不覆盖 GitHub Actions，actions 用 tag 而非 SHA 固定；无 ESLint（`react-hooks` 规则缺失，`src/designLedger.test.ts:5` 留有失效的 `eslint-disable`）、无覆盖率阈值、无包体积预算、无 markdown 链接检查、无 `npm audit` / `cargo audit`。
- **方案**：不需要新依赖的先做（`engines`、`.editorconfig`、Actions 的 Dependabot）；ESLint + typescript-eslint + react-hooks 与 `@vitest/coverage-v8` 需维护者批准安装。
- **验收**：新门禁全绿；`package.json` 只在批准后改动。
- **进度**：2026-12-08 由 codex 认领。按 Q-02 增加 ESLint 和与 Vitest 配套的覆盖器，先测覆盖及 lint 基线。Actions 的 Dependabot 条目已存在。
  - 【实测】启用 ESLint 10.16.0 的 Hooks 门禁与 Vitest 4.1.11 的 V8 覆盖门禁；在本地 Node 24.14 / npm 11.9 独立复跑通过。141 文件 / 1,455 用例，完整用例名与状态不变。语句 74.26%、分支 66.68%、函数 66.13%、行 76.00%。Node、编辑器配置及 CI 文档同步，见 `DONE.md` [T-031]。

##### T-032 完成审计与归档 · 进行中（2026-12-09，codex）· G-001

- **方案**：逐条对照五条目标与成功标准验证当前状态（文件、命令输出、测试结果），不靠记忆；把 G-001 的细节移到 `docs/superpowers/plans/goal-G-001.md`，本文件只留摘要与链接。
- **验收**：每个目标有「已达成 / 未达成 + 证据」的结论；五项门禁全绿；本文件不超过约 800 行。
- **进度**：2026-12-09 由 codex 认领。维护者已确认 Q-05 可先归档详情，根台账保留未结项；先准备可复跑的行数统计和五项证据，待 T-008 验收后同步最终快照。

##### T-033 分支清理：已并入 main 的删除，未并入的对比后优化合并再清理 · 待办 · G-001

- **证据**（维护者 2026-12-07 追加要求：所有任务完成之后执行）。【实测】2026-12-07 00:43 `git branch -a -vv`、`git branch --merged main`、`git branch --no-merged main`、`git worktree list`：
  - 已并入 main 的本地分支 6 个：`chore/release-prep`、`release/0.2.5`、`claude/busy-hertz-53291f`、`claude/design-optimization-ideas-bdf8f7`、`claude/nifty-galileo-c8a029`、`claude/pet-v2`。
  - 未并入 main 的本地分支 2 个：`claude/desktop-pet-enhancements-fabae9`（领先 1 个 wip 提交，落后 37）；`claude/relaxed-matsumoto-494dc3`（`f6386b1`，领先数待核）。
  - worktree 5 个，都在 `.claude/worktrees/` 下（已被 `.gitignore` 忽略，各自带一份 `node_modules`）：`busy-hertz-53291f`、`design-optimization-ideas-bdf8f7`、`desktop-pet-enhancements-fabae9`（挂 `claude/pet-v2`）、`nifty-galileo-c8a029`、`relaxed-matsumoto-494dc3`。
  - 远端分支：`origin/chore/release-prep`、`origin/claude/nifty-galileo-c8a029`（`e5cbe4a`）、`origin/claude/relaxed-matsumoto-494dc3`，以及 8 个 `origin/dependabot/*`。
- **方案**：
  1. 逐个 worktree 先看 `git status`，有未提交成果的不动、上报（`AGENTS.md` §4：不得清理他人未提交的成果）。
  2. 已并入 main 的本地分支直接删除；对应的 worktree 在确认干净后移除。
  3. 未并入的两个分支：`git log main..分支`、`git diff main...分支 --stat` 逐项对比，判断是否已被 main 上的后续工作覆盖；有价值的改动在 main 上重做或合并并跑门禁，然后再删分支。
  4. 远端分支的删除会关闭对应的 Dependabot PR，属对外操作，执行前单独向维护者确认（并入 Q-13）。
- **验收**：`git branch --merged main` 只剩 main；被删分支的提交都能在 main 上找到（`git branch --contains`）；门禁全绿；清理结果写进 `DONE.md`。
- **进度**：未开始（排在 T-032 之后）。

##### T-034 读档适配器拒绝时进入可恢复的读档失败状态 · 已完成 · G-001

- **来源**：T-010 S-03。【复核】`src/store/persistence.ts:80,109-111`。
- **验收**：适配器的读档 Promise 拒绝时完成水合、标记读取失败、挂起保存，用户可通过已有导入入口恢复。先跑失败用例，再复跑五项门禁。
- **进度**：2026-12-07 由 codex 认领并完成。【实测】回归用例修复前收到未处理的拒绝，修复后验证启动、零保存及导入恢复。五项门禁全绿。证据见 `DONE.md` [T-034]。

##### T-035 时钟回拨时保留修复砖的最近结算月份 · 已完成 · G-001

- **来源**：T-010 S-06。【复核】`src/logic/repairBricks.ts:44-53`。
- **验收**：跨月回拨时保持原库存和最近结算月份，时钟追平时仍按当月幂等处理；下一真实月份继续结算。先跑失败用例，再复跑五项门禁。
- **进度**：2026-12-07 由 codex 认领并完成。【实测】修复前跨年回拨多发 2 块，修复后回拨和追平都保留库存，下一新月恢复正常结算。五项门禁全绿。证据见 `DONE.md` [T-035]。

##### T-036 旧档全勤迁移按落位事实恢复积木 · 已完成 · G-001

- **来源**：T-010 S-01。【复核】旧版 `1b2e537^:src/store/appStore.ts` 的 `checkInDay` 在没有空槽时仍登记领取。迁移遇到无对应积木的领取时回填当前蓝图，随后同步会生成积木。
- **验收**：证明无落位的领取在导入和同步后保留领取事实，匹配到的积木保留原标识和蓝图，每块只匹配一个日期。 先复现，再复跑五项门禁。
- **进度**：2026-12-07 由 codex 认领并完成。【实测】3 个新用例由红转绿，覆盖空落位、跨时区双匹配和损坏行。 五项门禁全绿。证据见 `DONE.md` [T-036]。

##### T-037 习惯改型后同步保留历史量化步进 · 已完成 · G-001

- **来源**：T-010 S-04。【复核】`src/components/HabitDialog.tsx:162-175,200-209` 允许改型，`src/sync/merge.ts:98-108` 按合并后的类型归并同日记录。
- **验收**：用两端改型后合并验证独立步进完整保留、同 ID 仍合并、撤销仍可收敛。 先复现，再复跑五项门禁。
- **进度**：2026-12-07 由 codex 认领并完成。【实测】双向合并用例由 1 条记录恢复为 2 条，原墓碑和奖励积木归属均保留。 五项门禁全绿。证据见 `DONE.md` [T-037]。

##### T-038 替换存档失败时保留最新的完整恢复文件 · 已完成 · G-001

- **来源**：T-010 S-05。【复核】`src/storage/tauriStorage.ts:72-83` 保留每次失败的完整快照；连续保存失败时，每次额外占用一份存档空间。
- **验收**：新完整快照写出后只清理本适配器已知且被取代的暂存文件；连续失败时保留可恢复版本，正常写盘仍经原子重命名。 先复现，再复跑五项门禁。
- **进度**：2026-12-07 由 codex 认领并完成。【实测】连续失败与恢复写盘用例由红转绿，清理只针对已被替代的本适配器暂存文件。 五项门禁全绿。证据见 `DONE.md` [T-038]。

##### T-039 桌面档案提交前响应取消 · 已完成 · G-001

- **来源**：T-010 档案导出。【复核】`src/storage/archive.ts:482-487` 检查取消后继续异步查重，期间的取消会越过原子重命名。
- **验收**：最后查重期间取消时，返回取消结果并移除暂存目录，最终目录和定位操作均未发生。 先复现，再复跑五项门禁。
- **进度**：2026-12-07 由 codex 认领并完成。【实测】最后查重期间取消的用例由成功提交变为取消和清理。 五项门禁全绿。证据见 `DONE.md` [T-039]。

##### T-040 损坏存档备份失败时保护原件 · 已完成 · G-001

- **来源**：T-010 存储与本地备份。【复核】`src/storage/tauriStorage.ts:49-56` 与 `src/storage/adapter.ts:750-784` 即使写备份失败也视为空档或已备份。
- **验收**：写备份失败时标记读档失败，正常备份成功以及需升级的存档分别沿用原有路径。首次手动备份可创建数据目录，写成功后轮换失败仍返回真实结果。先复现，再复跑五项门禁。
- **进度**：2026-12-07 由 codex 认领并完成。【实测】6 个备份回归由红转绿，涵盖两端损坏存档、初次手动快照与轮换失败。 五项门禁全绿。证据见 `DONE.md` [T-040]。

##### T-041 档案与年鉴统一解释旧档纯日期 · 已完成 · G-001

- **来源**：T-010 建筑档案与年鉴。【复核】`src/logic/buildingArchive.ts` 的首块按本地日、落成按 UTC 解析纯日期，`src/logic/yearbook.ts` 与 `src/storage/archive.ts` 仍走 UTC。
- **验收**：在西半球时区重跑旧档日期用例，三条导出与统计路径归入正确日和年份。 先复现，再复跑五项门禁。
- **进度**：2026-12-07 由 codex 认领并完成。【实测】西半球夹具的旧档落成日从错误的 2025-12-31 恢复为 2026-01-01，年鉴归入 2026 年。 五项门禁全绿。证据见 `DONE.md` [T-041]。

##### T-042 习惯导入拒绝损坏字段并保留有效行 · 已完成 · G-001

- **来源**：T-010 习惯导入。【复核】`src/logic/habitImport.ts:93-132,159-197` 接受不闭合的 CSV 引号和非法排期对象，JSON 非字符串名称可让整份预览失败。
- **验收**：CSV 引号损坏给出已有通用解析错误，JSON 非法行跳过且随后有效行可导入。 先复现，再复跑五项门禁。
- **进度**：2026-12-07 由 codex 认领并完成。【实测】3 个新增用例由红转绿。CSV 损坏报解析错误，有效 JSON 行仍可预览。 五项门禁全绿。证据见 `DONE.md` [T-042]。

##### T-043 WebDAV 首次推送防止并发覆盖 · 已完成 · G-001

- **来源**：T-010 WebDAV。【复核】`src/sync/useSync.ts:312-331` 已支持 412 重试。`src/sync/webdav.ts:218-224` 只在有 ETag 时设置写前提。两台设备首次看到空目录时都可无条件写入。
- **验收**：模拟并发首写，第二台设备以条件创建收到 412，重拉合并后双方习惯均保留。 先复现，再复跑五项门禁。
- **进度**：2026-12-07 由 codex 认领并完成。【实测】首次并发写入用例由仅保留本机改为保留双方习惯。 五项门禁全绿。证据见 `DONE.md` [T-043]。

##### T-044 WebDAV 自检报告读回失败并清理超时的临时文件 · 已完成 · G-001

- **来源**：T-010 WebDAV 自检。【复核】`src/sync/diagnose.ts:248-251,523-554` 吞掉成功 GET 的响应体异常，也在 PUT 响应超时后跳过清理。
- **验收**：本地传输桩验证响应体读取失败记为失败。PUT 超时后尝试清理同一临时文件，保留原错误归类。 先复现，再复跑五项门禁。
- **进度**：2026-12-07 由 codex 认领并完成。【实测】2 个新增用例由红转绿，覆盖读回失败与超时后的清理。 五项门禁全绿。证据见 `DONE.md` [T-044]。

##### T-045 跨天更新待展示的习惯提醒 · 已完成 · G-001

- **来源**：T-010 提醒队列。【复核】`src/components/ReminderWatcher.tsx:36-94` 先触发当天提醒，再清理失效项。`src/store/reminderStore.ts:48-51` 按习惯去重，隔夜待办会占用当天同一习惯的队列位置。
- **验收**：模拟跨日，新的待展示提醒按当天时刻生成，昨日未读提醒自然清理。
- **进度**：2026-12-07 由 codex 认领并完成。【实测】跨日用例修复前看到昨日快照，修复后看到当天时刻和习惯名称。 五项门禁全绿。证据见 `DONE.md` [T-045]。

##### T-046 水合成功后清理最后一个习惯的专注会话 · 已完成 · G-001

- **来源**：T-010 专注会话。【复核】`src/store/timerStore.ts:175-176` 为水合前保留会话而忽略空有效集合。`src/app/TimerWatcher.tsx:30-35` 在水合前后使用同一调用。`src/app/useFocusPhase.ts` 与 `src/app/TraySync.tsx` 会继续显示无有效习惯的会话。
- **验收**：水合前保留会话，可靠水合成功且有效习惯为空时清理内存与本地存储。
- **进度**：2026-12-07 由 codex 认领并完成。【实测】空习惯的水合用例修复前留下本地会话，修复后在水合成功后清理内存和本地存储。 五项门禁全绿。证据见 `DONE.md` [T-046]。

#### 已验证的发现

跨任务的结论汇总；数字与行号的细节在对应任务里。

| 编号 | 结论 | 级别 | 任务 |
|---|---|---|---|
| F-01 | 基线：tsc 0；139 文件 / 1,378 用例；代码总量约 63.7k 行（构成见上表） | 实测 | — |
| F-02 | 连胜计算在非法排期下无限回溯，卡死主线程（custom 无合法星期、weekly `times <= 0`） | 实测 | T-002 |
| F-03 | 宽松读档放行越界的 custom days；weekly `times` 非法则丢弃整个习惯 | 实测 | T-003 |
| F-04 | 读档失败后自动同步仍会执行，可能覆盖暂时读不出的本地存档 | 实测 | T-004 |
| F-05 | 四处把 UTC 日期前缀当本地日（补签创建日、活跃日判定、两处导出文件名 / 日期） | 实测 | T-005 |
| F-06 | 展台落位合并是并集 + 本地优先：撤下 / 移走会被旧设备复活；沙盘删除无墓碑（已由 T-006 修复） | 复核 | T-006 |
| F-07 | 铭言清空与提醒记录删除在合并时不收敛（已由 T-007 修复） | 复核 | T-007 |
| F-08 | 量化习惯连胜按「有记录」计，完成按「达标」判；里程碑修复砖在未达标日也发 | 复核 | T-008 |
| F-09 | 补签 30 天窗口只在界面限制，store 不强制；`isWithinRepairWindow` 无生产调用方 | 复核 | T-009 |
| F-10 | 逻辑层热点已由打卡索引解决：冷 4–39×、热 24–1144×（数字见 T-002） | 实测 | T-002 |
| F-11 | 主场景 Canvas 代码不是瓶颈（每帧 JS 0.13–0.86 ms）；真正的热点在逻辑层全表扫描、桌宠常驻 rAF、海报整月重算 | 子代理 | T-011…T-015 |
| F-12 | 桌宠窗口永久 60 fps 循环，≥95% 的帧像素相同，默认开启 | 复核 + 子代理 | T-012 |
| F-13 | 建造页每次进入播 220–371 帧级联，每帧 60–114 KB 垃圾 | 子代理 | T-015 |
| F-14 | 早期记录保存 5 次 IPC，T-014 补计 join 后复核为 6 次，优化后热路径 2 次；托盘从整档水合改为单次只读设置 | 复核 + 实测 | T-014 |
| F-15 | 测试机械精简上限 11–19%（2,370–3,970 行），文件 136 → 45–60，耗时 22.6 s → 10–12 s | 子代理 | T-017、T-018 |
| F-16 | 7 个测试未被类型检查，根因是缺 `@types/node`；node 配置与 `scripts/` 完全没有类型检查 | 子代理（旁证实测） | T-027 |
| F-17 | 慢测试来自真实等待；`scripts` 测试泄漏临时目录；每次运行 8 行 canvas 噪声 | 复核 | T-029 |
| F-18 | 8 处测试专用缝隙留在生产代码；`PetWindow`、`TrayMenu`、`main.tsx` 等从未被测试执行 | 子代理 | T-022、T-030 |
| F-19 | 门禁清单四处不一致（3 / 5 / 5 / 6）；目录导航缺 5 个目录；多条隐性规则无文档 | 复核 | T-024 |
| F-20 | `docs/handoff/` 把已删除的功能写成「唯一的现状说明」；CHANGELOG 顺序错乱、9 个假「未发布」、最新条目过期 | 复核 | T-025 |
| F-21 | `design/README.md` 模板 ID 过不了自己的校验；删除守卫在 CI 里永不触发 | 复核 | T-026 |
| F-22 | CI 不编译不测试 Rust；CodeQL 不扫 Rust；format 与 format:check 范围不一致 | 复核 + 子代理 | T-028 |
| F-23 | 「删一半代码」不可达：死代码普查实测只有约 2.4k 行（非测试 41.6k 行的 6%）可零功能损失地删；测试机械精简上限 11–19%；其余约 39k 行是活代码，减半只能砍功能（最大的几簇：纪念品与导出约 7,000 行、展台堆场约 2,400、WebDAV 同步约 2,400、桌宠约 1,600、蓝图数据约 1,500 且受保护） | 子代理 + 复核 | T-017…T-022、T-032 |
| F-24 | 六个疑点已逐项核实。S-01、S-03…S-06 已修，S-02 是历史规格约定的库存合并取舍。其余模块发现与证据见 T-010。 | 实测 + 复核 | T-010、T-034…T-046 |

**看着能删、但不能删的**：`design/` 全部 13,352 行（只增不删）；`src/logic/blueprints/generators.ts` 及 V3 / V6（设计资产；V3 的 196 行与 V6 的 375 行都是活的，17 座建筑在里面）；`src/theme.css` 的令牌、`src-tauri/icons/**`；`docs/superpowers/` 的历史规格（只读快照）；`src/storage/petBlueprintMigration.ts`、`showcasePlacements` 镜像、`enableEcoProps` 读取、`WindowLayoutV1.mini`（旧档与旧客户端仍会产生这些数据）；`streak.test.ts` 里的参考实现（差分基准，删了就没有「不改数字」的证据）；详见 T-020。v1 → v2 迁移约 70 行是例外：公开版本从未带过 v1 存档，是否移除属政策问题（Q-11）。

#### 决策记录

- **D-01 索引按数组引用缓存（WeakMap + 长度校验），不做显式传参。**
  - 为什么：零调用点改动就让所有热点变快；store 是不可变更新约定，已 grep 确认生产代码没有原地修改。
  - 被否：(a) 显式 `useCheckInIndex()` + 逐调用点传参——更「纯」，但要改 6 处以上调用点，且新写的调用点默认仍走慢路径；(b) 每次调用重建——冷路径没有改善。
  - 影响：UX 热路径冷 4–39×、热 24–1144×；DX 签名不变、零调用点改动；AX 新代码自动走快路径，但要知道「不要原地改数组」（已写在 `checkInIndex.ts` 头注释）。
- **D-02 连胜改为整数日序号运算，循环只在有限打卡日表上推进。**
  - 为什么：结构性保证任何输入都能终止，顺带去掉逐日 Date 分配。
  - 被否：(a) 保留逐日回溯 + 加步数上限——上限是魔法数，脏输入下仍要空转；(b) 只在读档处修——纯函数对脏输入仍可能卡死（合并、测试、未来入口）。
  - 影响：UX 修掉启动卡死；DX 算法可差分验证；AX 差分测试本身就是规格。
- **D-03 把旧算法留作差分基准（测试内参考实现）。**
  - 为什么：「重写不改变任何用户可见数字」只有差分测试能证明；它抓到了我自己的两个回归。
  - 被否：只靠既有 20 个用例——那两个回归它们抓不全。
  - 影响：UX 零回归；DX 重构有安全网；AX 后来者改算法时有基准可对。代价：测试变长（与精简目标相反），接受，安全网优先。
- **D-04 排期修复规则集中在 `logic/habitFrequency.ts`，读档与合并共用。** 被否：两处各修各的——已经漂移过一次。影响：DX / AX 单一事实来源；UX 修死循环。
- **D-05 weekly `times` 非法时修复成每周 1 次（原来丢弃整个习惯）。** 为什么：与 custom 空 days 同一原则（「尽力修复而非无声消失」），丢习惯比修字段代价大。影响：UX 原先会消失的习惯现在保留；这是修数据，不是改设计。
- **D-06 不剔除展台里被完全遮挡的立方体。** 为什么：抗锯齿边缘可能有 1 像素食差，属视觉变化；收益只有约 1.6× 绘制调用。与「UI 少改」冲突。
- **D-07 不缩短建造页级联动画。** 为什么：可见的动效改动，按 `AGENTS.md` §1 必须先有设计记录并人工批准；只做分配清理。
- **D-08 性能数字分「冷 / 热」两档如实报告，「100×」只在热路径成立。** 被否：只报最好看的数字。
- **D-09 量化习惯连胜口径不擅自改，交维护者决定（Q-01）。** 为什么：没有设计记录，改动会让部分用户的连击数字下降，属产品语义判断。
- **D-10 先不提交（维护者指示）。** DONE.md 的「提交哈希」记「未提交」，提交后追加补充记录。
- **D-11 台账规则落地时保持 `AGENTS.md` 原有结构，只加 §7 与归口一行。**
- **D-12 带时间戳的落位冲突时新者胜；无时间戳的旧档保持原来的本地优先。** 为什么：位置改动原先两端各留各的、永不收敛；不改旧档行为是为了让既有合并结果不变。被否：所有落位一律本地优先（移动回弹无法解决）。影响：UX 位置与移动跨设备一致；DX / AX 规则集中在 `logic/showcaseTombstones.ts`。
- **D-13 自动排列不刷新落位时间戳。** 为什么：它是批量整理，若刷新，旧设备上一次自动排列就会盖过另一台设备的多次撤下。代价：自动排列后的位置在两台设备间可能不一致（与改动前相同）。发现于实现中：自动排列曾把 `placedAt` 整个丢掉。
- **D-15 铭言的删除收敛用「写入时间 + 新者胜」，不用「空串必胜」。** 为什么：空串必胜会把清空之后新写的铭言抹掉（旧设备上的清空会盖掉另一台设备的新文字）。被否：给清空写显式墓碑键——与时间戳等价但多一套状态。代价：多一个可选字段 `foundationNoteUpdatedAt`。影响：UX 清空能跨设备生效；DX / AX 与展台墓碑共用同一套时间戳工具。
- **D-14 两处既有断言因新增 `placedAt` 而调整**（`src/store/showcasePlacement.test.ts:114`、`src/pages/Showcase.test.tsx:249`）：把 `toEqual({...})` 改为带 `placedAt: expect.any(String)` 的精确形状断言，而不是放宽成 `toMatchObject`。 `AGENTS.md:59` 的 3 条门禁与 §7 的 5 条不一致留到 T-024 统一。

#### 待维护者决定的问题

- **Q-01** 量化习惯的连胜是否改为「当天达标才算一天」？（T-008；可见影响：部分用户连击数下降；里程碑修复砖不再在未达标日发放）
  - **已决定（2026-12-07）**：当天达标才计入连胜。
  - **补签已决定（2026-12-08）**：显式补签恢复连胜，实际量化数值照旧。
- **Q-02** 是否批准安装开发依赖：`@types/node`（T-027 必需）；`@vitest/coverage-v8`（覆盖率阈值）；ESLint + typescript-eslint + eslint-plugin-react-hooks（T-031）？
  - **已批准（2026-12-07）**：上述全部开发依赖。
- **Q-03** 是否批准修改 `scripts/design-ledger.mjs`（删除守卫改为对比 PR 基点 / 父提交，并扩展到命名的设计资产）？（T-026；`AGENTS.md` §2.4 要求人工批准）
  - **已批准（2026-12-07）**：修正说明及扩大守卫。
- **Q-04** `docs/handoff/`（过期的桌宠交接文档）如何处置：加过期声明，还是移到归档目录？（不删除）
  - **已决定（2026-12-07）**：原处保留并加历史声明。
- **Q-05** 归档时机与 `docs/superpowers`「历史规格只读、不要改写」约定的关系：进行中的目标超过 800 行时，是否允许把细节移到 `goal-G-001.md` 并在目标完成前继续更新该文件？
  - **已决定（2026-12-08）**：可先归档 G-001 详情，根台账保留未结项和归档链接。
- **Q-06** 「待验收」的定义是否如使用说明所写（门禁全绿但需人工验收）？还是只要满足 `AGENTS.md` §7 的「完成的定义」就算完成、不需要人工验收？
  - **本次验收（2026-12-08）**：维护者接受 T-011 现有实测证据。T-012 保留待验收。
- **Q-07** T-002…T-005 现在混在同一个未提交的工作树里，是否按任务拆成多个提交？`checkin.ts` 与 `checkin.test.ts` 同时属于 T-002 与 T-005，拆分需要按 hunk 暂存。
- **Q-08** 修正 `design/README.md`（模板 ID、步骤顺序、废弃入口指针）是否算需要人工批准的改动？只改不删。
  - **已批准（2026-12-07）**：修正说明，保留历史条目。
- **Q-09 已决定**：保留 `scripts/fixtures/demo-state.json` 并无损压缩。T-022 已完成。
- **Q-10 待登记**：维护者选择亲自在 `design/APPROVALS.md` 批准 AP-20261127-001。台账当前为 `pending`，获批后才可删除 `src/logic/blueprints/generatorsV4.ts` 并留墓碑。
- **Q-11 已决定**：移除 v1 → v2 存档迁移。公开版本从未发布 v1（v2 在首个 tag 之前落地），T-020 回归覆盖旧档拒绝。
- **Q-13** 远端分支的清理：删除 `origin/dependabot/*` 会关闭对应的 Dependabot PR，删除 `origin/chore/release-prep` 等已并入分支是对外操作。是否授权删除远端分支？（本地分支的清理已由维护者在 2026-12-07 授权）
- **Q-12 已决定**：保留 `blueprints/contentPackKit.ts` 和 `blueprints/palette.ts` 及其现有测试。

#### 剩余步骤（按顺序；每步的验收标准见对应任务）

1. T-010 剩余模块边界审计及相关修复（已完成）。
2. T-023 技术方案重评估。
3. T-012 桌宠 → T-014 保存 / 启动 / 定时器 → T-015 场景分配 → T-011 React 层 → T-029 测试卫生 → T-030 补测 → T-025 文档 → T-022 夹具与脚本。
4. T-019 国际化 → T-020 死代码 → T-021 去重 → T-017 夹具 → T-018 表驱动与合并。
5. T-026 按 Q-03、Q-08 推进，T-027、T-031 按已批准的 Q-02 推进。T-008 按 Q-01 已选定的完成口径推进。
6. T-032 完成审计与归档。
7. T-033 分支清理（所有任务完成之后）。

---

## 全部任务的索引

| ID | 任务 | 目标 | 状态 |
|---|---|---|---|
| T-001 | 建立任务台账 | G-001 | 已完成 |
| T-002 | 打卡索引与连胜重写（修复非法排期死循环） | G-001 | 已完成 |
| T-003 | 读档时修复非法排期，而不是放行或丢习惯 | G-001 | 已完成 |
| T-004 | 读档失败时禁止同步，防止覆盖本地存档 | G-001 | 已完成 |
| T-005 | 本地日口径：不再把 UTC 日期前缀当成本地日 | G-001 | 已完成 |
| T-006 | 同步：展台撤下 / 移走被旧设备复活；沙盘删除无墓碑 | G-001 | 已完成 |
| T-007 | 同步：其余没有墓碑的删除 | G-001 | 已完成 |
| T-008 | 量化习惯的连胜口径与完成口径不一致 | G-001 | 待验收（D-20261209-001 人工审核） |
| T-009 | 补签 30 天窗口改为由 store 强制 | G-001 | 已完成 |
| T-010 | 剩余模块的边界审计 | G-001 | 已完成（2026-12-07，codex） |
| T-011 | React 层性能：热图、今日页、统计页、月度海报 | G-001 | 已完成（维护者已验收） |
| T-012 | 桌宠窗口改为事件驱动渲染 | G-001 | 待验收（Windows 原生窗口走查） |
| T-013 | 展台：占地足迹缓存与拖拽分配 | G-001 | 已完成 |
| T-014 | 保存与启动路径、后台定时器 | G-001 | 已完成（2026-12-07，codex） |
| T-015 | 建造场景的每帧分配清理 | G-001 | 已完成（2026-12-07，codex） |
| T-016 | 性能基准固化为可复跑脚本 | G-001 | 已完成 |
| T-017 | 测试共享夹具与挂载工具 | G-001 | 已完成 |
| T-018 | 测试表驱动化与同模块文件合并 | G-001 | 已完成 |
| T-019 | i18n 精简 | G-001 | 已完成 |
| T-020 | 死代码、未用导出清理 | G-001 | 待审批（2026-12-07，codex；Q-10） |
| T-021 | store 与逻辑层的重复代码去重 | G-001 | 已完成 |
| T-022 | 夹具、脚本与测试专用缝隙精简 | G-001 | 已完成（2026-12-07，codex） |
| T-023 | 技术方案重评估文档 | G-001 | 已完成（2026-12-07，codex） |
| T-024 | AGENTS.md 与门禁、导航对齐 | G-001 | 已完成 |
| T-025 | 文档修复 | G-001 | 已完成（2026-12-07，codex） |
| T-026 | design/README.md 修正与删除守卫 | G-001 | 已完成 |
| T-027 | 类型检查补全（测试、node 配置、scripts） | G-001 | 已完成 |
| T-028 | CI 补强 | G-001 | 已完成 |
| T-029 | 测试卫生：真实等待、临时目录泄漏、canvas 噪声 | G-001 | 已完成（2026-12-07，codex） |
| T-030 | 覆盖盲区补测 | G-001 | 已完成（2026-12-07，codex） |
| T-031 | 基线卫生 | G-001 | 已完成 |
| T-032 | 完成审计与归档 | G-001 | 进行中（2026-12-09，codex） |
| T-033 | 分支清理：已并入 main 的删除，未并入的对比后优化合并再清理 | G-001 | 待办 |
| T-034 | 读档适配器拒绝时进入可恢复的读档失败状态 | G-001 | 已完成（2026-12-07，codex） |
| T-035 | 时钟回拨时保留修复砖的最近结算月份 | G-001 | 已完成（2026-12-07，codex） |
| T-036 | 旧档全勤迁移按落位事实恢复积木 | G-001 | 已完成（2026-12-07，codex） |
| T-037 | 习惯改型后同步保留历史量化步进 | G-001 | 已完成（2026-12-07，codex） |
| T-038 | 替换存档失败时保留最新的完整恢复文件 | G-001 | 已完成（2026-12-07，codex） |
| T-039 | 桌面档案提交前响应取消 | G-001 | 已完成（2026-12-07，codex） |
| T-040 | 损坏存档备份失败时保护原件 | G-001 | 已完成（2026-12-07，codex） |
| T-041 | 档案与年鉴统一解释旧档纯日期 | G-001 | 已完成（2026-12-07，codex） |
| T-042 | 习惯导入拒绝损坏字段并保留有效行 | G-001 | 已完成（2026-12-07，codex） |
| T-043 | WebDAV 首次推送防止并发覆盖 | G-001 | 已完成（2026-12-07，codex） |
| T-044 | WebDAV 自检报告读回失败并清理超时的临时文件 | G-001 | 已完成（2026-12-07，codex） |
| T-045 | 跨天更新待展示的习惯提醒 | G-001 | 已完成（2026-12-07，codex） |
| T-046 | 水合成功后清理最后一个习惯的专注会话 | G-001 | 已完成（2026-12-07，codex） |

---

## 已完成目标的摘要

（暂无。目标完成后在这里留一条摘要，细节归档到 `docs/superpowers/plans/goal-<目标ID>.md`。）

---

## 文档更新记录

| 日期 | 改动 | 作者 |
|---|---|---|
| 2026-12-07 | 建账。并入本会话到建账为止的全部结论（基线、T-002…T-005 的修复与数字、性能 / 测试 / 文档与工具链三份审计、疑点、决策、待决问题）；登记 T-001…T-032。「死代码与重复普查」子代理未返回，T-019 / T-020 标「未收到」。 | ZCode agent |
| 2026-12-07 00:20 | T-001 完成：五项门禁全绿，`DONE.md` 登记 [T-001]…[T-005]（后四个是规则建立前完成的工作，追溯登记）；更新当前进度与门禁快照。 | ZCode agent |
| 2026-12-07 00:33 | T-006 完成：展台 / 沙盘删除墓碑与落位时间戳落地，新增 17 个用例，门禁全绿（139 文件 / 1,407 用例）；新增 D-12…D-14；T-007 证据行号随 `merge.ts` 改动更新。 | ZCode agent |
| 2026-12-07 00:36 | 「死代码与重复普查」子代理返回并并入：T-019（i18n 可由 zh 派生类型，净省约 640–700 行）、T-020（965 个导出的存活统计、不可达文件、可省约 1.8–1.9k 行、不能删清单）、T-021（重复 helper 清单）、F-23（减半不可达的实测依据）；新增 Q-10…Q-12。 | ZCode agent |
| 2026-12-07 00:41 | T-007 完成：铭言写入时间戳与提醒记录过滤，新增 9 个用例，门禁全绿（139 文件 / 1,416 用例）；新增 D-15；当前进度里补了提交拆分提示（Q-07）。 | ZCode agent |
| 2026-12-07 00:45 | 维护者追加「全部任务完成后做分支清理」→ 新增 T-033 与 Q-13，并写入 00:43 的分支实测清单；T-010、T-013、T-016、T-023 置为进行中（子代理并行）；新会话接手对账通过。 | ZCode agent |
| 2026-12-07 10:42 | 第二批完成：T-009（补签窗口由 store 强制 + 两个时间炸弹用例）、T-013（足迹缓存 76.9× 与 canRotate 去重）、T-016（可复跑基准脚本）、T-024（AGENTS.md 与 CI 对齐、隐性规则写明）、T-028（CI 加 Rust 作业、format 范围统一、dependabot 覆盖 Actions）；T-010 / T-023 子代理失败退回待办。 | ZCode agent |
| 2026-12-07 10:49 | 复跑五项门禁并与 10:42 的工作树快照对账，认领 T-010。 | codex |
| 2026-12-07 11:01 | T-034 / T-035 完成，五项门禁全绿。T-036…T-039 已登记和认领。 | codex |
| 2026-12-07 11:07 | T-036…T-039 完成，141 文件 / 1,432 用例通过。T-040…T-044 已登记和认领。 | codex |
| 2026-12-07 11:19 | T-010 与 T-034…T-046 完成，覆盖全部指定模块和六个疑点，门禁 142 文件 / 1,447 用例。 | codex |
| 2026-12-07 11:19 | 认领 T-023，技术方案重评估基于当前源码与台账已有数字。 | codex |
| 2026-12-07 11:25 | T-023 完成，评估文档 261 行、25 个链接已核验，五项门禁全绿。 | codex |
| 2026-12-07 11:25 | 认领 T-012，先测桌宠静止绘制次数及事件时间轴。 | codex |
| 2026-12-07 11:38 | T-012 门禁和 Chrome 像素比对全绿，待原生窗口人工验收。认领 T-014。 | codex |
| 2026-12-07 16:07 | T-014 完成。记录保存 IPC 前后数字、托盘只读、空闲与跨午夜计时回归，五项门禁全绿。 | codex |
| 2026-12-07 16:07 | 认领 T-015，先验证建造级联帧与测量分配基线，保留 D-07。 | codex |
| 2026-12-07 16:30 | T-015 完成。Node 前后对比覆盖三座蓝图，Chrome 五个场景的续帧与像素复核通过，五项门禁全绿。 | codex |
| 2026-12-07 16:38 | 工作树和五项门禁命中 T-015 快照，认领 T-011。 | codex |
| 2026-12-07 16:55 | T-011 实现、前后基准及 Chrome 交互对照通过，五项门禁全绿，保留维护者走查。 | codex |
| 2026-12-07 16:55 | 认领 T-029，沿用 T-011 门禁的隔离临时目录和 Canvas 输出作为现状证据。 | codex |
| 2026-12-07 17:02 | T-029 完成。两组定向测试和五项门禁全绿，全量运行的新增夹具残留和 Canvas 提示均为零。 | codex |
| 2026-12-07 17:12 | 五项门禁与 T-029 快照对账。登记维护者对 Q-01、Q-02 的决定，认领 T-030。 | codex |
| 2026-12-07 17:40 | T-030 五项门禁全绿，登记 Q-03、Q-04、Q-08 并认领 T-025。 | codex |
| 2026-12-07 17:58 | T-025 五项门禁与文档引用核对通过，认领 T-022。 | codex |
| 2026-12-07 18:00 | T-022 无损压缩和五项门禁通过，认领 T-019。 | codex |
| 2026-12-07 18:08 | T-019 全绿，登记维护者对 Q-09、Q-11、Q-12 的决定，认领 T-020。 | codex |
| 2026-12-07 18:14 | T-020 首批五项门禁全绿，待 Q-10 人工登记。认领 T-021。 | codex |
| 2026-12-07 18:20 | T-021 五项门禁通过，测试名称与状态全部匹配，认领 T-017。 | codex |
| 2026-12-07 18:26 | T-017 五项门禁及用例名对照通过，认领 T-018。 | codex |
| 2026-12-07 18:30 | T-018 五项门禁及用例名对照通过，认领获批的 T-026。 | codex |
| 2026-12-08 23:45 | 维护者确认验收 T-011，T-012 保留待验收。按维护者指定由 Terra 子代理接续实现、主代理验收。 | codex |
| 2026-12-08 23:47 | T-026 定向回归及五项门禁通过，认领 T-027。 | codex |
| 2026-12-08 23:53 | T-027 双类型门禁、生产构建和五项门禁通过，认领 T-031。 | codex |
| 2026-12-08 23:56 | 维护者确认补签恢复连胜、保留实际数值。认领 T-008 并安排隔离准备。 | codex |
| 2026-12-09 11:59 | T-031 原五项、Hooks lint、Node 类型、覆盖门禁及用例名复核通过；T-008 进入共享工作树实施。 | codex |
| 2026-12-09 11:59 | 按 Q-05 认领 T-032，准备审计及归档证据。 | codex |
| 2026-12-09 12:11 | T-008 加入量化差分后五项全绿，D-20261209-001 登记为 proposed 并进入待验收。 | codex |
