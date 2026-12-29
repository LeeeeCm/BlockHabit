# DONE.md —— 完成日志（只追加）

> 每完成一个任务在这里追加一条。**只追加，不改写历史**；要更正就追加一条「更正」记录并引用原条目。
> 面向开发，不面向用户：用户可见的变化写 `CHANGELOG.md`，两者不重复。任务的定义、证据与状态在 [`GOAL.md`](GOAL.md)。
> 「提交」一栏：条目与代码同提交时无法预知哈希，写「未提交」或「同提交」；提交后可追加补充记录回填。

## 记录（按登记时间顺序，只追加）

### [T-001] 2026-12-07 · 建立任务台账

- **做了什么**：新建 `GOAL.md`（目标与任务的唯一入口）与本文件；`AGENTS.md` 新增 §7「目标与任务台账」（7 条规则）并在 §4 补文档归口；`CONTRIBUTING.md` §8 第 1 步补一句指向 `GOAL.md`。把 2026-12-06 会话到建账为止的全部结论（基线、已完成的修复、三份审计的数字与行号、疑点、决策、待决问题）写进 `GOAL.md`，登记 T-001…T-032。
- **改动文件**：`GOAL.md`（新）、`DONE.md`（新）、`AGENTS.md`（+19 / −1）、`CONTRIBUTING.md`（+1 / −1）。
- **取舍**：保持 `AGENTS.md` 原有结构与内容不重排，只加一节与归口一行；`AGENTS.md:59` 的 3 条门禁与 §7 的 5 条不一致，留到 T-024 统一（D-11）。`GOAL.md` 建账时 485 行，低于 800 行归档线。既有的 `docs/handoff/pet-front-handoff.md` 不是本次生成的交接文档，且描述的是已删除的功能，没有并入，处置方式待定（Q-04）。
- **验证证据**（2026-12-07 00:19，最终状态）：
  - `npx tsc --noEmit` → 0 错误
  - `npm test` → 139 文件 / 1,390 用例通过（42.45 s）
  - `npm run design:check` → 通过，146 条记录
  - `npm run format:check` → 通过（`.prettierignore` 忽略 `*.md`，台账文件不影响格式门禁）
  - `npm run check:versions` → 通过，0.2.5
  - `git diff --stat AGENTS.md CONTRIBUTING.md` → 只有上述两个文件、+20 / −2
- **设计记录**：不需要（纯文档与流程改动，无用户可见的视觉 / 文案变化）。
- **提交**：未提交（维护者指示先不提交）。
- **遗留**：Q-01…Q-09 待维护者决定；T-019、T-020 等「死代码与重复普查」子代理的结果（建账时未收到）。

### [T-002] 2026-12-07 · 打卡索引与连胜重写（修复非法排期死循环）

- **做了什么**：新增 `src/logic/checkInIndex.ts`（按「习惯 × 本地日期」单遍建表，按数组引用 + 长度缓存）；`checkin.ts` 与 `streak.ts` 改为整数日序号运算，所有循环只在有限的打卡日表上推进，对外签名不变；`src/store/habitSelectors.ts` 改走索引；新增 `src/testSupport/`（mulberry32、processEnv）。修复：custom 习惯 `days` 没有合法星期、weekly `times <= 0` 时 `currentStreak` 无限回溯、卡死主线程。
- **改动文件**：`src/logic/checkInIndex.ts`（新，142 行）、`src/logic/checkin.ts`、`src/logic/streak.ts`、`src/store/habitSelectors.ts`、`src/logic/streak.test.ts`、`src/logic/checkin.test.ts`、`src/testSupport/random.ts`、`src/testSupport/env.ts`。
- **取舍**：D-01（索引按数组引用缓存，依赖 store 的不可变更新约定，不做显式传参）；D-02（结构性保证终止，而不是加步数上限）；D-03（旧算法留作差分基准——测试因此变长，与精简目标相反，安全网优先）。重写时写错过两处（`duePrefix` 前缀表差一位、`bestStreak` 区间闭开），都由差分测试抓到后修正。
- **验证证据**：
  - 红（未修复代码）：`timeout 40 npx vitest run src/logic/streak.test.ts` → worker 卡死，37.34 s 后被强杀，退出码 124。
  - 绿：`npx vitest run src/logic/streak.test.ts src/logic/checkin.test.ts` → 23 + 25 个用例通过；差分测试 1200 组随机数据 × 4 个时区（UTC、America/New_York、Europe/Berlin、Asia/Shanghai，含夏令时切换周）与参考实现逐一相等。
  - 全量门禁（2026-12-07 00:19）：tsc 0；vitest 139 文件 / 1,390 用例通过；design:check 146 条通过；format:check 通过；check:versions 0.2.5。
  - 性能【实测，方式见 `GOAL.md` T-002】：30 习惯 / 5 万条时——统计页热图 309 ms → 7.93 ms（冷，38.9×）/ 2.45 ms（热，126×）；月度海报 154 → 6.19 / 0.71 ms（24.9× / 216×）；今日页 25.7 → 6.14 / 0.02 ms（4.2× / 1144×）；统计行 41.8 → 5.89 / 0.14 ms（7.1× / 290×）。
- **设计记录**：不需要（纯逻辑与性能改动，无界面变化）。
- **提交**：未提交。
- **遗留**：T-016（对比基准脚本未入库，需固化为可复跑脚本）；T-008（量化习惯连胜口径待决）；Q-07（与 T-005 共用 `checkin.ts`、`checkin.test.ts`，按任务拆提交需按 hunk 暂存）。

### [T-003] 2026-12-07 · 读档时修复非法排期，而不是放行或丢习惯

- **做了什么**：新增 `src/logic/habitFrequency.ts`，把排期的合法性与修复规则集中到一处；宽松读档（`sanitizeState`）对 custom days 去重、只留 1..7、全非法回落工作日，weekly times 非法回落为每周 1 次；严格校验与合并侧的 `clampHabit` 复用同一规则。这同时切断了 T-002 死循环的脏数据入口。
- **改动文件**：`src/logic/habitFrequency.ts`（新，40 行）、`src/storage/adapter.ts`、`src/storage/adapter.test.ts`、`src/sync/merge.ts`。
- **取舍**：D-04（读档与合并共用一套规则，不再两处各修各的）；D-05（weekly times 非法时保留习惯并修成 1 次，原先整个习惯被丢弃——行为变化，属于修数据）。排期类型本身损坏（缺 `frequency` 或未知类型）的仍然丢弃。
- **验证证据**：
  - 红（未修复代码）：`src/storage/adapter.test.ts` 新用例失败，`sanitizeState` 返回 `{ type: 'custom', days: [0, 8, 9] }`。
  - 绿：`npx vitest run src/storage src/sync` → 20 文件 / 245 用例通过（2026-12-06 23:54，含既有 merge 用例）。
  - 全量门禁（2026-12-07 00:19）：同 T-002。
- **设计记录**：不需要。
- **提交**：未提交。
- **遗留**：T-030（`HabitDialog` 的表单校验没有专属测试，它是本任务的上游）。

### [T-004] 2026-12-07 · 读档失败时禁止同步，防止覆盖本地存档

- **做了什么**：`src/sync/useSync.ts` 的 `syncNow` 在同步前增加 `loadFailed` 守卫，静默拒绝（不发请求、不报错），与 `needsUpgrade` 同口径。
- **改动文件**：`src/sync/useSync.ts`、`src/sync/useSync.test.ts`。
- **取舍**：没有改变同步流程本身；只在挂起持久化的情形下拦截。
- **验证证据**：
  - 红（未修复代码）：`src/sync/useSync.test.ts` 新用例失败，`fetch` 被调用 2 次。
  - 绿：同一用例通过（`ok === false`、`fetch` 零调用、状态保持 idle）。
  - 全量门禁（2026-12-07 00:19）：同 T-002。
- **设计记录**：不需要。
- **提交**：未提交。
- **遗留**：T-006、T-007（同步合并里的其它删除问题）。

### [T-005] 2026-12-07 · 本地日口径：不再把 UTC 日期前缀当成本地日

- **做了什么**：`src/logic/dates.ts` 新增 `parseTimestamp`（纯日期按本地零点）与 `localDateKeyOf`；补签的创建日判断、活跃日判定、建筑归档的日期换算改用本地日；导出的 Markdown 与备份文件名改用 `todayKey()`。
- **改动文件**：`src/logic/dates.ts`、`src/logic/checkin.ts`、`src/logic/checkin.test.ts`、`src/store/appStore.ts`、`src/store/appStore.test.ts`、`src/logic/buildingArchive.ts`、`src/pages/Stats.tsx`、`src/components/ArchiveDataPanel.tsx`。
- **取舍**：只统一日期口径，没有改变任何界面布局或文案；文件名里的日期会从 UTC 日变为本地日（修正）。
- **验证证据**：
  - 红（未修复代码）：`src/store/appStore.test.ts` 与 `src/logic/checkin.test.ts` 各 1 个新用例失败（`expected true to be false`）。
  - 绿：两个用例通过（分别固定 TZ = Asia/Shanghai 与 America/New_York）。
  - 全量门禁（2026-12-07 00:19）：同 T-002。
- **设计记录**：不需要（只修正日期取值，没有视觉或文案设计变化）。
- **提交**：未提交。
- **遗留**：Q-07（与 T-002 共用 `checkin.ts`、`checkin.test.ts`）。

### [补充 · T-001] 2026-12-07 00:21 · 建账后的完整门禁复跑

- **缘由**：[T-001] 的验证证据取自 00:19 的那次运行，而 `DONE.md` 本身是在那之后才创建的；为保证「最终状态」的说法准确，创建后完整复跑一遍。
- **结果**（2026-12-07 00:21–00:22，工作树共 23 项变更，全部未提交）：
  - `npx tsc --noEmit` → 0 错误
  - `npm test` → 139 文件 / 1,390 用例通过，33.80 s
  - `npm run design:check` → 通过，146 条记录
  - `npm run format:check` → 通过
  - `npm run check:versions` → 通过，0.2.5
- **台账体积**：`GOAL.md` 486 行、`DONE.md` 76 行。

### [T-006] 2026-12-07 · 展台撤下 / 移走的建筑与已删沙盘不再被旧设备合并复活

- **做了什么**：落位新增可选字段 `placedAt`（`src/types.ts:149`），落位 / 拖拽 / 旋转时打时间戳（`src/store/appStore.ts:279,449-451,473,546,656`）；新增两类删除墓碑 `showcaseTombstones`（按蓝图记撤下时间）与 `deletedSandboxes`（`src/types.ts:231-233`）：收拢建筑（`appStore.ts:520`）、删除沙盘（`:584`）时写入，重新上架时清掉（`:549`）。新增纯逻辑模块 `src/logic/showcaseTombstones.ts`（103 行），store 与合并共用同一套判定。合并（`src/sync/merge.ts:252-345`）改为：先按墓碑过滤两侧再做并集；同一建筑有多个落位时时间戳新者胜，跨沙盘重复保留最新的那次；两侧沙盘全被清空时回落到未被删除的默认沙盘（`:332`）。存档白名单（`src/store/serializeState.ts:29-30,60-61`）、严格校验与宽松清洗（`src/storage/adapter.ts:219-270,321-327,523,704-705`）同步补齐。
- **改动文件**：`src/types.ts`、`src/logic/showcaseTombstones.ts`（新）、`src/store/appStore.ts`、`src/store/appStoreHelpers.ts`、`src/store/serializeState.ts`、`src/storage/adapter.ts`、`src/sync/merge.ts`；测试 `src/sync/merge.test.ts`、`src/store/showcaseSandbox.test.ts`、`src/store/serializeState.test.ts`、`src/storage/adapter.test.ts`、`src/store/showcasePlacement.test.ts`、`src/pages/Showcase.test.tsx`。
- **取舍**：D-12（带时间戳的落位新者胜；无时间戳的旧档保持本地优先）、D-13（自动排列不刷新时间戳）、D-14（两处既有断言改为对 `placedAt` 提出明确要求）。合并时习惯墓碑与沙盘墓碑共用 `mergeDeletedById`，读档清洗共用 `latestDeletedById`，顺带去掉了两份同构代码。已知限制：旧客户端不认识墓碑，在旧客户端上仍会看到复活，升级后收敛。
- **验证证据**：
  - 红（未修复代码）：`npx vitest run src/sync/merge.test.ts src/store/serializeState.test.ts src/store/showcaseSandbox.test.ts src/storage/adapter.test.ts` → 13 个新用例失败（撤下后两个方向都被加回、移动回弹、沙盘复活、同建筑落位不收敛、墓碑不落盘等），既有 64 个不受影响。
  - 实现过程中自己引入并被测试抓到的问题 3 个：`mergeTombstones` 同一蓝图无条件本地优先（已改为取更晚者，并补用例 `merge.test.ts:906`）；自动排列丢掉 `placedAt`（已改为沿用）；两侧沙盘全被清空时 `capped[0]` 为 undefined（已加回落，用例 `merge.test.ts:922`）。
  - 绿：`src/sync/merge.test.ts` 33 个用例通过；全量门禁（2026-12-07 00:32）——`npx tsc --noEmit` 0 错误；`npm test` 139 文件 / 1,407 用例通过（33.61 s）；`npm run design:check` 通过，146 条记录；`npm run format:check` 通过；`npm run check:versions` 通过，0.2.5。
  - 未做人工走查：界面没有变化（只改合并与存档字段），但真实双设备同步场景没有手测。
- **设计记录**：不需要（纯逻辑与存档字段改动，无界面变化）。行为上补上了 D-20261127-127 遗留的「沙盘删除没有墓碑」。
- **提交**：未提交。
- **遗留**：T-007（铭言清空与提醒记录的删除不收敛）；旧客户端混用时的墓碑失效属已知限制。

### [T-007] 2026-12-07 · 清空铭言与删除习惯后的提醒记录能跨设备收敛

- **做了什么**：铭言新增可选的写入时间表 `foundationNoteUpdatedAt`（`src/types.ts:237`），`setFoundationNote` 每次写入（含清空）都记录时间（`src/store/appStore.ts:205`）。合并时带时间戳的铭言新者胜（`src/sync/merge.ts:234` `mergeFoundationNotes`），两侧都没有时间戳的旧档保持本地优先；提醒记录只为合并后仍然存在的习惯保留（`merge.ts:410`），已删习惯的记录不再从旧设备复活。存档白名单（`src/store/serializeState.ts:32,64`）与校验 / 清洗同步补齐；「按键取较晚时间戳」与「已知蓝图 → 时间」的映射表校验改成与展台墓碑共用（`latestTimestamps`、`sanitizeBlueprintTimestampMap`）。
- **改动文件**：`src/types.ts`、`src/logic/showcaseTombstones.ts`（`mergeTombstones` 更名为通用的 `latestTimestamps`）、`src/store/appStore.ts`、`src/store/serializeState.ts`、`src/storage/adapter.ts`、`src/sync/merge.ts`；测试 `src/sync/merge.test.ts`、`src/store/appStore.test.ts`、`src/store/serializeState.test.ts`、`src/storage/adapter.test.ts`。
- **取舍**：D-15。旧客户端写的铭言没有时间戳，遇到新客户端的清空时视为更早。
- **验证证据**：
  - 红（未修复代码）：`npx vitest run src/sync/merge.test.ts src/store/serializeState.test.ts src/store/appStore.test.ts src/storage/adapter.test.ts` → 8 个新用例失败（清空被旧文字推回、提醒记录复活、时间戳不落盘等）。
  - 实现中自己引入并被门禁抓到的问题 1 个：补丁把 `serializeState` 的解构写重（JS 语法错误，10 个 keyring 用例连带失败），已修。
  - 绿：全量门禁（2026-12-07 00:40）——`npx tsc --noEmit` 0 错误；`npm test` 139 文件 / 1,416 用例通过（38.40 s）；`npm run design:check` 通过，146 条记录；`npm run format:check` 通过；`npm run check:versions` 通过，0.2.5。
  - 未做人工走查：界面没有变化，真实双设备场景没有手测。
- **设计记录**：不需要（纯逻辑与存档字段改动）。
- **提交**：未提交。
- **遗留**：与 T-003、T-005、T-006 共同改动了 `appStore.ts`、`adapter.ts`、`merge.ts`、`types.ts`，按任务拆提交需要按 hunk 暂存（Q-07）。

### [T-009] 2026-12-07 · 补签 30 天窗口由 store 强制

- **做了什么**：`useRepairBrick`（`src/store/appStore.ts`）新增 `isWithinRepairWindow` 校验，超窗返回新的拒绝原因 `out-of-window` 且不扣库存；判定顺序调整为「早于创建日 → 超出窗口 → 未来 → 已打卡」（创建日更具体，A12 用例无需改）。`src/pages/Stats.tsx` 把 `out-of-window` 映射到既有的 `t.stats.repairLimitToast`。
- **改动文件**：`src/store/appStore.ts`、`src/store/appStore.test.ts`、`src/pages/Stats.tsx`。
- **取舍**：D-16（顺序调整的理由）；D-17（两个时间炸弹用例冻结时钟，断言不变）。
- **验证证据**：
  - 红（未修复）：新用例 `expect(store.useRepairBrick(habit.id, dayAgo(31))).toEqual({ ok: false, reason: 'out-of-window' })` 失败，实际返回 `{ ok: true }`。
  - 绿：`npx vitest run src/store/appStore.test.ts src/pages/Stats.test.tsx` → 2 文件 / 36 用例通过。
  - 全量门禁（2026-12-07 10:41）：tsc 0；140 文件 / 1,423 用例；design:check 146 条；format:check 通过；check:versions 0.2.5。
- **设计记录**：不需要（无界面变化；复用既有文案）。
- **提交**：未提交。
- **遗留**：无。

### [T-013] 2026-12-07 · 展台足迹缓存与旋转校验去重

- **做了什么**：`getRotatedFootprint`（`src/logic/showcase.ts`）按 `blocks` 数组引用 + 象限缓存（`WeakMap` + 最多 4 条，结果 `Object.freeze`）；`canRotatePlacement` 改为委托 `canPlaceModel`（用旋转覆盖表表达“按新朝向”），删掉重复的边界与 AABB 碰撞检测；`canPlaceModel` 的 `existing` 参数放宽为 `readonly`。
- **改动文件**：`src/logic/showcase.ts`、`src/logic/showcase.test.ts`。
- **取舍**：D-18。行为零变化；调用方签名不变。
- **验证证据**：
  - 红：缓存用例（同一 blocks + 旋转返回同一冻结对象）在实现前失败。
  - 绿：`npx vitest run src/logic/showcase.test.ts src/store src/pages/Showcase.test.tsx src/render src/logic` → 63 文件 / 830 用例通过。
  - 差分：全部 35 座蓝图 × 旋转 −2..9 与逐次重算的参考实现逐一相等；`canRotatePlacement` 随机 600 轮（含 / 不含显式旋转表）与改动前实现逐一相等。
  - 性能【实测】：`canPlaceModel`（9 个已有落位）2 万次调用 297.9 ms → 3.9 ms（76.9×），结果一致；`findNextAvailablePlacement` 2 万次结果一致。测量方式：esbuild 打包 HEAD 版与工作区版，Node 24 直接运行，预热后计时。
  - 行数：`src/logic/showcase.ts` 325 → 321。
- **设计记录**：不需要（纯逻辑，无视觉变化）。
- **提交**：未提交。
- **遗留**：T-021 里 `BuildScene` / `ShowcaseScene` 的 DPR / 手势 effect 去重仍未做。

### [T-016] 2026-12-07 · 逻辑层基准固化为可复跑脚本

- **做了什么**：新增 `scripts/bench-entry.ts`（场景与数据定义，参数化自 T-002 的对比基准）、`scripts/bench-logic.mjs`（esbuild 打包到系统临时目录、运行、排版成 Markdown 表，`--quick` 冒烟档）、`scripts/bench-logic.test.mjs`（解析器单测 + `--quick` 端到端；`@vitest-environment node`，因为 esbuild 的自检要求 `TextEncoder` 与 `Uint8Array` 同 realm）。脚本不写仓库、不留临时目录。
- **改动文件**：`scripts/bench-entry.ts`（新）、`scripts/bench-logic.mjs`（新）、`scripts/bench-logic.test.mjs`（新）。
- **取舍**：只测当前实现（不内置旧版源码）——「改前 / 改后」对比仍需手动做，但回归可见；D-19。
- **验证证据**：
  - `node scripts/bench-logic.mjs` 完整档（Node v24.14.0）【实测】：30 习惯 / 5 万条 → 统计页热图 冷 10.3 ms / 热 3.20 ms；今日页 6.64 / 0.02；月度海报 7.28 / 0.69；统计行 6.54 / 0.14。与 GOAL.md T-002 的参考值同量级（参考 7.93 / 2.45、6.14 / 0.02、6.19 / 0.71、5.89 / 0.14）。
  - `npx vitest run scripts/bench-logic.test.mjs` → 3 个通过；`ls $TEMP | grep bh-bench` → 0 残留；`npm run format:check` 通过。
- **设计记录**：不需要。
- **提交**：未提交。
- **遗留**：`bench-logic.mjs` 尚未写进 README（归 T-025 文档修复）。

### [T-024] 2026-12-07 · AGENTS.md 与门禁、目录导航对齐

- **做了什么**：`AGENTS.md`：§2.3 设计资产补上 `generatorsV3.ts` / `generatorsV6.ts`；§4 提交前自检从 3 条改为与 CI 一致的 5 条（并注明 CI 还跑 `build`）；目录导航补齐 `src/i18n`、`src/app`、`src/pet`、`src/audio`、`src/assets`、`src/testSupport`；新增 6 条隐性规则（存档字段白名单、单入口四窗口、分层与墓碑合并、打卡查询走索引、守卫测试清单、常见任务去哪改）；§5 补 `design:fix`、`format:check`、`check:versions`、`build`、`release:check`、`bench-logic`。
- **改动文件**：`AGENTS.md`（+33 / −4）。
- **取舍**：只做对齐与补充，不重排原有结构与既有条款；`design/` 相关流程一行未动。
- **验证证据**：`git diff --stat AGENTS.md` → 1 file changed, 33 insertions(+), 4 deletions(-)；§5 里每条命令都已存在于 `package.json` 或可直接执行【复核】；`npm run design:check` 通过。
- **设计记录**：不需要（工程文档，非用户可见）。
- **提交**：未提交。
- **遗留**：`README.md` 的文档清单与目录说明仍有过期项（归 T-025）。

### [T-028] 2026-12-07 · CI 补强

- **做了什么**：`.github/workflows/ci.yml` 新增独立 `rust` 作业（`cargo fmt --check` + `cargo test`，windows-latest，40 分钟超时；注释说明不需要先构建前端）；`package.json` 的 `format` 改为与 `format:check` 完全相同的范围（此前 `prettier --write .` 会重写 CI 不检查的文件）；`.github/dependabot.yml` 增加 `github-actions` 生态，并更新头注释；`src-tauri/src/lib.rs` 与 `credentials.rs` 按 rustfmt 格式化（纯格式：3 处补分号 + 1 个 match 分支并成一行，`cargo test` 7 个仍通过）。
- **改动文件**：`.github/workflows/ci.yml`、`.github/dependabot.yml`、`package.json`、`src-tauri/src/lib.rs`、`src-tauri/src/credentials.rs`。
- **取舍**：D-20（改 `format` 范围而不是把全部文件纳入格式检查，避免一次性重排 5 个无关文件）；Rust 作业独立成 job，前端失败不会掩盖 Rust 结果。
- **验证证据**：
  - 本地 `cargo fmt --manifest-path src-tauri/Cargo.toml --check` → 通过（修复前失败，`lib.rs` 两处）；`cargo test` → 7 passed（`lib.rs` 3 + `credentials.rs` 4）。
  - 强制重跑构建脚本（`touch build.rs`）且**没有 `dist/`** 时 `cargo test` 仍通过 → CI 的 rust 作业不需要先 `npm run build`【实测】。
  - 4 个 workflow 与 dependabot 的 YAML 全部可解析（python yaml）【实测】；`npm run format:check`、`check:versions`、`tsc`、`npm test` 全绿。
- **设计记录**：不需要。
- **提交**：未提交。
- **遗留**：CI 上的 rust 作业尚未真正跑过（要等下一次 push / PR）；`release.yml` 与 `release-macos.yml` 里内联重写的版本比较未改为调用 `check:versions` 脚本（低优先，留在本任务遗留里）。

### [T-034] 2026-12-07 · 读档适配器拒绝后可恢复

- 【复核】`src/store/persistence.ts:80` 把读档 Promise 拒绝纳入已有的读档失败分支，启动完成水合并暂停保存。用户导入备份后沿用已有恢复流程。
- 【实测】`src/store/persistence.load-rejection.test.ts:5` 的 `suspends persistence and allows import recovery when adapter.load rejects` 修复前因 Promise 拒绝而失败。修复后验证水合、暂停保存期间零写入、成功导入后一笔落盘及清除失败标志。定向测试 5 文件 / 49 用例通过，与 T-035 共跑。
- 【实测】五项门禁通过。`npx tsc --noEmit` 0 错误，`npm test` 141 文件 / 1,426 用例（143.69 s），`npm run design:check` 146 条，`npm run format:check` 与 `npm run check:versions`（0.2.5）通过。
- 【实测】生产代码 +7 / −2，新测试 27 行。保留既有断言。无性能指标。未提交。

### [T-035] 2026-12-07 · 修复砖月份结算防回拨

- 【复核】`src/logic/repairBricks.ts:51` 只推进有效的最近结算月份。设备时钟曾前跳并完成结算时，回拨后的月度补足要等到该结算月份之后。
- 【实测】`src/logic/repairBricks.test.ts:42` 的跨年回拨用例，修复前多发 2 块并把月份从 2027-01 写回 2026-12，修复后库存和月份都保持，2027-02 正常补发。新增无效月份回归用例也通过。定向 5 文件 / 49 用例，全量五项门禁同 T-034。
- 【实测】生产代码 +5 / −3，测试 +25 行。保留既有断言。无性能指标。未提交。

### [T-036] 2026-12-07 · 旧档全勤按落位事实恢复积木

- 【复核】`src/storage/adapter.ts:403` 优先匹配本地日期，再回退 UTC 日期。每块只匹配一次。无对应积木的领取保持有效，使用空蓝图标识让重建跳过。
- 【实测】`src/storage/adapter.test.ts:381,391,411` 的 3 个回归分别复现合并多出积木、跨时区同一块关联两天、损坏行抛异常。修复后通过。T-036…T-039 定向红为 4 文件，6 失败、86 通过。定向绿为 6 文件 / 109 用例。
- 【实测】五项门禁通过。tsc 0 错误，`npm test -- --maxWorkers 8` 141 文件 / 1,432 用例（114.35 s），设计 146 条，格式通过，版本 0.2.5。旧版领取未带时区，匹配依赖导入侧本地日与旧 UTC 日期候选。保留既有断言。无性能基准。未提交。

### [T-037] 2026-12-07 · 改型后的量化步进完整合并

- 【复核】`src/sync/merge.ts:101` 使用步进记录已有的数值识别量化历史。沿用同 ID 的撤销优先规则和旧档缺值时的习惯类型判定。
- 【实测】`src/sync/merge.test.ts:250` 的 `keeps recorded counter increments and their tombstones after changing habit type` 修复前只剩一条，修复后两种合并方向均保留两条、墓碑与奖励块。定向和五项门禁同 T-036。生产代码净增 1 行。保留既有断言。无性能基准。未提交。

### [T-038] 2026-12-07 · 替换失败的暂存文件只保留最新恢复版本

- 【复核】`src/storage/tauriStorage.ts:19,80,127` 记录本适配器最新的完整暂存文件。写完后续快照后才清理已被替代的文件。清理错误沿用原结果；既往进程遗留的恢复文件保留。
- 【实测】`src/storage/tauriStorage.test.ts:116` 修复前连续失败后两份暂存文件均留下，修复后只留最新，下一次替换成功后也清走该暂存。定向和五项门禁同 T-036。生产 +25 / −4，测试 +17 行。保留既有断言。无性能基准。未提交。

### [T-039] 2026-12-07 · 桌面档案最后查重时仍可取消

- 【复核】`src/storage/archive.ts:485` 在准备好最终目录和 README 路径后，原子重命名前最后检查取消信号。
- 【实测】`src/storage/archiveExport.test.ts:107` 修复前在最后查重时取消仍返回成功并定位文件，修复后返回取消且清理暂存目录。定向和五项门禁同 T-036。生产 +3 / −1，测试 +19 行。保留既有断言。无性能基准。未提交。

### [T-040] 2026-12-07 · 损坏存档备份失败保留原件

- 【复核】`src/storage/adapter.ts:750`、`src/storage/tauriStorage.ts:130` 在原文备份写入成功后才报告已恢复，失败时挂起保存。未来版本仍走升级分支。`src/storage/backups.ts:112` 在写手动快照前确保目录已创建，轮换旧快照失败沿用已写新快照的结果。
- 【实测】`adapter.test.ts:58`、`tauriStorage.test.ts:90` 各 2 个用例，覆盖坏 JSON 和可解析的非法形状在写备份失败时的行为。`backups.test.ts:154,168` 另外覆盖初次手动备份和轮换失败。6 个用例修复前失败，修复后通过。
- 【实测】五项门禁通过。tsc 0 错误，`npm test -- --maxWorkers 8` 142 文件 / 1,447 用例（41.31 s），设计 146 条，格式通过，版本 0.2.5。生产 +28 / −24 行。备份轮换失败时旧文件留待后续处理。保留既有断言。无性能基准。未提交。

### [T-041] 2026-12-07 · 旧档建筑纯日期在档案与年鉴使用本地日

- 【复核】`src/storage/archive.ts:127`、`src/logic/buildingArchive.ts:138`、`src/logic/yearbook.ts:138` 共用 `src/logic/dates.ts:41` 的时间戳入口。带时间与时区的历史时间戳按原时点处理。
- 【实测】`src/storage/archive.test.ts:167` 在 America/New_York 固定为纯日期 2026-01-01，修复前档案落成日 2025-12-31 且 2026 年鉴漏计，修复后档案、建筑档案与年鉴日期一致。生产 +14 / −17，测试 +25。全量门禁同 T-040。保留既有断言。无性能基准。未提交。

### [T-042] 2026-12-07 · 习惯导入保护有效行并拒绝损坏字段

- 【复核】`src/logic/habitImport.ts:93,160,184` 检测不闭合的 CSV 引号、跳过非文本 JSON 名称或非法显式排期，沿用省略排期时的日频默认值。用户界面沿用既有解析报错与跳过计数。
- 【实测】`src/logic/habitImport.test.ts:77,109,115` 修复前分别吞并下一 CSV 行、因名称转换抛错、把非法排期静默作为可导入项。修复后三个用例通过。生产 +23 / −37，测试 +32。全量门禁同 T-040。保留既有断言。无性能基准。未提交。

### [T-043] 2026-12-07 · WebDAV 条件创建防止首次同步覆盖

- 【复核】`src/sync/webdav.ts:208` 与 `src/sync/useSync.ts:321,333` 在确认远端无同步文件后用条件创建。冲突走已有 412 重拉合并流程。已存在但没有 ETag 的服务器仍走兼容路径。
- 【实测】`src/sync/useSync.test.ts:191` 的 `preserves a peer archive created between the initial empty read and the first push` 修复前会覆盖另一设备刚写入的习惯，修复后双方习惯都保留。生产 +12 / −5。定向测试包含本机 WebDAV 模拟服务器，全量门禁同 T-040。保留既有断言。无性能基准。未提交。

### [T-044] 2026-12-07 · WebDAV 自检检查响应体并清理超时遗留

- 【复核】`src/sync/diagnose.ts:248,549` 将 2xx GET 的响应体读取失败归入读回失败。PUT 传输异常后用短超时尝试清理本次诊断的临时文件，保留原阶段结果。
- 【实测】`src/sync/diagnose.test.ts:222,243` 修复前会误判读回成功，或在 PUT 超时时跳过清理。修复后报告正确阶段并使用同一临时路径清理。生产 +6 / −12，测试 +36。验证使用受控传输，无真实服务商走查。全量门禁同 T-040。保留既有断言。无性能基准。未提交。

### [T-045] 2026-12-07 · 隔夜提醒可更新为当天待办

- 【复核】`src/components/ReminderWatcher.tsx:38-46` 在当天通知逻辑前移除过期的待展示记录，继续按习惯去重。
- 【实测】`src/app/watchers.test.tsx:37` 修复前保留昨日的名称与时间，修复后保留当天的提醒。与 T-046 的定向红为 2 失败，绿为 3 文件 / 55 用例。生产 +6 / −1。全量门禁同 T-040。保留既有断言。无性能基准。未提交。

### [T-046] 2026-12-07 · 水合成功后清理已失效的最后一个专注会话

- 【复核】`src/app/TimerWatcher.tsx:28` 只在水合成功且可用时清理无效会话。`src/store/timerStore.ts:176` 在调用方确认数据可靠后接收空集合。既有保守调用继续保留会话。
- 【实测】`src/app/watchers.test.tsx:61` 证明水合前保留，成功水合后移除内存和本地存储中的孤立会话。生产 +7 / −9。T-045 / T-046 共用新增的 75 行监听器测试文件。定向与全量门禁同 T-045 / T-040。保留既有断言。无性能基准。未提交。

### [T-010] 2026-12-07 · 剩余模块边界审计

- 【实测】按交接要求从 `main` 的 `c557a82` 与 42 项工作树变更起跑，五项门禁命中原基线 140 文件 / 1,423 用例。Rust 独立测试 7 个通过，`cargo fmt --check` 通过。
- 【复核】逐项结论与代码、用例引用见 `GOAL.md` T-010。S-01、S-03、S-04、S-05、S-06 已修，S-02 由历史规格与现有用例确认是现行取舍。审计范围共验证归档、导入迁移、同步、自检、提醒和计时等路径。
- 【实测】T-034…T-046 共 13 项修复。新增 24 个测试，用例从 1,423 增至 1,447，142 文件通过。五项门禁同 T-040，`git diff --check` 通过。
- 【实测】相对接手快照，已跟踪差异增量 +507 / −135 行，另新增两个测试文件共 102 行及两份台账增量。保留既有断言。性能数字沿用既有任务，本审计未做前后性能测量。未提交。
- 【复核】剩余边界包括真实服务商兼容性、无 ETag 时的并发限制、旧档缺时区的匹配歧义、既有失败快照的人工恢复，以及已知跨设备库存取舍。

### [T-023] 2026-12-07 · 技术方案重评估

- 【复核】完成 [技术方案重评估](docs/superpowers/specs/2026-12-07-blockhabit-architecture-review.md)。比较 Canvas 2D、离屏缓存及 GPU，JSON、SQLite、日志及分片，TS、Rust 及 WASM，现行 WebDAV、版本向量及 CRDT，以及 Node 与 jsdom。每个方向给出现状、取舍、试点与回退条件。
- 【复核】结论优先保留现行架构，按 T-011…T-015 的实测瓶颈推进。性能范围、代码行数和测试精简估计引用 `GOAL.md`，区分既有实测与待复核的原审计数字。未新增性能测量。
- 【实测】新增文档 261 行，25 个本地链接可定位，12 项指定概念齐全。`npx tsc --noEmit` 0 错误，`npm test -- --maxWorkers 8` 142 文件 / 1,447 用例（51.70 s），`npm run design:check` 146 条，格式通过，版本 0.2.5。生产代码与既有断言无变更。未提交。

### [T-014] 2026-12-07 · 保存 IPC、托盘只读和后台计时

- 【复核】`src/storage/tauriStorage.ts:23,79` 缓存同一适配器的路径解析和目录准备，失败可重试。保留唯一临时文件写入与原子替换。`src/components/TrayMenu.tsx:22` 经 `src/storage/appearance.ts:7` 读取主题和语言，与 `src/platform/appearance.ts`、`src/storage/adapter.ts` 共用设置归一化及档案兼容性检查。
- 【实测】`src/storage/tauriStorage.test.ts:122,137` 按 Tauri JS API 调用计数。新适配器第一次保存 6 → 5，目录已经准备后 6 → 2，连续三次 18 → 9。三次保存中，`appDataDir` 6 → 1、`join` 3 → 1、`mkdir` 3 → 1，写临时文件和重命名各 3 → 3。早期 5 次基线少计 `join` 的 IPC。临时写失败后会重新准备目录并继续原子保存。
- 【实测】`src/components/TrayMenu.test.tsx:36,51,59` 覆盖旧档语言与主题、损坏档案不被改写、桌面只发送一次读取 IPC。`src/app/watchers.test.tsx:77` 的空闲专注轮询从每秒 1 次变为 0，随会话启停。`src/logic/useTodayKey.test.tsx:10` 验证两个日期消费者共用的轮询从 2 个变为 1 个，跨午夜聚焦立即刷新，卸载最后一个时释放。对应实现见 `src/app/TimerWatcher.tsx:20` 与 `src/logic/useTodayKey.ts:7`。
- 【实测】首轮定向回归 4 文件，5 失败 / 14 通过。补入桌面读 IPC 回归后，最终定向 4 文件 / 20 用例通过，新增共 7 个用例。五项门禁全绿，`npx tsc --noEmit` 0 错误，`npm test -- --maxWorkers 8` 146 文件 / 1,458 用例（43.81 s），`npm run design:check` 146 条，`npm run format:check` 通过，`npm run check:versions` 0.2.5。
- 【实测】相对 T-012 快照，已跟踪差异的增量为 +129 / −60 行，另新增生产文件 35 行和两个测试文件 118 行，扩展未跟踪的监听器测试 19 行，保留既有断言。【复核】托盘仍需读取与解析原始 JSON。对比度量的是 IPC 次数，原生窗口耗时与耗电未测。未提交。

### [T-015] 2026-12-07 · 建造场景的每帧分配清理

- 【复核】`src/render/BuildScene.tsx:73,150`、`src/render/buildscene/sceneGeometry.ts:20,38` 在蓝图、旋转或放置进度改变时准备地基、部分落位阴影、静态投影和上方邻块索引。绘制及命中共用落位坐标，见 `src/render/buildscene/sceneDraw.ts:21`、`cameraGesture.ts:76`、`sceneTypes.ts`。帧内复用积木选项，`src/render/isoGround.ts:61,101` 复用包围盒，`src/render/isoCube.ts:315` 只在虚影或高亮时构建额外描边路径。
- 【实测】`src/render/buildscene/sceneDraw.test.ts:97` 的 `reuses projected positions and cube options without changing draw order or the placed shadow` 从两次静态投影、两个选项对象变为零次静态投影、共用一个选项。第 113 行的 `keeps scheduled frames through cascade fall and squash, then redraws at settlement` 在前后实现均通过。定向基线 1 失败 / 1 通过，`src/render` 20 文件 / 210 用例通过。
- 【实测】采用 T-016 的 esbuild / Node 对比方式，Node 24.14.0，固定 60 Hz 时钟和模拟 Canvas 上下文，使用真实绘制函数与暖机后的精灵缓存。每轮 12 次级联暖机、18 次计量，前后各 3 轮取中位数。分配由 V8 堆采样估算，间隔 8 KiB，计入已回收样本。用时在关闭采样时独立计量。以下数据覆盖 JS 绘制，原生窗口渲染与冷启动准备耗时未测。

  | 蓝图 | 积木数 | 堆分配 KiB / 绘制 | 降幅 | JS ms / 绘制 |
  |---|---|---|---|---|
  | 城堡 | 190 | 270.0 → 125.9 | 53.4% | 0.108 → 0.073 |
  | 机器人 | 165 | 207.7 → 93.0 | 55.2% | 0.074 → 0.052 |
  | 火箭 | 107 | 149.6 → 69.1 | 53.8% | 0.059 → 0.041 |

- 【实测】Chrome 挂载真实 `BuildScene`，640×480，固定 60 Hz。完整级联的 rAF 次数前后为 221 / 372 / 372，计划总时长前后为 3,667.84 / 6,191.04 / 6,191.04 ms。另覆核空档到部分建成与旋转，以及透视单块掉落和完成回调。普通读回时透视场景在旧版自身也有像素哈希波动。统一主画布与积木精灵的 `willReadFrequently` 设置后，五个场景的 106 个像素样本与 569,807 条绘制操作均一致。当前工作树的基准和证据可用 `node .tmp-t010-baseline-56a6a987/scene-probe-compare.mjs` 复跑。
- 【实测】五项门禁全绿，`npx tsc --noEmit` 0 错误，`npm test -- --maxWorkers 8` 147 文件 / 1,460 用例（65.60 s），`npm run design:check` 146 条，`npm run format:check` 通过，`npm run check:versions` 0.2.5。生产 +209 / −194 行，新增测试 144 行，保留既有断言。未提交。

### [T-011] 2026-12-07 · React 渲染优化实现验收

- 【复核】`src/components/Heatmap.tsx:66,106,135` 首屏只算今天及历史日期，委托点击、焦点和键盘事件。尚未悬停或聚焦的未来格报日期与不可操作状态，探索时补齐旧版完成度提示，继续支持逐格浏览。历史达标口径保留。
- 【复核】`src/App.tsx:63,77` 共用达标汇总并给今日页提供稳定的跳转回调。`src/pages/Today.tsx` 与 `src/pages/today/TodayHabitSections.tsx:32` memo 化卡片派生和回调。`src/pages/stats/StatsMetricsView.tsx:35` 在指标视图内按习惯归组，固定补签回调。手账筛选只在手账视图计算。`src/components/MonthlyPosterModal.tsx:58,79` 复用矩阵、指标和连胜，保留引言换页的原绘制路径。
- 【实测】定向 4 文件从 5 失败 / 12 通过到 17 通过。用例 `skips future ... calculations until a cell is explored and keeps the original labels` 周三初始查询 7 → 3；`reuses Today card derivation across callback changes and refreshes it when check-ins change` 和 `updates the chronicle without deriving streak rows until the metrics view is shown` 均为 1 → 0；`draws new poster quotes without recomputing the matrix and streaks` 的首次矩阵查询 30 → 11，换引言的矩阵 / 连胜查询 30 / 1 → 0 / 0。
- 【实测】esbuild 分别打包前后版本，Chrome 生产 React，固定本地周三与相同数据。一次预热后，指标页挂载取 5 次中位数，手账中替换打卡数组引用、切换海报引言各取 7 次中位数。用时覆盖同步 React 更新及绘制命令提交。

  | 习惯 / 打卡 | 指标页挂载 ms | 手账更新 ms | 海报换引言 ms |
  |---|---:|---:|---:|
  | 20 / 10,000 | 19.3 → 19.5 | 1.6 → 0.6 | 1.0 → 0.2 |
  | 30 / 50,000 | 42.1 → 26.5 | 10.2 → 1.4 | 2.0 → 0.2 |

- 【实测】Chrome 今日页 DOM、探索未来格后的统计页 DOM、两条引言的画布像素 SHA-256 前后一致。统计热图保持单一 Tab 停靠点，方向键可聚焦未来格，未来格点击保持不可操作，历史漏签打开「补签打卡」弹窗。统一 Canvas 读回设置复核海报。
- 【实测】`npx tsc --noEmit` 0 错误，`npm test -- --maxWorkers 8` 149 文件 / 1,465 用例（78.37 s），`npm run design:check` 146 条，`npm run format:check` 通过，`npm run check:versions` 0.2.5。相对 T-015 快照的已跟踪差异增量 +464 / −268 行，另新增两份测试共 165 行。保留既有断言。待维护者进行任务原定的统计页 / 今日页验收。未提交。

### [T-029] 2026-12-07 · 假计时、临时夹具清理和 Canvas 提示

- 【复核】`src/components/TimeWheelPicker.test.tsx:57,77`、`src/platform/errorLog.test.ts:121,136` 将 12 处测试等待改为推进 Vitest 时钟。保留滚轮的 rAF 动画、原测试时间跨度与下载 URL 回收断言。`scripts/check-versions.test.mjs:13` 与 `scripts/make-latest-json.test.mjs:81` 由各用例的结束钩子清理其创建的独立目录。
- 【复核】`vite.config.ts:45` 加载 `src/testSupport/canvasSetup.ts:1`。jsdom 的默认 2D 桩沿用无原生 Canvas 模块时返回 `null` 的行为，有绘制断言的测试继续提供专用上下文。此设置随测试加载。
- 【实测】同一组单 worker、verbose 定向测试 2 文件 / 16 用例前后均通过。测试执行 3.13 → 0.46 s，含加载 7.68 → 7.04 s。`滚一格小时 → onChange 产出新的 HH:mm，分钟保持不变` 325 → 46 ms，`exports diagnostics as a local text download without network requests` 1,117 → 14 ms。脚本及三处 Canvas 来源定向测试 5 文件 / 32 用例通过，夹具残留和 Canvas 提示均为 0。
- 【实测】以分别从空目录起跑的 `npm test -- --maxWorkers 8` 前后对比，目标夹具目录残留 4 → 0，Canvas 提示 8 → 0。全量仍为 149 文件 / 1,465 用例，测试执行 14.06 → 13.52 s，含加载 78.37 → 75.90 s。`npx tsc --noEmit` 0 错误，设计 146 条，格式通过，版本 0.2.5。已跟踪差异 +28 / −18 行，另新增测试初始化 12 行。既有断言保留，早前基线临时目录保留供核对。未提交。

### [T-030] 2026-12-07 · 应用启动和习惯表单覆盖

- 【复核】`src/main.test.tsx` 以真实入口检查四类窗口分流、桌面调用次数、浏览器桌宠和演示启动顺序。`src/components/HabitDialog.test.tsx` 通过真实表单和 store 覆盖空星期拒绝保存、星期排序、专注分钟边界及逆序提醒。TrayMenu 的设置分支由 T-014 既有用例覆盖。
- 【实测】新增 9 个用例、260 行测试。定向 4 文件 / 13 用例通过，全量由 149 文件 / 1,465 用例增加到 151 文件 / 1,474 用例（28.42 s）。类型零错误，设计校验 146 条，格式和 0.2.5 版本校验通过。既有断言保留。
- 【复核】启动覆盖使用受控 Tauri 窗口和挂载替身，应用窗口原生走查见各验收任务。此次为补测，生产代码维持原行为。

### [T-025] 2026-12-07 · 文档入口、版本历史和发布说明

- 【复核】`CHANGELOG.md:6` 保留一节未发布，按 0.2.5 至 0.2.0 倒序排列，九轮旧条目纳入历史开发记录。核对 `41c250b..c557a82` 七个提交与 `CONTENT_VERSION`，标明当前 0.2.5 版本线含 35 座建筑、内容版本 6。旧交接原处标历史，新增 `docs/README.md`。
- 【复核】双语 README、`SECURITY.md`、`CONTRIBUTING.md`、问题模板、发布手册及真机清单更新路径、签名与 updater 判据。清除 `.prettierignore` 中过期路径。历史发布实测与当前验收条件各保留证据。
- 【实测】检查八份文档共 154 处本地链接、锚点及 npm 脚本引用。151 文件 / 1,474 用例（35.78 s），类型零错误，设计校验 146 条，格式和 0.2.5 版本校验通过。已跟踪差异 +133 / −117，新增文档索引 29 行。既有断言保留。真机清单为操作手册，本次未执行安装或发布。

### [T-022] 2026-12-07 · 无损压缩历史夹具和去除测试转发

- 【实测】用 Node 严格深比较前后解析值并逐字节比较规范 JSON。`scripts/fixtures/demo-state.json` 184,857 → 128,346 字节，`docs/release/fixtures/all-blueprints-complete.json` 475,705 → 330,795 字节，各为单行机器数据。保留历史 schema、蓝图和记录。演示夹具的跟踪策略见 Q-09。
- 【复核】`src/components/BottomSheet.test.tsx` 直接调用 `src/platform/dom.ts` 的滚动锁重置器。凭据替身、音频重置和精灵缓存统计仍支撑已有断言。过时的独立脚本归 T-020。
- 【实测】类型零错误，全量 151 文件 / 1,474 用例（32.07 s），设计校验 146 条，格式与 0.2.5 版本校验通过。已跟踪差异增量 +6 / −27,821，主要来自夹具排版。既有断言保留。

### [T-019] 2026-12-07 · 中文文案派生双语类型

- 【复核】`src/i18n/types.ts:4` 派生自 `locales/zh.ts`。按英文现有入口拆成九个中文分组，保留双语导出路径。`locales/en.ts` 以 `satisfies` 编译期检查键与签名；任意存档蓝图 ID 的查找在调用点显式使用字典类型，维持已有回退。
- 【实测】用 TypeScript AST 核对 118 个具名参数类型，搬入 40 条接口注释。前后逐项比较两个语言的键、顺序、621 个静态值与 91 个文案函数的样本输出。中文分组、入口与类型合计 1,596 → 920 行，净减 676 行。
- 【实测】首轮类型检查指出蓝图守卫仍用动态 ID，给词典加字典类型后编译通过，四项原断言保持。五项门禁通过，151 文件 / 1,474 用例（48.32 s），146 条设计记录，版本 0.2.5。

### [T-020/首批] 2026-12-07 · 退役未发布 schema 与无入口代码

- 【实测】浏览器、桌面启动以及有全勤和无全勤的 v1 导入四例先红后绿。`src/storage/adapter.ts` 拒绝 v1，原始本地存档触发既有读档保护路径；备份和同步使用相同版本门，远端专例验证零 PUT。公开的 v0.2.4 蓝图迁移回归全绿。
- 【复核】移除 WebDAV 下线预设及识别分支、从未接入的 manifest 解析器和旧别名、两份依赖缺失工具的废置脚本及生成 HTML。设置面板仍用同一已保存端点测试回显，导出仍验证文件清单、哈希和两个版本号。
- 【实测】停用用例对应已获准移除的 v1 迁移、下线预设和无调用方的解析器，当前版本合并测试改用 v2 夹具并保留原断言。定向 9 文件 / 132 用例；全量 149 文件 / 1,450 用例（32.34 s）；五项门禁通过，已跟踪增量 +8 / −1,009。
- 【复核】`design/APPROVALS.md` 的 AP-20261127-001 待维护者本人批准，T-020 其余已验证改动均保留未提交。

### [T-021] 2026-12-07 · 共用落成结算、相机变换和导出助手

- 【复核】`src/store/appStoreHelpers.ts` 集中选择空槽、落成和修复砖奖励、自动上展台、查看目标顺延。`src/store/appStore.ts` 的打卡和全勤保持各自的积木来源、奖励上色与视图状态事实。
- 【复核】`src/render/isoGeometry.ts`、`src/platform/dom.ts` 共用缩放、像素比和减少动效查询；`src/platform/download.ts` 共用三处 PNG 编码；`src/logic/dates.ts` 与 `buildingArchive.ts` 共用落成日及同口径的日期运算。跨夏令时的 UTC 日差、含端点的建造天数，以及不同恢复策略的存储读取仍按原合同运行。
- 【实测】五项门禁全绿，149 文件 / 1,450 例（32.84 s），类型零错误，设计记录 146，版本 0.2.5。Vitest JSON 报告逐项比较用例全名与状态，无增减或改名，既有断言保持。增量 +164 / −278，净减 114 行。本批没有独立的性能倍率结论。

### [T-017] 2026-12-07 · 复用测试夹具和 React 挂载

- 【复核】`src/testSupport/react.ts` 集中挂载、重渲染、卸载和测试 ID 查询，弹层测试仍沿用各自的容器查询与显式生命周期。`canvas.ts` 抽出四处同型假 Canvas，保留 1× / 2× 的变换和每个用例的绘制调用记录。
- 【复核】`src/testSupport/fixtures.ts` 和 `showcaseStore.ts` 共享本地 / UTC 时间、打卡、蓝图积木、存档与展台重置。兼容性测试沿用各自原始默认字段、记录 ID 和墓碑覆盖方式。
- 【实测】Vitest JSON 中 1,450 个运行时全名与状态逐项相同，既有断言保持。149 文件 / 1,450 例（33.15 s）及其余四项门禁通过。原文件增量 +108 / −557，新工具 116 行，净减 333 行。墙钟 32.84 → 33.15 s，单次运行不足以判断速度变化。

### [T-018] 2026-12-07 · 合并同模块测试与表驱动

- 【实测】从存档适配器、档案清单、全勤、连胜、等距几何和颜色测试中合并八个文件；抽取前后以 TypeScript AST 对照 203 个原用例体，断言原文保持。`src/logic/streak.test.ts`、`repairBricks.test.ts` 四组共 16 例逐个对应原输入和期望，沿用原用例标题。
- 【实测】`npm test` 149 → 141 文件，1,450 个完整用例名及状态逐项一致。改动增量 +650 / −721，净减 71 行。五项门禁全绿。此次墙钟 44.68 s，上一轮 33.15 s，未证实整套测试加速。
- 【复核】有独立环境或模块替身的套件分别运行，防止合并后替身串扰。所有代码与台账保留未提交。

### [T-011/人工验收] 2026-12-08 · 维护者确认 React 渲染优化

- 【复核】维护者接受 2026-12-07 的 Chrome 统计页、今日页、月度海报前后对照及五项门禁。原始性能数值、交互和像素证据见 [T-011] 的实现记录。本次只登记验收，代码增量为 0，既有断言保持。

### [T-026] 2026-12-08 · 设计流程和删除守卫

- 【复核】`design/README.md:10,107,169` 修正先记录、后实现、再登记的顺序、编号模板及历史审核入口。`scripts/design-ledger.mjs:125,190` 对 PR 合并基点、push 前提交、普通父提交、暂存与工作区检查删除，覆盖设计文件、生成器、图标和主题令牌。
- 【实测】隔离 Git 夹具中，原实现四个新用例失败。修复后定向 9 例通过，包含已提交删除、PR / push 多提交范围、精确审批、令牌值修改和重排、暂存删除。主代理复跑五项门禁全绿，141 文件 / 1,455 用例（30.23 s），设计记录 146 条，版本 0.2.5。
- 【复核】改动增量 +300 / −40，原断言保留。脚本识别文件删除及每个主题令牌声明数量减少，章节、表格行和蓝图文件内数据变更仍靠人工审核。仓库原有变更全部未提交。

### [T-027] 2026-12-08 · 根应用、排除测试与 Node 脚本类型检查

- 【复核】`tsconfig.json` 纳入原排除的 7 个测试。`tsconfig.node.json:4,12` 检查 Vite、`scripts/bench-entry.ts` 与 9 个 MJS，固定 `noEmit`。CI 增加独立类型命令。`package.json` / lock 只新增获批的 `@types/node@22.20.7` 及其 `undici-types` 传递依赖。
- 【实测】新增 JS 类型检查首次报告 11 条，集中于发布检查的两个可选输入；显式保留其 `undefined` 默认后归零。定向 23 例，既有断言保留。生产构建成功（274 模块），主 JS 分块 506.91 kB，Vite 继续提示超过 500 kB。
- 【实测】主代理独立运行根和 Node tsc 及五项门禁，类型零错误，141 文件 / 1,455 例（34.86 s）、设计记录 146、版本 0.2.5。增量 +33 / −21。未提交。

### [T-031] 2026-12-09 · Hooks lint、覆盖门禁与工具链基线

- 【复核】`eslint.config.mjs` 对整个 `src` 执行两条 Hooks 规则；修正七处报告中的依赖或命名，Polaroid 在原画面输入变化时重绘并保留一处注释解释。CI 运行 Node 类型、lint、覆盖测试和生产构建，原 Rust 作业保留。`.nvmrc`、`.editorconfig`、包的 Node/npm 约束和工程文档同步。
- 【实测】从已停止支持的 ESLint 9 改用兼容的 10.16.0，和两项插件一起通过 lint。新增锁条目来自批准依赖，原锁文件已有包的版本无变化。覆盖门限按语句 74%、分支 66%、函数 66%、行 75.5% 设定；独立实测 74.26%、66.68%、66.13%、76.00%。
- 【实测】全量五项及新增门禁通过，141 文件 / 1,455 用例，运行时全名和状态一致。Git 临时夹具在带插桩运行时耗时 6.5–8.5 s，五例局部超时提高到 20 s，断言原样保留。生产构建通过，主 JS 约 507 kB，Vite 仍告警。CI 的 Node 22 作业未在本地运行，本机为 Node 24.14 / npm 11.9。
- 【实测】已跟踪增量 +1,615 / −133，其中锁文件 +1,557 / −93。三个新配置 26 行。未提交。

### [T-008] 2026-12-09 · 量化达标日、补签与连胜奖励

- 【复核】`src/logic/checkInIndex.ts:151` 基于有效记录和最新目标缓存量化达标日，`src/logic/streak.ts:136` 复用该日表。`src/store/appStore.ts:208` 以真实步进与同一时点结算，`useRepairBrick` 保留补签事实和原数值。同日回落重跨、撤销后重打、没有蓝图槽都由量化里程碑事实去重；存档及同 ID 墓碑合并均保留标记。
- 【实测】Terra 在改生产前跑 6 例，5 失败 / 1 通过，分别复现累计、墓碑与目标变更、周频、自定义、韧性及提前发奖励等边界。修复后定向 6 文件 / 124 例。额外的固定种子差分用逐日有效值参考覆盖 40 天、两习惯、五组目标及补签。主代理复跑五项门禁，143 文件 / 1,464 例（66.68 s），设计 147 条，版本 0.2.5。既有断言保持。
- 【实测】生产构建通过，主 JS 508.06 kB，仍有 Vite 500 kB 提示。改动已跟踪增量 +96 / −13，含设计登记与同步回归；量化索引现 189 行，新两份测试 224 行、新设计记录 37 行。
- 【复核】D-20261209-001 为 `proposed`，待人工审核。旧版无标记且无数值的补签无法可靠区分，仍按已有事实计算。同步墓碑按既有 90 天规则回收。未提交。

### [T-032] 2026-12-09 · G-001 五项审计与归档

- 【复核】`docs/superpowers/plans/goal-G-001.md` 保存五项结论和完整历史。核对 46 个任务、24 条发现、15 条决策及 13 个问题，归档与根台账的本地链接均可解析。根 `GOAL.md` 保留现行接手规则、门禁和四个未结任务。
- 【实测】`node scripts/bench-logic.mjs` 在 Node 24.14.0 下测三档数据，各取七次最小。30 习惯 / 5 万打卡的冷 / 热毫秒分别为热图 7.68 / 2.34、今日 6.54 / 0.02、海报 6.98 / 0.63、统计行 6.28 / 0.14。各路径冷热结果一致。旧版前后倍率采用 T-002 的历史对照。
- 【实测】按相同路径、扩展名与物理行口径，排除 JSON 夹具、设计和文档，`c557a82` 至当前工作树为 63,716 → 65,911 行。净增加 2,195 行（3.45%），主要来自测试。减半目标未达成。
- 【实测】原五项全绿，143 文件 / 1,464 用例，设计 147 条，版本 0.2.5。Node 类型、Hooks lint、覆盖率、生产构建及 Rust 7 例均通过，行覆盖率 76.08%。`git diff --check` 通过。T-008、T-012 待验收，T-020 待人工签字，T-033 排在其后。改动保留未提交。

### [T-008/人工验收] 2026-12-09 · 维护者确认量化连胜

- 【复核】维护者确认 T-008 验收通过。量化习惯当天达标才计入连胜，补签恢复连胜并保留实际数值。实现、红绿对照和差分用例见 [T-008] 及设计记录 D-20261209-001。更新 `GOAL.md` 和 G-001 归档的现行摘要。
- 【实测】重新运行五项门禁全绿，143 文件 / 1,464 例（76.07 s），设计记录 147 条，版本 0.2.5。用 Vitest JSON 比对，两次运行的 1,464 个用例全名与状态一致。验收登记的源码增量为 0 行，既有断言全部保留。改动保留未提交。

### [T-020] 2026-12-10 · 清理退役的桌宠蓝图生成器

- 【复核】维护者批准 AP-20261127-001 并授权 Codex 登记，审核名取仓库 Git 配置 `LeeCM`。Terra 删除 `src/logic/blueprints/generatorsV4.ts`，在同目录的 `generatorsV4.tombstone.md:1` 留下审批号、设计记录 D-20261127-125 和旧档迁移位置，并将 `design/APPROVALS.md:33` 从 `approved` 更新为 `done`。两个生成器无调用方，`src/storage/adapter.ts:636` 仍调用公开旧档迁移。
- 【实测】源文件减少 25 行，新增一行 Markdown 墓碑。比对清理前后的文件内容确认现有断言全部保留。此次清理未测运行时性能。
- 【实测】主代理独立复跑五项门禁。`npx tsc --noEmit` 零错误，`npm test -- --maxWorkers 8` 通过 143 文件 / 1,464 例（33.53 s），`npm run design:check` 通过 147 条记录，`npm run format:check` 通过，`npm run check:versions` 通过（0.2.5）。测试 JSON 的 1,464 个用例全名及状态与清理前一致，其中设计守卫、蓝图目录、内容版本、存档适配与旧档迁移共 5 文件 / 116 例。`git diff --check` 通过。改动保留未提交。

### [T-012] 2026-12-10 · 维护者验收 Windows 原生桌宠

- 【复核】维护者确认 T-012 验收通过。事件调度、定向测试及 18 秒固定时间轴的浏览器像素对照见 G-001 归档的 T-012 历史条目。本轮登记的源码增量为 0 行，既有断言保持。
- 【实测】Terra 从当前工作树启动隔离 Windows Tauri 实例。主代理核对 `pet` WebView2 的 30.033 秒 / 649 帧画面，确认 1.378 秒睁眼、1.424–1.471 秒闭眼、1.516 秒再睁眼。同一个原生窗口 263 次位置采样的 x 从 2400 移到 2448，第二段移动后停稳在 2408。视频采样约 21.6 fps，位置数据来自 Windows 窗口坐标。
- 【实测】复核 Win32 `PostMessage` 输入及原生窗口可见性。左键单击后主窗保持隐藏，释放间隔 140 ms 的两次左键点击使主窗显示。右键两次使桌宠菜单显示及隐藏。画面取自实际 WebView2，输入为 Win32 合成消息。本地原始证据保留在 `.tmp-t012-native/`，含 `pet-capture.mp4`、`blink-sequence.png`、`positions.csv`、`left-click.log` 和 `click-image.log`。
- 【实测】验收登记前五项门禁复跑全绿。TypeScript 零错误，143 文件 / 1,464 例（31.30 s），设计记录 147 条，格式通过，版本 0.2.5。测试全名和状态与原生走查前一致。改动保留未提交。

### [T-033/已授权清理] 2026-12-10 · 本地分支、工作树与远端收尾

- 【实测】删除本地已合并分支 `chore/release-prep`（`75b9e66`）、`release/0.2.5`（`41c250b`）、`claude/pet-v2`（`42425ee`）及 `claude/nifty-galileo-c8a029`（`c557a82`）。删除后逐个以 `git branch --contains` 确认 `main` 包含原尖端。
- 【实测】移除干净的 `desktop-pet-enhancements-fabae9`、`nifty-galileo-c8a029` 和 `relaxed-matsumoto-494dc3` 工作树。三者的 12 组忽略内容原样移动到仓库内 `.tmp-t033-preserved/`，核对各路径存在后移除工作树。`busy-hertz-53291f` 和 `design-optimization-ideas-bdf8f7` 的文件状态分别为 52 条和 11 条，清理前后均保留，检出的分支继续存在。
- 【实测】执行维护者明确批准的 Q-13，绑定实时核实的提交号，原子删除 `origin` 上的两个已合并普通分支及六条 Dependabot 分支。`git ls-remote --heads origin` 复查只剩 `main` 与 `claude/relaxed-matsumoto-494dc3`，尖端仍为 `c557a82` 和 `f6386b1`。GitHub REST 复核关联 PR #3、#4、#5、#6、#8、#9 均已关闭。
- 【复核】比较 `main...` 的分支改动。`5d4e57e` 的桌宠窗口功能由现行独立 WebView2 窗口覆盖，弹窗防滚穿已在 `src/platform/smoothScroll.ts` 实现并有两个原回归。旧分支继承的触控板与减少动态策略超出它新增的滚动差异。`f6386b1` 的周频、图鉴和 WebDAV 通用地址已有后续实现，静默取消专注会话与 D-20261110-064 的用户确认规则冲突，环境光会改变像素。同页调色板缓存的生产调用均用默认文档。两分支的 D-081/082/083 与当前设计台账编号冲突。本轮保留两条含独有提交的本地分支，没有移入代码。
- 【实测】清理后五项门禁全绿，TypeScript 零错误，143 文件 / 1,464 用例（32.45 s），设计记录 147 条，格式通过，版本 0.2.5。按测试 JSON 对比，用例全名和状态一致。工作树的 191 项未提交变更保留，未暂存、未提交。
- 【复核】T-033 的完整验收仍阻塞。两个有未提交内容的工作树持有已合并分支，而 `5d4e57e`、`f6386b1` 仍无法从 `main` 到达。按维护者保护工作树和不提交的要求保留这些分支，完整验收条件仍记在 GOAL。

### [T-033] 2026-12-10 · 保留旧工作树与分支历史，完成本地清理

- 【实测】获维护者同意后，只将两个旧工作树的 HEAD 分离在原提交 `83154b4` 和 `af2ddec`。核对各自索引哈希、52 项与 11 项未提交内容的文件哈希及状态均一致。工作树原路径保留，两条已合并本地分支已删除。
- 【实测】合并提交 `0b58cfa` 把已对照的 `5d4e57e` 与 `f6386b1` 保留为 `main` 的祖先。Git 树与原主线 `c557a82` 一致，本轮工作树改动也经前后比对一致。两个旧本地分支随后按已合并分支删除，`git branch --merged main` 只列出 `main`。Q-13 的远端清理见上一条记录。
- 【实测】收尾后五项门禁全绿。TypeScript 零错误，143 文件 / 1,464 例（31.16 s），设计记录 147 条，格式通过，版本 0.2.5。用例全名和状态一致。Node 类型检查、Hooks lint、覆盖率门禁、Rust 格式及 7 个离线测试均通过。
- 【复核】G-001 的实施与完成台账作为一次本地集成交付，保留跨任务文件的完整变更。交叠的历史修改以归档和完成日志追溯。性能与精简目标的实测边界见 G-001 审计。

### [T-047] 2026-12-12 · 准备 BlockHabit 0.2.5 正式发布

- 【复核】按维护者确认，发布与本地一致的 0.2.5。三个构建入口以及 npm、Cargo 锁文件均为 0.2.5。发布说明和变更日志记录数据保护、升级路径及多个设备共用一个 WebDAV 存档的注意事项。
- 【实测】隔离回放已发布的 `v0.2.4` 源码 `c3b6683` 和本地新版，4 个跨版本用例全绿。旧版桌面适配器生成的存档可由新版加载，习惯、实际打卡数值和已落位积木保留。旧版重新读取新版存档时返回 `needsUpgrade` 并保留原始字节。模拟 WebDAV 中，新版用原 ETag 条件写入升级内容，旧版遇到升级存档只执行 GET。
- 【复核】0.2.4 与 0.2.5 的应用标识、存档文件名、更新端点和签名公钥一致。生产前端目录在 Tauri 里配置为 `../dist`，由构建嵌入二进制。
- 【实测】本地五项门禁全绿，143 个测试文件 / 1,464 例通过（29.25 s），设计记录 147 条，格式检查通过，版本一致。

### [T-049] 2026-12-12 · 校准 Windows CI 覆盖率作业并发

- 【实测】GitHub CI `48833168246` 两次运行均在 `src/logic/streak.test.ts:442` 的跨时区差分用例触发原 5 秒超时。第二次该文件 28 例合计耗时 9.18 秒，其他 1,463 个用例通过。
- 【复核】`.github/workflows/ci.yml:48` 仅在 Windows 覆盖率作业将 Vitest 的 worker 上限设为 2，新增 3 行。用例、既有断言、超时和覆盖率门槛保持一致。应用源码与构建配置无改动。
- 【实测】同样以 2 个 worker 在本机启用 V8 覆盖率，跨时区用例 1.21 秒，全量 143 文件 / 1,464 例通过（163.38 s），全部用例名与状态和 G-001 基线逐项相同。语句、分支、函数、行覆盖率分别为 74.40%、66.87%、66.22%、76.15%。本地原 8 worker 全量覆盖作业耗时 55.53 秒，调整用于降低共享 runner 的 CPU 争用。
- 【实测】本地五项门禁全绿，143 文件 / 1,464 例（59.97 s），设计记录 147 条，版本 0.2.5。云端发布门禁见 T-048。

### [T-048] 2026-12-12 · 发布并验证 BlockHabit 0.2.5

- 【实测】发布提交 `b2c51fb` 通过 GitHub CI `48835688773` 和 CodeQL `48835688853`。覆盖率作业 143 文件 / 1,464 例通过，跨时区差分用例由超时恢复到 2.48 秒，行覆盖率 76.15%。设计记录 147 条，Rust 7 例通过。Windows `48836565627` 和 macOS `48836576930` 发布工作流均成功。
- 【实测】远端标签 `v0.2.5` 和 `v0.2.5-macos` 同指 `b2c51fb`，GitHub Latest 为 Windows 正式版，两份 Release 均含核实过的双语升级说明。`v0.2.4` 和 `v0.2.4-macos` 的发布入口保留。
- 【实测】本地运行 `npm run release:check -- --version 0.2.5 --download`，Windows 的公开更新清单、安装包摘要和 Minisign 签名共 14 项通过。另下载 MSI 与 macOS 通用 DMG，与各自 `.sha256` 文件及 GitHub 摘要核对。MSI 数据库内的 `ProductVersion` 为 0.2.5。
- 【实测】本地桌面快捷方式目标的产品版本与文件版本均为 0.2.5。直接比对 `f792049` 与发布提交，应用源码和构建配置相同。隔离回归 7 例通过，验证 0.2.1 至 0.2.4 的本地存档迁移、旧版回读保护，以及 0.2.4 的 WebDAV 写入保护。共享 WebDAV 的设备应先全部升级再同步。
- 【实测】收尾复跑五项门禁全绿，143 个测试文件 / 1,464 例，全部用例名与状态一致。设计校验 147 条，格式检查通过，版本一致。
- 【复核】收尾只登记文档，无产品代码、性能路径或现有断言调整。运行边界、公开产物哈希与工作流链接见 [G-002 发布记录](docs/superpowers/plans/goal-G-002.md)。

### [T-050] 2026-12-12 · 评估 0.2.5 轻量化与交互体验

- 【实测】在独立 Chromium 生产预览中走查今日、建造、展台、统计和弹窗。复现未计时记满 25 分钟、休息日 0/3 与 1/4 并存、快速连续打卡时后一次弹窗提前消失。仅完成评估，未修改应用或测试。
- 【实测】8 项和 40 项习惯各带 90 条记录时，统计切页双帧计时的 5 次中位数为 18 ms 和 72 ms。独立评审包含 9 个主题和 19 张截图，在 1366、900、360、320 px 宽度离线核验切换、放大与关闭。复现条件和边界见 [G-003](docs/superpowers/plans/goal-G-003.md)。
- 【实测】收尾复跑 `npx tsc --noEmit`、`npm test`、`npm run design:check`、`npm run format:check`、`npm run check:versions` 均通过。沙箱默认临时目录首次出现 EPERM，收尾将临时目录指向仓库忽略目录，143 个测试文件 / 1,464 例全绿（42.40 s），设计记录 147 条，版本 0.2.5。

### [T-051] 2026-12-13 · 专注入口

- 【复核】未计时只启动，完成按有效会话记录。以下 G-004 条目均未提交、待人工验收，共用 T-068 门禁和[验收记录](docs/superpowers/plans/goal-G-004.md)。

### [T-052] 2026-12-13 · 今日口径

- 【复核】按应做习惯统一计数与全勤，保留运行中计时；全休不发全勤块。

### [T-053] 2026-12-13 · 弹窗竞态

- 【复核】退场计时与随笔绑定各自打卡，旧回调不再关闭后一个弹窗。

### [T-054] 2026-12-13 · 量化步进

- 【实测】同轮双减仅写入 +250、-250，快速加量至 2,000 只完成一次。

### [T-055] 2026-12-13 · 滚动

- 【复核】横向与微小位移交给原生；插值中途切减少动态会取消后续帧。

### [T-056] 2026-12-13 · 反馈与数据复查

- 【实测】周频两次达标不额外加一周，卡片和奖励均为 7 周；【复核】月报排除撤销记录，混合连胜分单位显示。

### [T-057] 2026-12-13 · 今日首屏

- 【实测】8 项混合样本，900×600 完整行 0 → 2，1100×760 为 1 → 3；管理动作移入更多菜单。

### [T-058] 2026-12-13 · 弹窗与设置

- 【实测】新建和设置的底部/右侧留白 1/1 → 15/25 px，嵌套确认反向 Tab 不逃逸。

### [T-059] 2026-12-13 · 空场景

- 【实测】最小窗口新建按钮底边 574 → 327 px；保留地基、空展台和图鉴对照。

### [T-060] 2026-12-13 · 多尺寸

- 【实测】四主题、双语及补充尺寸共 34 例，检查无错误；390 px 触摸模拟统计项对齐。

### [T-061] 2026-12-13 · 动效与中断

- 【复核】按压、悬停、反馈和减少动态共用既有令牌；普通与减少动态交互均走查。

### [T-062] 2026-12-13 · 分级落块

- 【实测】首块弹窗、第二块卡内反馈，随笔、心境和撤销可用；落成另有回归测试。

### [T-063] 2026-12-13 · Canvas

- 【实测】缩放、拖动后画布哈希分别变化；减少动态桌宠 9 秒清屏 63 → 0，不等同于普通模式提帧。

### [T-064] 2026-12-13 · 同样本基线

- 【实测】同一基准脚本两版 FCP 均为 120 ms，首卡 DOM 65.4 → 76.2 ms；原生隔离探针单列。

### [T-065] 2026-12-13 · 统计热图

- 【实测】40 × 90 切页中位 72.4 → 13.6 ms，初始日期格 3,640 → 273，末行聚焦及补签确认可达。

### [T-066] 2026-12-13 · 窗口与字体

- 【实测】前端产物 5,930,311 → 5,786,521 B，字体请求 9 → 5；只拆窗口入口，保留静态页签。

### [T-067] 2026-12-13 · 缓存与后台

- 【实测】连续 40 次打卡后存活索引 40 → 1，Node 堆增量 18,683,144 → 370,896 B；resize 监听 42 → 1。

### [T-068] 2026-12-13 · 本地验收

- 【复核】`npx tsc --noEmit`、`npx tsc -p tsconfig.node.json --noEmit`、`npm run lint`、`npm run format:check`、`npm run check:versions`（0.2.5）、`npm run design:check`（155 条）、`npm test`（155 文件 / 1,543 例）、`npm run test:coverage`（语句 77.27%、分支 69.66%、函数 70.42%、行 78.94%）、`npm run build`、`cargo fmt --check`、`cargo test --offline --locked`（7 过）均通过。证据见 `.tmp-g004/{close,verify,final}-*.log`，以验收记录指定批次为准。
- 【实测】浏览器 JSON 导入导出、坏文件拒绝与未来版本保护通过；隔离 Tauri 四窗启动并正常退出。WebDAV 为本地 HTTP 双端回归，不是线上同步。D-20261213-001 至 008 保持 proposed，维护者审批、实机与长期资源验证待办。

### [T-068] 2026-12-13 · 补充：本地 main 集成

- 【复核】维护者授权将 G-004 纳入本地 main。提交前复跑 TypeScript、测试（155 文件 / 1,543 例）、设计台账（155 条）、格式、版本一致性（0.2.5）五项通过，日志 `.tmp-g004/integrate-*.log`。与代码同提交，保留待验收状态；本次不推送或发布。

### [T-069] 2026-12-13 · 更新本机桌面快捷方式

- 【复核】`93f6154` 执行 `npm run tauri -- build --no-bundle` 成功。`npx tsc --noEmit`、`npm test`（155 文件 / 1,543 例）、`npm run design:check`（155 条）、`npm run format:check`、`npm run check:versions`（0.2.5）通过，日志在 `.tmp-g004/desktop-93f6154/`。
- 【实测】回读桌面 `BlockHabit.lnk`，目标为 `%LOCALAPPDATA%\BlockHabit\local-builds\93f6154\blockhabit.exe`，工作目录与目标目录一致，图标和参数不变。目标与构建产物 SHA-256 均为 `2DB250C21A39730777157DF63522013EF643210AECD7F5AE154E3A3D3A519AE3`。同目录 `BlockHabit-before.lnk` 指向保留的 `f792049-2` 旧版。未启动应用或操作真实存档。

### [T-070] 2026-12-13 · 根目录提供桌面图标副本（待验收）

- 【实测】`logo.png` 可解码为 512×512 PNG，20,504 字节，与 `src-tauri/icons/icon.png` 的 SHA-256 一致。按本机 Orca 查找顺序首先命中。D-20261213-009 待审核，侧栏未实测。
- 【实测】`npx tsc --noEmit`、`npm test`（155 文件 / 1,543 例）、`npm run design:check`（156 条）、`npm run format:check`、`npm run check:versions`（0.2.5）均通过。

### [T-071] 2026-12-13 · 可移植 UI 组件库对齐

- 【复核】维护者要求提交、合并并更新桌面快捷方式，视为批准 D-20261125-114、D-20261125-115 与 D-20261213-010；组件库记录因主工作树未提交的根目录图标记录占用 D-20261213-009 而改编号。
- 【实测】`npx tsc --noEmit` 0 错误；`npm test` 158 文件 / 1,577 例全过；`npm run design:check` 158 条通过；`npm run format:check` 与 `npm run check:versions`（0.2.5）通过。此前同批代码的 `npm run ui:build`、example 类型检查、`npm run lint` 与 `npm run build` 均通过。

### [T-072] 2026-12-13 · 组件库并入 main 并更新桌面快捷方式

- 【复核】`feat/portable-ui-current-rhythm` 已 fast-forward 合入本地 `main`，合并后提交为 `e6c0fac`；未推送、未改版本号。主工作树既有 T-069/T-070/root-logo 未提交成果已保留。
- 【实测】合并后 `npx tsc --noEmit` 0 错误；`npm test` 158 文件 / 1,577 例全过；`npm run design:check` 159 条通过；`npm run format:check`、`npm run check:versions`（0.2.5）、`npm run lint`、`npm run ui:build` 均通过。
- 【实测】`npm run tauri -- build --no-bundle` 成功；产物复制到 `%LOCALAPPDATA%\BlockHabit\local-builds\e6c0fac\blockhabit.exe`。回读桌面 `BlockHabit.lnk`，目标为 `%LOCALAPPDATA%\BlockHabit\local-builds\e6c0fac\blockhabit.exe`，工作目录为 `%LOCALAPPDATA%\BlockHabit\local-builds\e6c0fac`，参数为空，图标仍为 `src-tauri/icons/icon.ico`；目标与 Release 产物 SHA-256 均为 `E077C658723C90D5AA304DC2E835BC55C312B375709DB33B4015EF2CD7242AF4`。操作前快捷方式已复制到 `%TEMP%\BlockHabit-lnk-before-e6c0fac-20261213193237.lnk`。未启动应用或操作真实存档。

## 2026-12-14 · T-073 · G-004 共享 UI 接入后复验（待验收）

- 【复核】3255b70 保存的生产预览是旧版，93f6154 是五阶段实现，e6c0fac 是本轮 main 构建。后续共享 UI 接入涉及主应用 7 文件。保留接手时全部 7 项工作树变化，本轮只补台账、复验与独立证据，未改业务代码。
- 【实测】根目录 .tmp-g004-recheck14/ 下 results、verify、actions、performance 记录各命令退出 0。npx tsc --noEmit、Node 类型、npm test（158 文件 1577 例）、design:check（159）、format:check、check:versions（0.2.5）、lint、test:coverage（语句 77.43%、分支 69.96%、函数 70.79%、行 79.08%）、build（独立 dist）、cargo fmt --check 与 test --offline --locked（7 过）。targeted.log 另跑 10 文件 85 例通过，含回环 WebDAV 与旧档升级。
- 【实测】old/、new/ 同脚本同尺寸截图，900×600 完整行 0 → 2，1100×760 为 1 → 3，首排含按钮下沿 645 → 382。移动 390×844 四主题双语四页。浏览器正常及减动验证见 repro/accepted.json、a1 至 a3 日志。离线 report.html 28 图解码通过。
- 【实测】perf/before.json、after.json：8/40 项各 90 条，统计首次 27.8 → 20.4、90.5 → 22.1 ms，后五次中位 18.4 → 13.8、78.9 → 11.7 ms。40 项日期按钮 3640 → 273。首卡进入 DOM 5 次中位 58.6 → 85.8 ms，存在回退。隔离测试壳 native-{base,after}14 至 16，四窗各三次就绪，主窗进程启动至 DOM 上报中位 957 → 866 ms，WebView2 约 10 秒私有内存中位 296.7 → 288.7 MiB。样本不证明长期功耗改善。
- 【复核】沿用 goal-G-004.md 人工清单，D-20261213-001 至 008 待审。未操作安装版、真实用户档或远端。启动回退需后续单独剖析，不能把统计收益外推到启动。

## 2026-12-14 · G-004 · T-074、T-075 已完成，T-076 待验收

- T-074 【实测】3255b70 原包及 e6c0fac 接手包逐文件 SHA-256 复核一致。保留旧样本，新增 .tmp-g004-t074/。旧产物检查 red、单主窗试验 red-deps 失败，最终产物检查退出 0。主窗加载提示提前发现模块，桌宠与托盘不请求主窗。三版各 18 轮，首卡 DOM 中位 53.65 / 64.85 / 57.00 ms、按钮命中 96 / 108.85 / 99.2、FCP 104 / 116 / 106。另 12 轮实际操作确认新包只启动专注。首卡 P90 接手 72.8 / 最终 74 ms，未证明尾部改善。40×90 统计后五次中位 82.7 / 10.7 / 11.7 ms，日期按钮 3640 / 273 / 273。最终包 5,789,640 B。
- T-074 【实测】新包主窗、托盘菜单、桌宠、桌宠菜单加载脚本分别 726053、368620、383856、364751 B（扣除探针）。约 20 s 预热后再采样约 21 s，进程组波动仍大，不作长期功耗结论。独立标识 io.local.g004probe.lee1214t074 首次打卡后退出，第二进程使用全新 WebView2 目录从独立存档恢复同一打卡与积木。另核验浏览器重启、模拟跨日、Canvas 拖动缩放及隐藏恢复。见 perf/、native-restart.log、restart.log、lifecycle.log。未操作安装版或真实存档。
- T-075 【复核】维护者 2026-12-14 在 Orca 任务 6 的 e50 对 e48 原答「保留全部八项设计」，由组长转达。已登记 D-20261213-001 至 008 为 approved，审核人 LeeCM；正文保留，索引核对见 approval.log。009、010 及原有人工体验状态不变。
- T-076 【实测】首次点击发现 25:01 与刚开始显示已专注 1 分钟，旧逻辑新增边界 3 例失败，修后专注卡 13/13 通过。实际入账与提前结束规则未改。双语首屏 25:00、0 分钟，1 分钟后正确递增，确认后一次 25 分钟与一块积木，见 final-clock.log。D-20261214-001 待审。
- 【实测】最终 npx tsc --noEmit、Node 类型、npm test（158 文件 1581 例）、design:check（160 条）、format:check、check:versions（0.2.5）、lint、test:coverage（语句 77.43%、分支 69.96%、函数 70.79%、行 79.08%）、生产构建、Rust 格式与离线锁定测试 7 例均退出 0。含回环 WebDAV、缓存与相机的靶向 18 文件 122 例通过。独立输出 exits 逐项记录命令和状态，report.html 38 图离线解码、放大及 1100/390 宽度检查通过。审批和人工清单见统一计划。

## 2026-12-14 · G-004 · T-077 后台复核与 T-078 设计审批

- T-077 【实测】原生窗口隐藏后，WebView2 仍报告页面可见。修前 3 个原生显隐用例失败，修后桌宠 6 例通过。Rust 在操作窗口后发送实际显隐状态；桌宠注册监听后核对初值，迟到的查询不会覆盖更新事件。未改变提醒、计时或可见动画。
- 【实测】.tmp-g004-t077/ 中 A 为 e6c0fac，B 为 T-076，C 为本轮。02:16:50 至 02:24:54，9 次启动、18 段各约 13 秒，原生标识 io.local.g004probe.lee1214t074 的合成档每次前后哈希一致，每段稳定为 1 个测试壳和 9 个 WebView2。全隐藏下单核等效 CPU 中位 A/B/C 为 5.434% / 5.282% / 0.240%，B 清屏 122、125、197 次，C 的帧、清屏与定时器回调均 0；C 反向显隐恢复后绘制 178 次。不能据此推断长期功耗或内存收益。
- 【实测】24 轮首卡 P90 依次为 68.5、61.9、55.5 ms；统计按三组轮换，40 项后续切换 B 比 A 差 +5.5、−3.5、−1.7 ms，未复现稳定退化。归一化后仅桌宠脚本较 B 增 196 B。报告含配对复核和全部轮次。
- 【实测】02:34:52 另开菜单测试，旧合成档新增 13 条记录，menu 退出 1。保留 c-menu.json 及 menu.log，停用旧标识，未回滚。三套独立新标识复测均无新增打卡或积木。无输入 PID 45624、同菜单操作 PID 21556，测试档散列未变，无写入或序列化记录；两次菜单分别由关闭按钮和 Escape 收起，桌宠隐藏时绘制数保持 59，显示后为 126。原始异常缺写入栈，未确定来源，未以复测覆盖。
- T-078 【复核】2026-12-14 维护者 LeeCM 在 Orca 任务 6 的 e57 对 e55 原答「保留，按已过整分钟显示」，组长转达后仅登记 D-20261214-001 为 approved。原正文保留，RECORDS.md、index.json 仅该行状态和审核人变化。009 根图标及真人验收未批准。
- 【实测】生产构建、预加载检查、双类型、Lint、格式、设计 160 条、版本 0.2.5、159 文件 1,584 例、覆盖率（语句 77.75%、分支 70.34%、函数 71.06%、行 79.37%）、Rust 格式和 7 例离线锁定测试全部退出 0。审批登记后五项门禁复跑通过。合并 report.html 38 图离线解码、放大及 1100/390 px 检查通过。T-074 原报告和证据包保留。

## 2026-12-14 · T-079 同一字节级种子的菜单与空闲对照

- 【实测】从 T-074 原生产包、模拟数据及当时打卡时间和 ID 重建 8 个习惯、1 条打卡、1 块普通积木。SHA-256 为 bc36178e3c44275f9a184bec0fecd7a02ea0801f3e3f659fa04abecfe89cb670，与旧菜单失败轮开始时及 18 段基线一致。未访问旧标识或真实存档。四轮均用不同的新标识与 WebView2 目录。
- 【实测】主窗可见且可交互时，脚本无菜单输入的对照 PID 42496 出现 6 条新增记录与 5 块积木。主窗 6 次保存对应临时文件替换，窗口一直可见，卡片挂载数发生改变。测试壳正常退出，存档一致性断言失败（control 退出 1）。同菜单复测 PID 3892 散列一致。测试主窗保持可见但禁用交互的另一对 PID 49148、56048 均无写入。四轮均无新增全勤或落成。没有监控或操作全局输入，未据此推断触发源。
- 【复核】旧 13 条和本轮 6 条异常均保留。无法证明菜单导致写入，亦不能排除应用问题。未修改应用或审批状态。保留 T-077 原报告与证据，.tmp-g004-t079/report.html 为新合并报告，evidence.zip 附原始证据。离线 1100/390 宽、38 图解码及放大通过。npx tsc --noEmit、npm test（159 文件 1584 例）、design:check（160 条）、format:check、check:versions（0.2.5）均退出 0。

## 2026-12-14 · G-004 · T-080 至 T-085 本地核查和修复

- T-080 【实测】T-079 的同哈希种子，无头 Chromium 纯浏览器一次、模拟四窗原包与动作探针包各空闲/菜单一次，共五次均观察 22.8 秒，1 条记录、1 块积木不变。正对照首次把水合误算成新增，已单列 1 次水合并确认 11 次同步动作、11 次增量、11 次保存；3 次普通及 8 次计量只增 4 块。见 .tmp-g004-t080/chain.md、trace-positive2.json。未接入原生桌面，不能据此解释此前两次额外 13 条、6 条写入，保留未归因状态。
- T-081 【复核】设计 163 条、另 52 份 Markdown、120 个未勾子项，含历史审计与替代项。见 docs/superpowers/plans/goal-G-004-design-audit.md、inventory.csv 与报告。37 条既有提案原样保留，未把委托决策写成人工批准。
- T-082 【实测】新时间、投影及互斥用例改前 10 败。修复不同 UTC 偏移的事件、全勤和撤销顺序，同刻撤销优先，展台同刻重新摆放保留；旧档与合并后自定义心境优先。T-083 【实测】补齐自定义心境筛选，清除空引号，过滤时不显示无关历史回响。中间发现旧局部设置夹具缺 checkIns 和新测试坐标名错误，修正后两项合计 13 文件 209 例通过。四组同条件前后截图，双语键盘、搜索及模拟剪贴板导出通过。设计 D-20261214-002/003 待审。
- T-084 【实测】图标与原 PNG 解码和 SHA-256 一致，独立组件声明、示例构建及主题、语言、弹窗和 Esc 验证通过。T-070 的 009 侧栏效果仍需人工。T-085 【实测】读砖、档案和拍立得补齐自定义心境。改前 3 败，修后 4 文件 45 例通过，190 块城堡四组里程碑、实际 PNG 和逐层关闭通过。D-20261214-004 待审。
- 【实测】最终 npx tsc --noEmit、Node 类型、npm test -- --maxWorkers=4 --reporter=verbose（160 文件 1598 例）、design:check（163 条）、format:check、check:versions（0.2.5）、Lint、覆盖率（语句 77.84%、分支 70.80%、函数 71.34%、行 79.46%）、生产构建、预加载断言、Rust 格式和 7 例离线锁定测试退出 0。报告离线验证 1100/390 宽度、查询翻页、58 图解码和放大。未动真实配置、发布、版本、快捷方式或暂存区。

## 2026-12-14 · G-004 / T-086 至 088 · 同步、证据与快捷入口

- T-086 【实测，待验收】严格导入可达日期进位、24 时同刻与可选旧更新时间。red.log、red2.log、red3.log、red4.log 留存原始失败。按每个值独立比较，令同刻撤销生效，避免较晚未发块记录借回旧块，统一同刻全勤和同类时间平局。14 例在 UTC、台北、纽约各过一轮，独立 Node 每区 27000 个有序三元组，旧环数 57、57、93，现传递性违反为 0。回环 WebDAV 4 例含条件写入冲突和五轮重拉旧档。保留设置、同刻习惯与笔记的本地语义，不推断所有合并字段都对称。
- T-087 【已完成】原台账 163 条，按设计原文录入 784 行验收及 120 个未勾子项。40 提案逐项注明委托方案，原审批状态不动。详见 docs/superpowers/plans/goal-G-004-acceptance.md、.tmp-g004-t086/acceptance.csv、unchecked.csv、assertions.json。部分证据、历史、外部与人验另列。T-077、079 异常仍未归因。
- T-088 【实测，待验收】串行化快捷键注册及注销，立即使过期监听失效。模拟冲突回滚、延迟关闭、再开启和释放，未注册系统快捷键。拆分合并测试，原 40 例和断言保留。补纪念品、首尾键、挂起恢复、凭据有限重试与 401 错误测试。无头 Chromium 四页 × 六宽度，正背面复制与下载哈希相同且两面互异，CSV 确认后才写入，归档删除回收，首块模态循环保焦。仅合成数据。
- 【门禁】.tmp-g004-t086/exits。npx tsc --noEmit、Node 类型、npm test -- --maxWorkers=4 --reporter=verbose（162 文件 1625 例）、design:check（163）、format:check、check:versions（0.2.5）、Lint、test:coverage（语句 78.75%、分支 71.63%、函数 72.71%、行 80.42%）、build、预加载门禁、cargo fmt/check/test（离线锁定，独立 target，7 例）均退出 0。保留旧失败、模拟桥清理时序与探针校准记录。未操作暂存、提交、发布、安装版、真实存档、密钥或快捷方式。

## 2026-12-14 · G-004 / T-089 至 096 · 剩余证据与交互复验

- T-089 【实测】独立合成档预置 4 条记录与 4 块积木，四主题分别用 Chromium 快速点击三个不同习惯，最终包首尾 83、82、81、81ms。每张卡反馈挂载一次且有实际绘制，无阻塞弹层，记录与积木均增至 7。两组减动各画一帧，撤销中间项并重载后均为 6。组合态回车、补签与 Markdown 导出、计量连胜、持久化 149/150ms 分界和 40×90 索引回收均有单独证据。
- T-090 【实测】六个窗口宽度、四页顶栏与滚动。独立本地 UI 包 24 项键盘及弹层圈闭、时间滚轮拖拽与任意分钟、相纸长名排版和四主题展台取景均复验。内存模拟桌面设置、备份恢复与更新门，未触碰系统或实际凭据。
- T-092 至 095 【待验收】D-20261214-005 至 008 分别限定零块轮廓、取消减动翻转过渡、修正图鉴卡片裁切、统一小按钮减动和统计按压。保留 red、red-motion、fit-red、red-buttons 等失败日志。四种宽度各35张画布，裁切数量由35/35/1/1变为0/0/0/0。已查四主题长名与心境间距、减动、按压与16px提示留白。
- T-096 【待验收】D-20261214-009。快捷新建的回车会误激活还焦控件，旧版出现多打一条和一块，另两路径重开设置或新建。enter-unit-red 失败后先阻止默认激活再走原保存，enter-unit-green 4 文件35例，enter-green 三路径焦点归还且无额外点击。该问题有明确输入前提，T-077、079 两次历史异常未归因。
- T-091 【实测】.tmp-g004-t089/review.csv 覆盖前轮207行，partial47.csv 对应原47条部分证据。25行实测、7行修复复验、8行替代、2行历史、3行局部验证与2行需设备或人工。保留原文，不把批准和实机体验并入通过数。
- 【门禁】应用与Node类型、Lint、npm test -- --maxWorkers=4 --reporter=verbose（162文件1632例）、test:coverage（语句78.95%、分支71.84%、函数72.78%、行80.63%）、design:check 168条、format:check、check:versions 0.2.5、生产构建、四窗预加载检查及Rust格式及离线检查与测试7例均退出0。详细命令与中间失败见 .tmp-g004-t089/exits。无提交、安装、发布、版本或快捷方式操作。

## 2026-12-14 · G-004 / T-097 至 099 · 备份恢复与键盘还焦

- T-097 【实测】D-20261110-022。在 .tmp-g004-t097 的 disk02 与 disk-final 两个专属合成目录内，应用生产构建的设置、备份、严格读档、导入及 Tauri 存储适配器真实执行。平台插件接口由限定路径的 Node 文件桥模拟。两轮分别四个独立浏览器上下文，21 个检查点和 74 次文件调用。手动及自动备份进入列表，预览和取消无写入，恢复前保留被覆盖档，替换后重开和原始 SHA-256 一致。损坏 JSON、类型非法、模拟 EBUSY 读失败及 ENOSPC 手动快照写失败未破坏主档。未验真实插件权限、系统目录和强制断电。
- T-098 【实测】无头 Chromium 的习惯编辑、随笔、心境、取消与确认撤销、档案铭言和奠基铭言共 7 条路径。仅显式撤销减少一条与一块。前轮 Ctrl+N 三入口及首块随笔检查沿用 T-089 原证据。原先两次异常仍未归因，没有复用旧标识。
- T-099 【实测，待验收】D-20261214-010。改前聚焦 BODY，3 个单测和 3 个浏览器路径失败。修正后显式保存归还原按钮，外部点击不抢焦，合成输入法组合确认不提交，随笔回车只保存一次。D-20261214-005 至 009 已按组长委托决定保留，分别追加履历，所有原审批字段不变。
- 【门禁】定向 10 文件 79 例，npx tsc --noEmit、Node 类型、Lint、npm test -- --maxWorkers=4 --reporter=verbose（162 文件 1636 例）、test:coverage（语句 79.13%、分支 72.19%、函数 73.03%、行 80.81%）、design:check（169 条）、format:check、check:versions（0.2.5）、生产构建和四窗预取全部退出 0。日志见 .tmp-g004-t097/exits。保留本地已有成果，未操作安装版、真实档案或凭据。

## 2026-12-14 · G-004 / T-100 · 自动快照失败与救援导入

- 【决策】D-20261214-010 仅追加组长依用户委托保留的决定。按 D-20261110-022、D-20261130-142 和本轮委托，在改代码前登记 D-20261214-011。正常可读档快照失败保留原档与候选，明确重试或取消。挂起、损坏原文另存后的初始空态及无备份接口需先提示风险，保留确认救援。D-010、011 均未代签审核。
- 【红绿】T-097 生产包 JSON 导入、从列表恢复只拒绝自动快照时仍覆盖，重开后 3/3/3 变为 2/1/1。首批 7 条失败回归，连续救援后上次成功提示残留另 1 条失败。修复后定向 5 文件 86 例通过。中间 JSX 错误与原探针对救援替换次数的偏差保留在日志。
- 【实测】无头 Chromium 同源合成档，真实临时磁盘、模拟 Tauri 接口。终版 37 个检查点、79 次调用、7 次单独拒绝快照，取消重开与重试前后 SHA-256 逐项核实。两条正常路径各一次替换。三种救援各两次同摘要替换，逐笔核验内容，重开各为 2/1/1。中文 1100 与英文 390 的浏览器快照配额失败、取消、重试及刷新通过。只缺备份方法的适配器使用组件测试。原两次异常未归因也未复用原测试标识。
- 【门禁】npx tsc --noEmit、Node 类型、npm run lint、format:check、check:versions（0.2.5）、design:check（170 条）、npm test -- --maxWorkers=4 --reporter=verbose、test:coverage（各 163 文件 1647 例，语句 79.42%、分支 72.42%、函数 73.45%、行 81.11%）、生产构建和预加载检查退出 0。见 .tmp-g004-t100/exits.txt、verified.json、report.html 与 evidence.zip。无 Rust 改动。真实平台权限、断电、读屏与人工验收未做，未使用真实数据、外部服务或安装版。


## 2026-12-18 · T-101 Node 26 测试兼容性（Codex）

- 【复核】仅在运行时支持相应参数时，关闭 Vitest worker 内的 Node Web Storage，由 jsdom 提供各窗口存储。未更改应用、依赖或既有断言。
- 【实测】Node 26.15.1 原默认 npm test 124 例失败，加入存储对象身份回归后 125 例失败，修复后默认命令 164 文件 1648 例全过。日志依次为 .tmp-t101-baseline.log、.tmp-t101-red.log、.tmp-reconcile-tests.log。npx tsc --noEmit、npx tsc -p tsconfig.node.json --noEmit、npm run lint、npm run design:check（170 条）、npm run format:check（新文件格式化后复跑）、npm run check:versions（0.2.5）通过。未实跑 Node 22。


## 2026-12-18 · T-102 桌面快捷方式与旧版清点（Codex）

- 【实测】main e6c0fac 加当前工作区。npx tsc --noEmit、npm test（164 文件 1648 例）、npm run design:check（170 条）、format:check、check:versions（0.2.5）通过。npm run tauri -- build --no-bundle 重跑退出 0，窗口预加载通过。桌面 BlockHabit.lnk 启动 PID 38232，响应正常，目标与构建 SHA-256 同为 BC49BB6B7A42EB5FF180BE44A476198E495164C1AB69E9B287B6466690093909。稍后进程已退出，未再次启动。
- 【实测】.tmp-t102/activated.json、old-builds.csv、binaries.txt 记录入口和旧产物。保留 local-builds 下旧 4 份及原有项目构建、备份。清理本次临时 target 被策略阻止，保留约 6.83 GiB。T-103 单独跟进，未替用户验收。

## 2026-12-18 · T-103 打卡保留确认（Codex）

- 维护者确认本人操作并要求保留。【实测】Node 只读比对启动前后备份与主存档，按 ID 找出新增项并逐条深比较，打卡 10/10、积木 10/10 一致。未写入或恢复存档。仅更新台账，沿用同一工作区 T-102 五项门禁通过结果。

## 2026-12-18 · T-104 历史安装包及程序清理（Codex）

- 【实测】按维护者要求删除 15 个历史安装包、19 个旧程序文件（含 local-builds 下 4 份），文件逻辑大小合计 594.6 MiB。逐项复查剩余 0，桌面入口及两处当前构建 SHA-256 均为 BC49BB6B7A42…，11 个存档和备份 JSON 的 SHA-256 均未变化。详见 .tmp-t104/plan.csv 和 data-before.csv。旧快捷方式备份不能直接回退。仅清理未跟踪产物与更新台账，沿用本会话 T-102 五项门禁通过结果。

## 2026-12-18 · G-004 / T-105、T-106 本地验收

- 维护者确认今日页、打卡与专注、落块与动效、建造与图鉴、统计与手账、弹窗与设置、桌面体验、视觉一致性八组体验通过。T-051 至 068、070、073、076、082、083、085、086、088、092 至 096、099、100 共 33 项关闭。本次批准 D-20261124-086、D-20261213-009、D-20261214-002 至 011 共 12 项，未扩展至其他提案。
- 【实测】8 个预设已按语言显示。新增 MoodPickerDialog.test.tsx 用例验证中英往返切换和自定义原文。生产包 Chromium 148 下四主题 × 中英 × 390/1100 共 16 组弹窗标签、选中态及裁切检查通过。手账 4 组预设与自定义筛选通过，首次探针漏计随笔的展示引号，核对截图后按正文匹配。见 .tmp-t106/labels 与 chronicle2。
- 【实测】npx tsc --noEmit、Node 类型检查、npm run lint、format:check、check:versions（0.2.5）、design:check（170 条）、build、窗口预加载均通过。npm test 与 test:coverage 各 164 文件 1649 例，语句 79.47%、分支 72.37%、函数 73.52%、行 81.16%。cargo fmt、离线 locked check/test 通过，Rust 7 例。见 .tmp-106gate*、.tmp-106extra*、.tmp-106end*。
- 【实测】本机 WebDAV 服务双客户端 4 例通过。合成存档经模拟 Tauri 桥与真实临时磁盘验证 JSON 导入、列表恢复、不可读、未来版和损坏档共 37 个检查点、79 次调用。浏览器配额失败、取消、重试和重开中英两组通过。见 .tmp-t106/disk、web。
- 【实测】浏览器首次采样页面提前关闭，独立重跑完整通过。五次冷启动首卡中位 55.9 ms，FCP 96 ms。40 习惯 × 90 天统计首切 24.3 ms、后五次中位 11.6 ms。四页各空闲 10 秒主线程任务 1.0 至 1.3 ms，无动画帧与写入。一笔打卡触发一次存档写入。逻辑基准 30 习惯 5 万记录热图冷/热 9.05/2.31 ms。见 .tmp-t106/retry.json、logic.log。
- 验收范围为维护者体验确认与本地技术验证。本轮未连接外部 WebDAV 或两台实体设备，未在真实数据上做破坏性测试，未重测原生长期资源、系统权限、断电及辅助设备。保留旧实测边界和历史异常记录。未提交或发布。

## 2026-12-18 · T-107 版本 0.2.6

- 【实测】功能提交 cdfcc11。同步 npm、Cargo、Tauri 版本和锁文件，补充中英发布说明。0.2.6 下 npx tsc --noEmit、Node 类型、npm test（164 文件 1649 例）、design:check（170 条）、format:check、check:versions、lint、Rust 格式与离线 locked 测试 7 例通过。见 .tmp-107gate0.log 至 .tmp-107gate8.log。

## 2026-12-19 · G-005 / T-108、109 桌面更新、发布与清理

- 【实测】8ddc4ea 已推送。Tauri release 与窗口预加载通过，快捷方式启动 0.2.6，进程与产物 SHA-256 一致，主存档未变。删除旧版 0.2.5 exe，复核 local-builds 仅一份应用程序。
- 【实测】版本提交 CI、CodeQL、Windows 和 macOS 发布成功。npm run release:check -- --version 0.2.6 --download 14 项通过，包含公开下载、SHA-256 及 minisign。已下载并核验 8 个资产，MSI ProductVersion 0.2.6、DMG 尾标正确。删除 4 个旧发布后仅剩 2 个 0.2.6 发布，旧标签 4 个均未改变。见 docs/superpowers/plans/goal-G-005.md、.tmp-t107/activated.json、verify1.log、deleted.log。

## 2026-12-19 · G-006 / T-110、111 本机清理与测试整理（Codex）

- T-110【实测】按授权删除 4 个临时编译目录，共 20885 文件、20415807498 字节，复查剩余 0。F 盘可用空间净增约 17.12 GiB。桌面 0.2.6、存档与备份等 93 个文件的 SHA-256 全部一致。保留 0.2.6 临时构建和主项目 target。详见[清理清单与保留项](docs/superpowers/plans/goal-G-006.md)。
- T-110【复核】分开现行文档和历史评估，更新发布与真机测试步骤。去除重复断言，区分目录扩充与全部落成，保留旧档迁移与未来版本保护。【实测】9 文件 174 例通过，v3 合成存档导入后保留全部 2485 块积木、23 座落成建筑和 15 个陈列位置。
- T-111【实测】新增共享渲染用例先复现 3 次 React 环境错误。统一 jsdom 设置后 26 文件 191 例通过，再修正专注卡点击的 act 边界。最终详细报告中环境提示 565 → 0，未包裹的更新警告 14 → 0。
- 【门禁】`npx tsc --noEmit`、`npm test`（default 与 JSON 报告，165 文件 1650 例，失败、跳过、待办及临时目录测试均为 0）、`npm run design:check`（170 条）、`npm run format:check`、`npm run check:versions`（0.2.6）、`npx tsc -p tsconfig.node.json --noEmit`、`npm run lint` 和 `git diff --check` 均退出 0。沙箱内子进程与临时目录受限，测试与设计校验在沙箱外复核。未执行系统安装、真机验收或远端操作。

## 2026-12-19 · G-007 / T-112 本机旧工作树与历史测试清理（Codex）

- 【实测】按授权清理两处临时目录、474 份测试、49 份旧日志和 7 个失效快捷方式，共 45353 个文件、19297533464 字节。F 盘可用空间净增 15936958464 字节。清单复查剩余 0。详见[清单与保留项](docs/superpowers/plans/goal-G-007.md)。
- 【实测】桌面入口及程序、12 份存档与备份 JSON、8 个下载文件、193 个设计文件、8 份验收压缩包及保留的升级测试材料哈希一致。主项目 target 的 37459 个文件路径、大小和修改时间未变。旧源码目录的 909 份剩余文件与 tar 一致。未启动桌面应用或操作远端。
- 【门禁】清理前后 `npx tsc --noEmit`、`npm test`（165 文件 1650 例，失败、跳过、待办均为 0）、`npm run design:check`（170 条）、`npm run format:check`、`npm run check:versions`（0.2.6）均退出 0。移除测试副本后，另以 `.tmp-v025-compat/vitest.config.mts` 复测跨版本存档和模拟 WebDAV，7 例通过。

## 2026-12-21 · G-008 / T-113、T-114 交互动效与折叠首帧（Codex，待验收）

- T-113【实测】Playwright 在隔离 Chromium 中加载 dist 生产构建。连续 12 次数字键切页、统计分段、展台开合、英文深色与缩窗后选中标记对齐。Esc 还焦到设置按钮。按压 0.97、松手 1，减动和禁用均为 1。移动触控模拟 390 × 844，底栏短线与按钮中心相差 0.75px。演示模式录屏存于本机 `.tmp-motion-20261221/BlockHabit-motion.mp4`。
- T-114【实测】逐帧检查指定星期与实验室展开高度分别从 0 过渡至 84px 和 533px（含间距），收起后父容器回到 69px 和 49px。快速反转时收起内容 inert，减动下即时卸载。新增 4 例覆盖滑块对齐、焦点、失效清理及两个折叠实现的挂载顺序。
- 【门禁】`npx tsc --noEmit`、`npm test`（167 文件 1654 例）、`npm run design:check`（172 条）、`npm run format:check`（两处格式修正后复跑）、`npm run check:versions`（0.2.6）、`npm run build`、`npm run lint`、`npx tsc -p tsconfig.node.json --noEmit`、`npm run test:coverage` 均退出 0。语句 79.59%、分支 72.47%、函数 73.72%、行 81.27%。D-20261221-001、002 为 proposed，未做原生桌面与移动真机验收。

## 2026-12-21 · G-008 / T-115 Windows 动效体验包与桌面入口（Codex）

- 【实测】main / e2a7aaa 加未提交动效改动。构建前后源码指纹一致。独立 Cargo 目录执行 `npm run tauri -- build --ci --bundles nsis -- --locked` 退出 0，生成 x64 程序及 NSIS 安装包，复制后哈希一致。版本仍为 0.2.6。本机路径、SHA-256 与旧版入口见 `%LOCALAPPDATA%\BlockHabit\local-builds\0.2.6-motion-D9C59E044825\build.json`。
- 【实测】通过桌面 BlockHabit.lnk 启动，PID 25460，进程路径、文件版本与哈希匹配。Windows UI 自动化检测到可见主窗及 32 个按钮，含今日、建造、展台、统计。启动前后主存档哈希一致。原快捷方式和主存档副本位于 `%LOCALAPPDATA%\BlockHabit\rollback\before-0.2.6-motion-D9C59E044825`。旧程序保留，未运行安装器、提交或发布。
- 【门禁】类型检查、全量测试（4 workers，167 文件 1654 例）、设计检查（172 条）、格式检查、版本检查及窗口预加载检查均退出 0。实际动效体验与两项设计审批仍待维护者确认。

## 2026-12-21 · G-008 / T-116 主页面内容过渡（Codex，待验收）

- 【实测】Chromium 加载 dist 正式构建，940×740 桌面与 390×844 触控模拟各测 6 次正反向切页，分别采到 10–13 帧和 13 帧中间态。两层透明度之和在 1±0.01 内，底栏纵坐标稳定。12 次快速切页后显示最后选择。重复点击、系统减动、无视图过渡接口的降级及弹窗定位通过。录屏位于本机 `.tmp-motion-20261221/BlockHabit-pages.mp4`。
- 【实测】Windows x64 NSIS 构建退出 0。源码指纹一致，程序与安装包校验见本机 `%LOCALAPPDATA%\BlockHabit\local-builds\0.2.6-pages-B46408EF9433\build.json`。通过托盘退出上个体验版，从桌面入口启动 PID 26620。进程哈希匹配，主窗及四个导航按钮可见。启动首次检查存档哈希相同，后续新增打卡，复核原 162 条打卡及 134 条积木记录均原样保留，未覆盖。旧版、快捷方式和启动前存档备份保留。
- 【门禁】`npx tsc --noEmit`、`npm test -- --maxWorkers=6`（168 文件 1656 例）、设计检查（173 条）、格式检查、版本检查（0.2.6）、lint、Node 类型检查、生产构建及窗口预加载检查均退出 0。D-20261221-003 待人工确认。

## 2026-12-21 · G-008 / T-117 调慢切页并更新桌面入口（Codex，待验收）

- 【实测】Chromium 生产构建桌面及移动触控模拟各测 6 次正反向切换，内容新旧两层、底栏与降级入场均为 300ms，统计分段仍为 220ms。12 次连切、同页、减动及弹窗定位复验通过。录屏位于本机 `.tmp-motion-20261221/BlockHabit-tempo.mp4`。
- 【实测】Windows x64 NSIS 打包成功，构建前后源码指纹一致。桌面快捷方式启动 PID 9492，程序哈希与构建匹配，主窗及四个导航入口可见，启动前后主存档哈希不变。构建信息见 `%LOCALAPPDATA%\BlockHabit\local-builds\0.2.6-tempo-A843004B4404\build.json`。保留旧程序、快捷方式副本和存档备份。
- 【门禁】类型检查、全量测试（6 workers，168 文件 1656 例）、设计检查（174 条）、格式检查、版本检查（0.2.6）、lint、Node 类型检查、生产构建和窗口预加载检查均退出 0。D-20261221-004 待人工确认。

## 2026-12-21 · G-008 / T-118 本地提交动效改动（Codex）

- 维护者确认 300ms 切页速度。保留四条设计记录的正式审核状态。
- 【实测】main 基点 e2a7aaa，源码指纹与体验包 A843004B4404 一致，桌面入口及程序哈希匹配。提交范围共 33 个文件，未纳入本机构建、录屏与存档。
- 【门禁】`npx tsc --noEmit`、`npm test -- --maxWorkers=6`（168 文件 1656 例）、`npm run design:check`（174 条）、`npm run format:check`、`npm run check:versions`（0.2.6）均退出 0。

## 2026-12-21 · G-009 / T-119 补签确认与结果反馈（Codex，待验收）

- 【实测】新增 4 个回归用例，修改前 3 例复现确认后对话框未关闭。修复后桌面中文、移动英文、创建日前补签失败及取消全部通过。确认后按实际结果提示，失败及取消不扣修复积木。
- 【实测】Chromium 正式构建使用独立测试存档，940×740 中文及 390×844 触控英文均从热图确认补签，弹窗关闭，焦点回到原日期，热图更新，修复积木从 2 变为 1，存档新增 1 条打卡。可见提示含习惯名并自动消失。未操作本机真实打卡记录。
- 【门禁】`npx tsc --noEmit`、`npm test -- --maxWorkers=6`（169 文件 1660 例）、设计检查（175 条）、格式检查、版本检查（0.2.6）、lint、Node 类型检查及生产构建均退出 0。D-20261221-005 待人工审核。

## 2026-12-21 · G-010 / T-120 桌宠上方点击范围（Codex，待验收）

- 【实测】Windows 100% 缩放，旧版中号桌宠中心线第 0–127 行均命中。独立应用标识的测试构建使用合成存档，WindowFromPoint 复测小、中、大号静止时分别命中第 61、55、46 行至底部第 127 行。气泡出现时从第 0 行开始命中，大号起跳时从第 16 行开始，落地后收回。三个测试实例均通过托盘正常退出，主存档哈希不变。
- 【实测】Chromium 对三档角色静止、伸展和双向跳跃采样。100% 画布的可见上沿分别为第 71、65、56 行，静止时头顶留 10px。125%、150%、200% 画布模拟未裁切，未实测不同缩放显示器间拖动。
- 【门禁】两套 TypeScript 检查、lint、全量前端测试（170 文件 1664 例）、设计检查（176 条）、格式检查、版本检查（0.2.6）、窗口预加载检查、cargo fmt 和 Rust release 库测试 8 例均通过。Windows x64 NSIS 构建退出 0，源码指纹、程序和安装包校验见本机 `%LOCALAPPDATA%\BlockHabit\local-builds\0.2.6-pet-C71541090CE0\build.json`。未替换桌面快捷方式，未提交。D-20261221-006 待审核。

## 2026-12-21 · G-010 / T-121 启用桌宠体验版（Codex）

- 【实测】复核源码指纹与 T-120 五项门禁通过的版本一致。通过托盘退出旧版，从桌面 BlockHabit.lnk 启动 0.2.6-pet-C71541090CE0，PID 31880 路径与程序哈希匹配，主窗可见且响应正常，四个导航按钮可见。Windows 中号桌宠中心线命中第 55–127 行，启动前后主存档哈希一致。
- 原快捷方式与存档副本位于 `%LOCALAPPDATA%\BlockHabit\rollback\before-0.2.6-pet-C71541090CE0`，旧程序保留。未提交或推送。

## 2026-12-21 · G-010、G-011 / T-122 至 T-125 贴顶、卡片及提醒（Codex，待验收）

- T-122【实测】独立标识的 Windows 构建中模拟拖动，工作区 y=31，原生窗 y=39，中号静止顶部像素 y=49。重新加载后仍距工作区上缘 18px。大号重启后同为 18px。三档位置、走动、气泡上下换位通过单测。气泡测试一轮出现 66/65 次绘制差异，单测复跑和最终全量均通过，保留首次记录于本机 bh-edge-tests.log。
- T-123【实测】Chromium 940×740 和 390×844 触控模拟，中英文瞬时、计数、专注四组状态（未打卡、部分、全部、撤销）卡片宽高一致。普通卡桌面高 155.78px、移动高 156.78px。计数卡单独预留进度行，移动专注卡保留 44px 触控目标。长分类不再撑宽，编辑随笔允许展开。
- T-124【实测】延迟加载主模块时显示品牌标记，加载后隐藏并呈现主窗；提醒弹窗、条目、横幅、回执入场和减动模式经生产构建复验。演示录屏 .tmp-motion-20261221/BlockHabit-reminders.mp4 使用模拟数据并延迟主模块以展示启动状态。原路由用例报告主窗口属性不符，修正实现后原断言通过。
- T-125【实测】触控布局撤销按钮曾被底栏挡住。分离卡片和确认组件后，真实点击取消、再确认撤销通过，普通卡高度保持 156.78px。新增移动布局回归用例。
- 【门禁】npx tsc --noEmit、npm test -- --maxWorkers=6（171 文件 1668 例）、设计检查（180 条）、格式检查、版本检查（0.2.6）、lint、Node 类型、窗口预加载、cargo fmt、Rust release 库测试 8 例、Windows x64 NSIS 构建通过。首个包在移动撤销修复前构建，未启用；最终源码指纹 CE0DCFE3AC68 与体验包匹配。原快捷方式与存档备份在 %LOCALAPPDATA%\BlockHabit\rollback\before-0.2.6-edge-CE0DCFE3AC68。桌面入口启动 PID 27192，主窗可见且四项导航齐全，存档哈希一致。未提交或推送。D-20261221-007 至 010 待人工审核。

## 2026-12-21 · G-012 / T-126 至 T-128 桌宠陪伴（Codex）

- T-126【复核】四阶段路线记录在 docs/superpowers/plans/goal-G-012.md。T-129 至 T-131 仍待开发，本批未改跨应用通信。
- T-127【实测，待验收】三种陪伴方式，八个原地动作。Chromium 生产构建从设置切换三档，重载保留活泼。桌面交互演示使用真实 PetWindow 及模拟事件，三档并排走查 6 个场景与单击，390px 宽无横向溢出。原进度气泡偶发 66/65 次重绘复现，气泡期间推迟眨眼后原断言通过，新增用例覆盖眨眼和重开提醒。
- T-128【实测，待验收】使用真实提醒和专注监听组件搭配模拟时钟验证到点、延长、取消、免打扰和限频。系统时间回拨的失败用例已先复现再修正。Windows 独立应用标识模拟配置测试 8 项，覆盖点按、安静、定时、专注、剩余时间、到点、庆祝与英文提示。第二轮测试存档中的即时习惯出现完成记录，来源未确认，改为独立计数夹具并明确初始事件后复测通过。屏幕上缘中号气泡收起后原生命中区由 0–127 恢复为 0–72，正式存档前后哈希相同。未进行全天候人工观察。
- 【实测】npx tsc --noEmit、npm test -- --maxWorkers=6（173 文件 1688 例）、设计检查（181 条）、格式、版本（0.2.6）、lint、Node 类型、Rust release 库测试 8 例、Tauri x64 NSIS 构建、git diff --check 通过。源码指纹和拷贝哈希复核通过。程序、安装包、离线演示和 build.json 位于 %LOCALAPPDATA%\BlockHabit\local-builds\0.2.6-companion-AC14CC5F4F8D。未切换桌面快捷方式，未提交或推送。D-20261221-011 待人工审核。

## 2026-12-21 · G-012 / T-129 至 T-132（Codex）

- T-129【实测】Chromium 生产构建，独立模拟存档，调整开始时间模拟到点。940×740 桌面与 390×844 触控分别完成两轮 25 分钟，跳过轮间休息，最终仅有 1 条 50 分钟记录。到点、休息和完成时专注卡 clientHeight 分别固定 154px 与 170px。测试覆盖延长至 35 分钟、恢复、撤销、跨年和多会话。复现收尾后旧提示未收回，修复后原场景和新增单测通过。
- T-130【实测】中英文周月复盘按日期查看随笔，六个月趋势可切换，确认保存提醒后读取模拟存档新时间 20:30。20 个日频习惯、1 万条打卡、当月 420/420，Node 纯计算首次 11.87ms，后续十次 0.69–2.23ms，不含渲染。历史按当前规则估算。周频单列，跨月配额归周日所在月。
- T-131【实测】模拟存档 24 块、12 个月，从头播放、暂停、跳至最终、查看来源和下载 Markdown。导出末月 24 块，12 月 2 日落成，退出后打卡数、积木数及摆放数据保持一致。英文触控减动下无自动播放，手动切月与关闭通过。
- T-132【实测】npx tsc --noEmit、npm test -- --maxWorkers=6（177 文件 1700 例）、设计检查（184 条）、格式、版本 0.2.6、lint、Node 类型、cargo fmt、Rust release 库测试（8 例）、Windows x64 NSIS 构建和 git diff --check 通过。在全部检查完成后切换桌面 BlockHabit.lnk 至 %LOCALAPPDATA%\BlockHabit\local-builds\0.2.6-growth-2EBA5F9768A6\blockhabit.exe。启动 PID 27080，运行哈希与 build.json 一致，主窗口 1116×769、四个导航和 96×128 桌宠可见。原快捷方式与存档位于 %LOCALAPPDATA%\BlockHabit\rollback\before-0.2.6-growth-2EBA5F9768A6，启动前后存档哈希相同。构建沿用既有 STATIC_VCRUNTIME 弃用警告。未提交、未推送。T-127 至 T-131 可见改动保留待验收，D-20261221-011 至 014 均待人工审核。

## 2026-12-21 · G-013 / T-133、T-134（Codex，待验收）

- 【实测】统计页「习惯复盘」与指标热图、自律手账复用同一分段和 14px 图标。940×740 下三个按钮均 104×32，390×844 下均 81×32。
- 【实测】新增及编辑按间隔执行的跑步习惯。按每 2 天一次，起始日为 12 月 22 日时预览 22、24、26 日。保存、重载、修改为 21 日，今日和复盘同步显示。英文触控下每 3 天从 12 月 31 日跨年到 1 月 3、6 日。首次按最后一个可见热图定位到第三张卡，改为滚动加载并按习惯名定位第四张卡，核对起始日前不可补签。单测覆盖量化、连胜、闰日、全勤、到点、旧档与合并。旧版按每天执行，建议同步设备一并更新。
- 【实测】npx tsc --noEmit、npm test -- --maxWorkers=6（178 文件 1706 例）、设计检查（185 条）、格式、版本 0.2.6、lint、Node 类型、git diff --check 和 Windows x64 NSIS 构建通过。沿用同一 Rust 源码，前批 Rust 8 例已通过。通过托盘正常退出前版，桌面入口切到 %LOCALAPPDATA%\BlockHabit\local-builds\0.2.6-interval-8DE8BA6FF55C。PID 36916、程序哈希、1116×769 主窗、四项导航、96×128 桌宠核对通过，存档退出前后及启动后哈希一致。备份在 %LOCALAPPDATA%\BlockHabit\rollback\before-0.2.6-interval-8DE8BA6FF55C。尚未提交、推送或人工审核。

## 2026-12-21 · G-014 / T-135 复盘时间滚轮（Codex，待验收）

- 【实测】周报、月报共用设置页 TimeWheelPicker，保留确认和截止时间规则。新增 2 个用例先失败后通过。Chromium 中英文 940×740、390×844 下滚轮从 20:00 调至 19:01，展开前后保存按钮坐标不变，滚动不带动页面。修复初版与标题和跳过按钮重叠。触控模拟将 18:59 拖至 19:59，超过截止时间 19:00 时不能保存，跳过后原时间与收尾设置均未改。键盘焦点在时间列时 Esc 收起，点击外部也可收起。
- 【实测】npx tsc --noEmit、npm test -- --maxWorkers=6（179 文件 1708 例）、设计检查（186 条）、版本 0.2.6、lint、Node 类型、Windows NSIS 构建和 git diff --check 通过。首次格式检查失败，修正两个文件，末次 CSS 修改后仅 CRLF 转 LF，npm run format:check 复跑通过。重新构建后 214 个前端文件逐个哈希一致，构建与格式化后源码指纹均记入 build.json。
- 【实测】桌面 BlockHabit.lnk 启动 0.2.6-reviewwheel-30E63F930707，PID 9220，进程哈希、1116×769 主窗四项导航、96×128 桌宠和存档哈希核对通过。旧快捷方式与存档备份在 %LOCALAPPDATA%\BlockHabit\rollback\before-0.2.6-reviewwheel-30E63F930707。未提交或推送，D-20261221-016 待人工审核。

## 2026-12-21 · G-015 / T-136 本地 main 归档（Codex）

- 维护者确认当前版本可以，要求提交本轮全部改动。按版本体验认可记录，保留 D-20261221-006 至 016 的独立审核状态。
- 【实测】核对桌面入口、PID 9220、程序哈希和格式化后源码指纹，均与 0.2.6-reviewwheel-30E63F930707 构建记录一致。相对 f7a52dd 共 84 个项目文件，未包含体验包、存档及临时目录。
- 【实测】npx tsc --noEmit、npm test -- --maxWorkers=6（179 文件 1708 例）、npm run design:check（186 条）、npm run format:check、npm run check:versions（0.2.6）、npm run lint、Node 类型检查、cargo fmt、Rust release 库测试（8 例）及暂存区差异检查通过。仅本地提交，无推送。

## 2026-12-21 · G-016 / T-137 更新至 0.2.7（Codex）

- 【复核】维护者要求升级版本并推送到 GitHub。以 6878aa1 为基线，更新 package.json、Tauri、Cargo 与两份锁文件中的应用版本，保留依赖版本。CHANGELOG 与 docs/release/notes-v0.2.7.md 说明本次功能及间隔习惯在旧版上的行为。
- 【实测】npm run check:versions 返回 0.2.7。npx tsc --noEmit、npm test -- --maxWorkers=6（179 文件 1708 例）、设计台账（186 条）、格式、lint、Node 类型、npm run build、npm run ui:build、UI 库和示例类型、cargo fmt 与 Rust release 库测试（8 例）均通过。推送前远端 main 为 e2a7aaa，版本提交连同已有三个本地提交一起推送。GitHub Release 与分支推送分开管理。

## 2026-12-21 · G-016 / T-138 双平台发布验证（Codex）

- 【实测】源提交 66ecdfb95bf755646b52b95438aa56ef7875e5ee。GitHub [CI](https://github.com/LeeeeCm/BlockHabit/actions/runs/50783163311) 与 [CodeQL](https://github.com/LeeeeCm/BlockHabit/actions/runs/50783163289) 成功。Windows [运行 50784240010](https://github.com/LeeeeCm/BlockHabit/actions/runs/50784240010) 发布 [v0.2.7](https://github.com/LeeeeCm/BlockHabit/releases/tag/v0.2.7)，6 个资产公开。首次本机访问网络失败，重试 npm run release:check -- --version 0.2.7 --download 全部 14 项通过。独立下载后核对 GitHub digest、校验文件、更新公钥签名及公开 latest.json。MSI ProductVersion 为 0.2.7。
- 【实测】macOS 标准运行 50784251653 因 ARM 容量不足未获分配，第二轮仍排队，经授权改用临时分支并取消等待。Intel 运行 50787671877 的时区用例超时，改为双进程全量测试。50788811793 通过全部用例，挂载验证时附加 lipo 参数顺序错误，未上传。[运行 50791539713](https://github.com/LeeeeCm/BlockHabit/actions/runs/50791539713) 修正参数后通过 1708 例及挂载核验，检出与发布目标保持原提交。 [v0.2.7-macos](https://github.com/LeeeeCm/BlockHabit/releases/tag/v0.2.7-macos) 为未签名通用 DMG 预发布。验证版本、x86_64 与 arm64、下载哈希及 koly 标记。未在 Mac 真机运行，也未在用户设备执行覆盖安装。
- 【实测】双平台标签均指向 66ecdfb，双语说明一致。Windows 保持 Latest，保留旧发布。已核对并移除授权的临时分支 codex/macos-027-intel-66ecdfb 及其工作树。main 上发布工作流不变。

## 2026-12-21 · G-017 / T-139 项目首页（Codex，待验收）

- 【实测】在 Chromium 中运行 0.2.7 生产前端，用隔离的演示数据截取中英文今日、建造、展台、复盘各 4 张。原 9 座布局占地有效，但树屋、钟楼在等距视角重合。新布局采用 6 座，逐对核查 15 组等距投影，轮廓分离。未改应用的沙盘布局算法。
- 【实测】Markdown 渲染检查覆盖中英文首页、指南、索引与 3 个原有文档链接入口。950px、390px 两种宽度图标和截图均可读，无横向溢出。npx tsc --noEmit、npm test -- --maxWorkers=6（179 文件 1708 例）、格式、版本 0.2.7、设计检查（187 条）、lint 和 Node 类型检查通过。

## 2026-12-26 · G-018 / T-140、T-141 历史审批收口与设计规范技术债清理（Antigravity）

- T-140【复核】按维护者 LeeCM 明确确认，批量完成全部 52 条历史 `proposed` 设计记录审批与取代状态登记（51 条置为 `approved`、`reviewer: LeeCM`；`D-20261124-097` 与既有被取代记录 `D-20261124-096`、`D-20261124-098`、`D-20261124-107` 置为 `superseded`；`D-20261111-069` 履历补注 0.2.1+ 发布链路现状），正文一字未改；同步 `design/RECORDS.md` 并执行 `npm run design:fix` 重建 `design/index.json`，三方零差异。将 G-008 至 G-014、G-017 共 19 项已实现待验收任务全部结项并归入 `GOAL.md` 已完成摘要。
- T-141【实测，待验收】新增设计记录 `D-20261226-001`（`proposed`，待维护者审核）。先在 `src/theme.test.ts` 新增源码扫描守卫用例并复现 11 条声明（12 处 `rgba(0, 0, 0, ...)` 硬编码阴影）失败，随后将 4 个 `ui-*.css`、3 个应用组件及 `packages/ui/src/GuideTip.tsx` 的全部 12 处阴影统一替换为 `color-mix(in srgb, var(--overlay) 55%|45%|35%|18%, transparent)`（复用既有 `--overlay` 与 `TOKENS.md` §6 透明度档位），同步 `src/components/GuideTip.test.tsx` 阴影契约断言并修正 `src/theme.css` 末行陈旧注释。校准 `design/TOKENS.md`、`design/SURFACES.md`、`design/VOICE.md` 与 `docs/release/updater-and-keyring-assessment.md` 漂移，保留所有历史章节与未勾选的 Windows 代码签名及空白真机表。
- 【门禁】`npx tsc --noEmit`、`npx tsc -p tsconfig.node.json --noEmit`、`npm run lint`、`npm run design:check`（188 条记录：171 `approved` / 16 `superseded` / 1 `proposed`）、`npm run format:check`、`npm run check:versions`（0.2.7）、`npm run build`（295 模块）、`npm run ui:build`（17 模块，styles.css 13.18 kB）与 `npm test -- --maxWorkers=6`（179 文件 / 1,709 例，32.29 s）全部退出 0。未做桌面原生截图或真机验收，改动留在工作区未提交。

## 2026-12-29 · G-019 / T-142 基线交付与阶段验证（Droid）

- 【实测】T-142 完成采样脚本与原始记录，见 `scripts/measure-desktop.mjs`、`docs/superpowers/plans/G-019-baseline.md`。同视口 1920×937 DPR1，最慢 200.2 → 200.1ms，不能证明响应目标达成。
- 【实测】`npx tsc --noEmit`、`npx tsc -p tsconfig.node.json --noEmit`、`npm test`（184 文件 1736 例，44.44s）、`npm run design:check`（189 条）、`npm run format:check`、`npm run check:versions`（0.2.7）、`npm run lint`、`cargo fmt -- --check`、Rust release 库测试（9 例）通过。独立标识无安装包构建产出可执行文件并启动。未运行覆盖率、NSIS、长稳或完整硬件矩阵。
- 【实测】桌宠搜索、计数、专注操作复验两次仅新增预期 1 条。首次隔离录像多出两条意外记录，未定位，保留在 T-149/152。仅结项基线采集，不结项产品或代签 D-20261228-001。

## 2026-12-29 · T-156 等高签到卡待验收及 G-019 复测（Droid）

- 【实测】单页共用等高行，保留时段标题。七张卡片跨三组由三档高度变为相同 199.390625px，模拟触控 375/640 宽均为 200.390625px。单组打卡前后和撤销均等高。专用 WebView2 四卡截图核对。D-20261229-001 仍待人审。
- 【实测】旧命令重放不再作废最新令牌；Windows 不等待快照，直接使用原内容入场。16 文件 76 项定向通过。额外计数跟踪和导航结果见 `docs/superpowers/plans/G-019-baseline.md`。未将最初异常判定为已解决。
- 【实测】`npm test -- --maxWorkers=6` 184 文件 1740 例通过，`npx tsc --noEmit`、`npx tsc -p tsconfig.node.json --noEmit`、`npm run lint`、`npm run format:check`、`npm run design:check`（190 条）、`npm run check:versions`（0.2.7）通过。隔离诊断版 release 编译、启动通过。未改 Rust，未重跑原生库单测，未发布、未替换用户快捷方式。

## 2026-12-30 · T-157 紧凑签到卡待验收（Droid）

- 【实测】达标计数与随笔叠加用例先红后绿。真实浏览器演示档六张混合卡，1024px 宽时高度由 199.39px 降至 111.78px。计数达标后原位换随笔，编辑时等高展开至 144.78px，回车保存后恢复，撤销后步进恢复；专注计划可打开。375px 触控模拟含长标题、跨组三时段七卡均为 124.19px，无卡内溢出。
- 【实测】14 文件 68 例定向通过；`npm test -- --maxWorkers=6` 184 文件 1741 例全部通过（64.14s）；`npx tsc --noEmit`、`npx tsc -p tsconfig.node.json --noEmit`、`npm run lint`、`npm run format:check`、`npm run design:check`（191 条）、`npm run check:versions`（0.2.7）通过。D-20261229-002 待人工审核。紧凑卡片未重新打包或替换本机快捷方式。

## 2026-12-30 · T-158 / 0.2.8 Windows 发布准备（Droid）

维护者明确授权 G-018 与本轮变更一起提交、推送 main 并发布 Windows 0.2.8。公开发布不改变待审设计的审核结论。

- 【实测】`npm test -- --maxWorkers=6` 与 `npm run test:coverage` 均 184 文件 1741 例通过；行覆盖率 81.74%。两套 TypeScript、lint、format:check、design:check（191 条）、check:versions、ui:build、cargo fmt 全绿。Rust 完整测试调用因工具超时未取到结论，单独 `cargo test --release --lib --offline --locked` 9 例通过。
- 【实测】正式配置构建生成 x64 NSIS 和 MSI，应用与 MSI 版本均为 0.2.8，复制后文件哈希一致。原桌面入口已备份并更新，未执行覆盖安装；GitHub 独立构建的签名与下载验收以发布流水线结果为准。
