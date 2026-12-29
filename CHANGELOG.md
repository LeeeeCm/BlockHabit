# CHANGELOG

本项目遵循「每次改动都能追到一条设计记录」的约定：每条变更下方的 `D-YYYYMMDD-NNN` 指向
`design/records/` 里对应的记录（含背景、方案、取舍与验收证据）。

## [未发布]

## [0.2.8] — 2026-12-30

- 今日签到卡更紧凑，跨时段保持等高。计数、专注与随笔共用操作区，打卡后原位写随笔，撤销后恢复操作。
- 从 Windows 托盘或桌宠菜单搜索今日习惯，直接打卡、增加一次计数或启停专注。桌宠支持临时隐藏和静默。
- 同时到期的提醒合并发送，可选系统、智能、卡片、桌宠或仅应用内。提醒卡片默认隐藏习惯名；Windows 无法确认可以打扰时，自定义提醒保持安静。
- Windows 切页不再等待画面快照。跳过落块动画后，不再补播落地音效。

相关设计见 D-20261228-001、D-20261229-001、D-20261229-002。

## [0.2.7] — 2026-12-21

- 习惯支持按间隔执行。选好起始日，就能预览接下来三次日期。漏打不会改变下一次计划。
- 专注计划可设置 1 至 4 轮，轮间休息可以跳过。确认打卡时只累计专注分钟。
- 统计页新增「习惯复盘」，可以查看周报、月报和近六个月趋势，按日期核对记录，用滚轮调整提醒时间。
- 在展台按月回放建筑成长，查看积木对应的打卡和随笔，并导出年度 Markdown 摘要。
- 桌宠可切换安静、陪伴和活泼模式，单击查看进度或剩余时间。改善 Windows 屏幕上缘的停靠与点击范围。
- 启动、页面切换和提醒过渡更平滑。打卡前后卡片高度保持稳定，补签确认后自动关闭弹窗并反馈结果。

多设备同步提示：旧版会把间隔习惯视为每天执行。建议先将各设备更新到 0.2.7 或更高版本，再启用间隔习惯。

相关设计见 D-20261221-001 至 016。

## [0.2.6] — 2026-12-18

- 今日页按当天应做的习惯统计。专注习惯从计时开始，计数习惯达标后才提示打卡成功。
- 日常打卡在卡片内落块，首块与建筑落成保留完整庆祝。优化图鉴取景、键盘操作和减少动态效果。
- 手账支持按自定义心境筛选，建筑档案与拍立得保留自写心境。
- 导入或恢复前若自动备份失败，可以重试或取消，保留原有可读存档。
- WebDAV 按实际时刻处理跨时区记录，改进同刻变更与撤销的合并。

相关设计见 D-20261213-001 至 008、D-20261214-001 至 011。

## [0.2.5] — 2026-12-12

### 正式发布

- 存档读取失败时暂停覆盖保存和同步，保护原有数据。归档取消、跨日提醒、补签和同步删除补齐边界校验。
- 统计、保存、展台与建造场景减少重复计算和平台调用。桌宠静止时只在需要更新画面时绘制。
- 量化习惯当天达标才计入连胜。补签可恢复连胜，实际数值照旧（D-20261209-001）。
- 图鉴现有 35 座建筑，展台支持多沙盘。已停用桌宠蓝图中落位的积木继续由旧存档迁移保留。
- 0.2.5 可读取并升级 0.2.4 存档。仍在使用 0.2.4 的设备会保护已升级的文件，使用同一 WebDAV 存档的设备请都升级后再同步。

### 版本与构建（2026-11-27）

- 版本号 0.2.4 → 0.2.5（package.json / package-lock / tauri.conf / Cargo.toml / Cargo.lock）；`schemaVersion = 2` 不变。
- 重新构建 `src-tauri/target/release/blockhabit.exe` 并刷新桌面快捷方式，打开的即是 0.2.5。

### 0.2.5 版本线后续变更

- `502b742` 新增展台多沙盘与颜色方案，收起建造微生态。内容包 v6 追加 12 座建筑，图鉴共 35 座。
- `0a9a367` 随笔编辑可通过点击模块外结束，输入时焦点保持在编辑区。
- `e5cbe4a` 修复习惯删除级联和同步合并的墓碑处理。
- `99b74f1` 修复旧几何、导出、有效打卡记录与补签入口相关问题。
- `9297293` 修复建造目标、展台取景与拍立得展示。
- `12f36fd` 删除零引用依赖并统一平台基础实现。
- `c557a82` 修复落成结算重复、凭据重试与发布验签。

### 桌宠蓝图下线，图鉴只保留建筑（D-20261127-125 proposed）

- 移除 `pet-cat`、`pet-bot` 及其 v4 登记。当时内容版本为 5，图鉴保留 23 座建筑并合并分组。当前 0.2.5 版本线使用内容版本 6，共 35 座建筑。
- 桌宠只保留积木形象：设置页与右键面板的「形象」选项删除，右键面板高度收到 236×252；旧存档中的 `petSkin` / `petModel` 字段读取时忽略。
- 存档迁移：旧桌宠蓝图里已放置的积木及其打卡 / 全勤事实，并入当前未完成建筑（容量不够时按主线顺序继续填后续未完成建筑）；宠物完成态与展台摆放一并清理，未落位的积木只保留打卡记录。
- 重新构建 `src-tauri/target/release/blockhabit.exe`，桌面快捷方式打开的即是新版本。

### 设置与建造页一致性收敛（2026-11-26，D-20261126-114 proposed）

- 建造页落成态的「奠基 / 拍立得」改用 `.block-action`，四页顶栏在 900–1084 宽下均为 64px（此前建造页落成后为 65.1px）。
- WebDAV 同步不再提供服务商选择，只保留「通用」：一个始终可编辑的完整 WebDAV 地址；旧存档里的坚果云 / Nextcloud 端点原样回显。
- 设置页动作按钮统一进 `.settings-actions` 等分容器：单个按钮（选择文件 / 导出完整档案包 / 导出诊断包 / 重看页面提示）与「导出备份 / 导入备份」两列同边界占满行宽。
- 说明文字改为 `.settings-hint` 独立成行，落在按钮下方；「立即同步」「检查更新」仍保持并排。
- 设置页尾「修复积木库存」改为读 `REPAIR_MAX`，与统计页一致显示 `x / 4`（此前写死 `x / 2`）。
- 桌宠材质色从 6 色扩到 11 色（全部取自 D-067 批准色板），色板改为 6 列等分网格，跟随主题 + 11 色正好两行。

### 习惯时间、星期与全勤规则，以及蓝图桌宠历史记录（D-20261126-121 / 122）

- 历史：D-122 的蓝图桌宠在此版本线被 D-125 退役。此前建好蓝图（`pet-cat` / `pet-bot`）后，直接用该蓝图的积木逐块绘制，外形与建造页/图鉴完全一致，不再出现手写几何的三角耳朵；未建成时仍是原积木角色。修掉向左走动时画布边缘的 1px 细线（每帧复位变换 + 绘制内收 1.5%）。
- 新建/编辑习惯的「到点提醒」时间改用设置页同一个时间滚轮，分钟粒度从 15 分钟栅格变为逐分钟。
- 指定了星期的习惯只在对应星期出现在今日列表，也不再计入今日完成度分母（历史热图/年鉴口径不变）。
- 全勤积木改为「当天领过即不可再领」：领取后即使再新建并完成习惯，也不再出现「领取」按钮；判定顺序改为先看「是否已领」。

### 更新通道启用、下拉接缝与时间滚轮误触（D-20261126-120 proposed）

- 「检查更新」不再恒为禁用：判据从「构建期环境变量」改为「配置是否真的就绪」—— 构建期读取 `tauri.conf.json` 的 `plugins.updater`，公钥与端点齐备即启用；浏览器预览仍永远禁用，且只有用户点击才联网。
- 下拉菜单与触发器拼成同一块：展开时触发器只留上两角圆角并去掉下边框，列表无上边框、无缝隙、阴影只挂在列表上；实测左右边界与接缝坐标完全对齐，接缝处只有一条 1px 线。
- 时间滚轮改为「先点击再接管」：鼠标仅滑过控件时滚动属于页面，不再在路过时悄悄改时间；点击展开后才逐格改值，指针离开控件范围仍归还页面。

### 打卡弹窗心境行铺满、自定义面板正确叠层（D-20261126-119 proposed）

- 打卡成功弹窗的心境行重排为「★ + 6 个预设 + ＋」**单行**：★ 固定最左、＋ 固定最右，中间六个胶囊等宽铺满 440px 弹窗宽度（此前只放 4 个挤在左侧、右侧大片空白，＋ 还被挤到第二行）。
- 修复「自定义心境面板出现在打卡弹窗背后」：弹窗嵌套时显式抬高层级（自定层 110 > 掉落弹窗 100），`useDialogA11y` 新增可选 `layer`，既有弹窗不受影响。
- 抽屉高度随之从 150px 收到 176px 可容纳单行胶囊 + 输入行，不再裁切。

### 心境可选可自定义（D-20261126-118 proposed）

- 新增心境选择弹窗：与其它弹窗同构（桌面 `.dialog` 420 / 移动 BottomSheet），提供 8 个预设心境（充实 / 硬啃 / 灵感 / 平静 / 感恩 / 专注 / 疲惫 / 自豪）与自定义输入（≤ 12 字，超限禁用并提示）。
- 心境与自定义文本互斥：写自定义即清预设，反之亦然；自定义文本存放在新字段 `CheckIn.moodNote`，随存档与 WebDAV 同步（合并按「笔记」同口径，非空胜出）。
- 卡片编辑行按标注重排：`★ 充实 硬啃 灵感 平静 ＋` 一行（★ 移到最左、改成与胶囊一致的倒角方块，最右的 ★ 换成 ＋ 自定义入口），下一行「输入框 + 完成」—— 修掉「完成」被挤成竖排的问题；胶囊在卡片内收紧，330px 卡片下恰好单行不换行。
- 鼠标移出卡片即复原成只读摘要（原先必须再点一下）。
- 家长廊：含自定义心境的条目也计入手账长廊，筛选 / 搜索 / Markdown 导出同一口径；打卡成功弹窗同步提供 ＋ 入口。
- 新增 5 个心境图标，全部圆头线条 + currentColor，不引入任何新色相。

### 晚间收尾提醒改为折叠式时间滚轮（D-20261126-117 proposed；D-20261126-115 superseded）

- 「开启 / 免打扰」与时间同占一行：分段开关吃掉剩余宽度，右侧是双列循环滚轮（左 0–23 小时、右 00–59 分钟），整行左右边界与上方语言 / 主题分段对齐。
- 时间控件**常态只占一行**；点击后以当前行为锚点上下各展开一行，且是**浮层**（绝对定位）—— 行高、下方元素位置与弹窗滚动高度都不变，展开不会把设置页推高。
- 展开态用墨色边框 + 2px 外环 + 一层极软阴影做聚焦提示；此时滚轮只改时间、页面不跟着滚（展开期间临时锁住最近的可滚动祖先）。
- 滚轮一格 = 一行（160ms 缓出），按指针所在列分派到小时 / 分钟；拖拽跟手 + 甩动惯性 + 吸附；每行落位触发轻震与「咔哒」音；键盘 ↑↓ / PageUp / PageDown / Home / End 全可用；Esc 或点外部收起；尊重减少动态效果设置。
- 弃用原生 `scroll` + `scroll-snap`：WebView2 下会把一格滚轮放大成两行并出现回跳，改为自己驱动 `translate3d` + rAF。

### 清理：零引用字体依赖 + 文档漂移（D-20261124-081 proposed）

- 移除 4 个零引用字体包（`@fontpkg/alimama-fang-yuan-ti-vf` / `@fontsource/fredoka` / `@fontsource/plus-jakarta-sans` / `@fontsource/zcool-qingke-huangyou`），`node_modules` 约减 22MB；安装包不变（这些包从未进入 bundle）——D-20261124-081。
- 校准 `design/ART.md` §7（奖励块渲染链路已接通）、`design/AESTHETIC.md` §7（三条设计债已由 D-023/D-053、D-063/D-070、D-026 解决）、`design/TOKENS.md` §7–§8（A1 以 D-048 为准；`.day-check` / `.fab` 已无定义）——D-20261124-081。
- `design/REVIEW-QUEUE.md` 标记 `DEPRECATED`（过期审核快照，仅历史留存）——D-20261124-081。
- 零可见变化：未改 UI、令牌、渲染、数据模型与测试断言。

### 统计页拆分与导出画布收敛（D-20261124-082 proposed）

- `src/pages/Stats.tsx` **782 → 296 行**：拆出 `pages/stats/`（Header / EchoCapsule / MetricsView / ChronicleView / RepairDialog / types）；筛选与视图状态仍留在容器，切换视图不重置筛选。
- 新增 `src/render/print/canvasKit.ts`：年鉴 / 建筑档案 / 拍立得 / 月度画报共用字体串、DPR 画布准备、按宽度截断与折行、字体等待、主题令牌读取；建筑档案画布改为直接依赖 `canvasKit` + `modelStage`，不再反向 import 年鉴。
- 零行为变化：绘制顺序、数值、字体、颜色与截断结果不变；测试 **1147 → 1159**（新增 canvasKit 10 例 + Stats 2 例），构建 index 434.75 → 435.19 kB（gzip 133.66 → 133.87 kB）。

### 剩余路线：设置收敛 / 纪念品中心 / 习惯导入 / 全局快捷键（D-083…086 proposed）

- **设置收敛**（D-20261124-083）：摆件标题栏新增尺寸循环键（口袋 → 标准 → 展台），口袋档隐藏展开键、保留双击展开；设置页删除尺寸/置顶两行，只留开关与说明。
- **纪念品中心**（D-20261124-084）：统计页两个导出按钮收拢为一个「纪念品」弹层，聚合月度画报 / 年鉴 / 建筑档案 / 拍立得 / 完整档案包；建造页与图鉴的上下文入口保持原位。
- **习惯导入**（D-20261124-085）：设置 → 数据安全新增 CSV/JSON 习惯定义导入，先预览可导入/跳过数量再确认；不导入历史打卡、不补建积木。
- **全局快捷键**（D-20261124-086）：设置 → 系统集成新增「全局快捷键唤起」（默认关）；`Ctrl/⌘+Alt+H` 显示主窗、取消最小化、聚焦并回到今日页；注册失败自动回滚并提示。新增 `@tauri-apps/plugin-global-shortcut` / `tauri-plugin-global-shortcut` 依赖。

### 窄窗口响应式修复（D-20261124-087 proposed）

- 今日 / 统计页头拆为「标题 + 操作组」两层，窄宽整组换行；胶囊 `white-space:nowrap`，中文不再被挤成逐字竖排。
- 建造页顶栏拆为 `build-top-bar-main` / `build-top-bar-actions`，窄宽时按钮整行落到第二行；建造 / 展台画布容器补 `min-height:0 + overflow:hidden`，底部地基说明不再被 tab bar 遮挡。
- 展台标题 `white-space:nowrap`；移动布局下页头操作组占满一行、左对齐。
- 360 / 390 / 900px 实测：无横向滚动、无竖排、无底部遮挡；桌面 ≥900px 视觉不变。

### 积木桌宠 / 一体化下拉 / 热图绿格（D-20261124-088…090 proposed）

- **积木桌宠**（D-20261124-088）：删除三档摆件与尺寸/置顶/快捷打卡面板；新增 160×180 透明置顶 `pet` 窗口，积木小兽会呼吸、眨眼、左右走动并碰边反弹；双击唤起主窗、拖动换位置、右键隐藏；位置存设备本地并迁移旧 `mini` 位置。
- **一体化下拉**（D-20261124-089）：新增 `SelectMenu`，菜单紧贴触发器下沿、共用 1px 边框与圆角，替换纪念品中心与统计页手账的原生 `<select>`；支持 ↑↓/Home/End/Enter/Esc。
- **热图绿格**（D-20261124-090）：统计页完成格由墨色改为 `--progress-green` 按完成度叠色，全完成日满亮；空白天保持底板灰。
- 门禁：tsc / vitest / design:check / format / build 全绿；桌面端需人工验收透明窗拖动与多屏。

### 图鉴缩略图修复 / 设置分组合并（D-20261124-092…093 proposed）

- **图鉴缩略图**（D-092）：建造中卡片只画已落块并叠极淡完整轮廓；缩略图外层 132×92 裁剪、fit 改 `pad=12 / maxScale=0.72`，高模型不再顶到卡片边；0 块时显示计划轮廓而不是空白。
- **设置分组**（D-093）：8 组合并为 4 组（通用 / 数据与同步 / 关于 / 实验室），全部分组可折叠（含通用）；声音与系统成为通用组内子段，诊断包移入数据与同步。
- 桌宠重建工作不在本次提交；相关设计记录保留在 `design/records/`，代码草稿移至 `.pet-wip/`。

## [0.2.4] — 2026-11-25（第十五轮：周频完成态 / 倒角方块 / 桌宠胶囊眼）

### 周频习惯今日打卡完成态（D-20261125-110 approved）

- 周频习惯的今日达标改为「今日有效打卡或本周配额已满」；卡片显示「每周 X/Y 次」，今日打卡立即计入今日简报/顶栏完成数，配额满后本周剩余日期保持完成态。
- 配额满但今日无打卡时保持完成态且不可撤销；休息日主动打卡仍可撤销；专注计时中达成配额保留「放弃」入口；无目标值 counter 统一按目标 1 判定。
- 热图/年鉴/全勤判定同步口径；年鉴历史完成率改用 `habitActiveOnDay` 筛选，归档习惯在归档前的日期仍计入。
- 新增 checkin / dayclaim / yearbook / 专注回归测试。

### 全站胶囊改为倒角方块（D-20261125-111 approved）

- 新增 `--r-xs: 6px`；按钮/分段项 10px、小徽章/标签 6px、toast/分段外框 14px；全站清除 `999px` 与 `var(--r-pill)` 引用，`--r-pill` 令牌保留但退役。
- 圆形 `50%` 图标按钮保持不变。

### 桌宠眼睛改为竖向胶囊（D-20261125-113 approved；D-20261125-112 superseded）

- 桌宠常态眼睛由椭圆改为竖向胶囊（`roundRect`，约 2:1），block / cat 均已截图核对。

### 升级与文档

- `schemaVersion = 2`、`contentVersion = 4`、app identifier `com.blockhabit.app` 均未变；0.2.3 本地存档在 0.2.4 原样读取，新增回归测试覆盖完整存档字段。
- README 默认英文，中文版移至 `README.zh-CN.md`；两版均补充「周频本周进度」「升级保留数据」与 macOS 实验性构建说明。
- 版本号 0.2.3 → 0.2.4（package.json / package-lock / tauri.conf / Cargo.toml / Cargo.lock）。

### 发布

- 新增 `.github/workflows/release-macos.yml`：macOS universal 未签名 DMG，以预发布 `vX.Y.Z-macos` 发布；Windows release 继续持有 `latest.json` 更新通道。
- 发布后整理：只保留 0.2.4 Windows（latest）与 0.2.4 macOS（pre-release）两个 GitHub Release；旧的 v0.2.1–v0.2.3 release 资产删除，git tag 保留。

## [0.2.3] — 2026-11-15（第十四轮：单文件 800 行债清零 / 0.2.2 后修复随版发行）

### 工程债：剩余 6 个超 800 行文件零行为变化重构（D-20261115-080 approved）

- 承接 D-076「后续」，把 `src/` 下最后 6 个超过 800 行的文件全部拆分到 < 800 行（零行为变化重构；行数口径 `git show` 换行计数）：
  - `App.tsx` **802 → 537**：`src/app/`（TitleBar / TimerWatcher / TraySync / useFocusPhase / inTauri），
    App 内状态/副作用/布局零改动，仍 default export App。
  - `appStore.ts` **835 → 524**：`store/appStoreHelpers.ts`（纯 helper）/ `appStoreTypes.ts`（类型契约）/
    `persistence.ts`（防抖写盘/队列/启动读档/演示模式，StoreApi 注入避免循环依赖）；appStore.ts 保留
    原 `useAppStore` action 实现（逐字节未动）并 re-export 全部既有公开符号，调用点零改动。
  - `ShowcaseScene.tsx` **869 → 592**：`render/showcase/`（canvas / camera / drag / hitTest / touch / derived）。
  - `BuildScene.tsx` **823 → 497**：`render/buildscene/`（sceneDraw / cameraGesture / sceneTypes / SceneStage / ecoStage）。
  - `HabitRow.tsx` **801 → 471**：`components/habitrow/`（Header / Counter / Reflection / Focus / Footer / Dialogs / helpers），
    子组件零 hook、零 store 订阅（拆分时用临时脚本做过 21 个渲染/交互场景 innerHTML 对比，脚本未入库；
    行为由既有 HabitRow.* 测试守护）。
  - `archive.test.ts` **836 → 500 + 184**：后半段 3 个 describe 拆到 `archiveExport.test.ts`，共享夹具移到
    `archiveTestUtils.ts`（非 .test，不被收集）；it 37→37、expect 153→153 且按序逐字节不变。
- 口径说明：6 个文件中部分含少量**等价 glue**（去重 / 闭包纯化 / JSX 内联 handler 具名化 / store 注入），
  不是字面上的「只移动代码」；行为等价由 `tsc` + 1147 用例全绿与逐块比对支撑（独立 verifier P2-1 指出措辞，已按
  「零行为变化重构」口径更正，详见 D-080 履历）。
- 约束：公共导出/Props/import 路径全部不变、未新增 hook、测试断言零改动；拆分前后用例数一致
  （112 文件 / 1147 用例 → 113 文件 / 1147 用例，文件数 +1 仅来自 archive.test 拆分）。
- **仓库 `src/` 下已无 > 800 行文件**；`npm run build` index 431.90 → 434.75 kB（gzip 132.36 → 133.66，
  纯模块边界开销，量级不回归）。

### 0.2.2 之后的运行时修复随 0.2.3 发行

- **updater**：安装成功后 `await update.close()` 释放插件句柄（失败路径仍保留句柄供重试）——D-20261115-077。
- **keyring**：`credential_set(account, "")` 现在删除该账号旧条目（幂等），不再静默保留旧密码——D-20261115-077。
- **安全加固**（D-20261115-079，CodeQL 首次扫描 3 条 high warning 的修复）：建筑年表 README 的 Markdown
  表格转义先处理反斜杠；WebDAV 服务商识别改用 `new URL().host`，host 之外的 `jianguoyun.com` 子串不再误判。
- 以上均已在 0.2.2 发布后合入 main，本次 0.2.3 是它们**第一次进入安装包**（0.2.2 二进制不含这些修复）。

### 门禁（0.2.3 发布前）

| 门禁 | 结果 |
| --- | --- |
| `npx tsc --noEmit` | 0 错误 |
| `npm test` | **113 文件 / 1147 用例全绿**（拆分前后用例数一致） |
| `npm run design:check` | **80 条**（新增 D-080） |
| `npm run format:check` | 通过 |
| `npm run check:versions` | 0.2.3 |
| `npm run build` | 通过（index 434.75 kB / gzip 133.66 kB） |
| `cargo test --lib` | 7 passed |

### 发布结果

- **Release `v0.2.3` 已发布**：<https://github.com/LeeeeCm/BlockHabit/releases/tag/v0.2.3>（非 draft / 非 prerelease / 即 latest），
  workflow run 43630839024 **success**，tag → `f374812`（与 run headSha 相同）。
- 资产（6 个）：exe 9,304,897 B（sha256 `a480a2a5…`）/ `.sig` 420 B / `.sha256` / MSI 11,280,384 B / `.msi.sha256` /
  `latest.json` 1,147 B；`release:check --version 0.2.3 --download` **13/13 通过**；minisign keyid 公钥与签名一致
  （`c38f798bd203ed59`）。
- 本机带发布配置签名构建成功（2 bundles + 2 updater signatures）。
- 独立 verifier 结论见 `docs/release/release-candidate-report.md` §16.6。

## [0.2.2] — 2026-11-15（第十三轮：应用级自动同步 / 发布自检闭环 / 仓库门面与工程债）

### 修复：不开设置页就永不同步（D-20261115-074 approved）

- **根因**：`useSync()` 里的「启动同步 / 定时同步 / keyring 探测迁移回填」三组 effect 只在
  `SettingsDialog` 挂载时存在，而 `App.tsx` 是 `{settingsOpen && <SettingsDialog/>}`。
  于是配了自动同步的用户重启后不会自动同步（提交 `1b2e537` 声称的 `sync-on-launch` 实际未生效）。
- **修法**：新增应用级 `<SyncProvider>`（`src/sync/SyncProvider.tsx`），在 `main.tsx` 的主窗口分支
  持有唯一 `useSync()` 实例并经 Context 分发给设置页；托盘菜单窗口不挂（避免两窗口并发写同一份远端）。
  `useSync` 内部逻辑零改动；类型 `SyncErrorCode` / `SyncController` / `WebDavErrorCode` 归位到
  `src/sync/types.ts`（`webdav.ts`、`WebdavPanel.tsx` 保留 re-export，调用点零改动）。
- **用户可见**：配了自动同步的用户，重启后约 2 秒会自动同步一次，不再需要先打开设置页；
  keyring 迁移/回填也提前到启动时完成。
- **测试**：新增 `src/sync/SyncProvider.test.tsx` 4 例，含关键回归「只挂 Provider、不挂设置页也会触发启动同步」
  与「Provider 外调用 `useSyncController()` 抛错」。

### 测试稳定性

- 修掉 `Heatmap.test.tsx` 的日期相关 flake：13 周网格以本周结尾，**周日**运行时没有「未来日期」格子，
  aria-disabled 用例必然失败（CI 每周约 1/7 概率随机红）。已把系统时间固定到 2026-11-11（周三），断言不变。

### 门禁（发布前基线）

- `npx tsc --noEmit` 0；`npm test` **110 文件 / 1137 用例**；`design:check` **74 条**；`format:check`；
  `build` index 428.91 kB / gzip 131.09；CI **success**（run 43617100269）。

### 发布侧自检闭环（D-20261115-075 approved）

- **tag 钉住触发提交**：`gh release create` 增加 `--target "$GITHUB_SHA"`。此前 tag 取「创建那一刻默认分支
  HEAD」，发布期间再 push 一条提交 tag 就会漂到二进制构建提交之后（0.2.1 的 tag 实际落在 `8ac03c9`、二进制构建自
  `fae5a0b`，只能靠报告解释）；现在 tag 与 workflow checkout 的提交严格一致。
- **空 notes 兜底**：发布说明统一写入 `release-notes.md`，`gh release create --notes-file` 与
  `make-latest-json.mjs --notes-file` 都读文件，不再依赖 PowerShell 对空字符串参数的处理（verifier 0.2.1
  复查点名的隐藏地雷）。
- **新增 `.sha256` 资产**：Release 额外上传 `BlockHabit_<ver>_x64-setup.exe.sha256`（GNU 风格
  `<hash>  <文件名>`，MSI 存在时同样一份），用户/企业可离线核对下载完整性。
- **自检进流水线**：release workflow 最后一步执行
  `node scripts/check-release.mjs --version <ver> --download`（10 次 × 15 秒重试覆盖 CDN/索引延迟），
  失败即红灯——不再出现「流水线自称成功、Release 实际不可用」的绿灯。
- **release:check 增强**：`scripts/check-release.mjs` 增加「`.sha256` 资产存在」与「`.sha256` 内容与
  GitHub 记录的 digest 一致」两项判定；`--download` 下的实测 sha256 比对保留。自检项 11 → 13（带下载）。
- 单测 `scripts/check-release.test.mjs` 9 → 11 例（新增缺 .sha256 / 内容不一致两例）。

### 工程债：4 个超 800 行文件纯拆分（D-20261115-076 approved）

- **`Today.tsx` 986 → 460 行**：抽出 11 个展示/纯函数文件到 `src/pages/today/`（Header / FocusEntry /
  CategoryFilter / FullDayCard / EchoCapsule / ReminderBanner / EmptyState / HabitSections /
  ArchiveSection / Overlays / todayUtils），状态、副作用与 `useCallback` 全部留在页面组件。
- **`MiniDeskToy.tsx` 938 → 258 行**：`useFocusNow` / `FocusRing` / `FocusPanel` / `MiniHeader` /
  `MiniFooter` / `MiniStage` 移到 `src/components/minidesk/`。
- **`SettingsDialog.tsx` 871 → 257 行**：`Group` 与五个设置分区展示组件移到 `src/components/settings/`。
- **`en.ts` 808 → 42 行**：按文案域拆成 10 个文件（最大 142 行），`en.ts` 按原 29 个顶层 key 顺序组合；
  以 git HEAD 旧文件为基线的顺序敏感快照（`Object.keys` 逐位 / 嵌套顺序 / 函数源码）完全一致。
- 约束全满足：公共导出与 import 路径不变、零逻辑改动、未改任何测试断言；拆分前后 `npm test` 都是
  **110 文件 / 1139 用例**；`npm run build` 产物 index 428.91 → 431.90 kB（gzip 131.09 → 132.36 kB，
  纯模块边界开销，量级不回归）。
- 行数口径：`git show <rev>:<path>` 的换行计数（wc -l）；剩余仍有 6 个文件 > 800：`ShowcaseScene` 869、
  `archive.test` 836、`appStore` 835、`BuildScene` 823、`App.tsx` 802、`HabitRow` 801，已记入 D-076「后续」。

### verifier 遗留 P3 清理（D-20261115-077 approved）

- `installUpdate()` 在 `downloadAndInstall()` 成功后 `await update.close()`（失败路径保留句柄供重试，
  语义不变）；`updater.test.ts` 成功路径新增「close 恰好一次」断言（12 例）。
- `credential_set(account, "")` 改为删除该账号旧条目（幂等），判定抽成纯函数
  `empty_secret_means_delete()` 并加 Rust 单测；前端零改动（清空仍走 `credential_delete`）。
  `cargo test --lib` 6 → 7 例。

### 仓库门面与供应链（D-20261115-078 approved）

- **Actions 升版**：`actions/checkout@v4 → v5`、`actions/setup-node@v4 → v5`（CI / Release），
  消除「Node.js 20 deprecated」告警；升版后 CI 实测 success。
- **SECURITY.md**：GitHub Security Advisories 私密报送、支持范围 0.2.x、范围/不在范围、
  本地优先 / 无账号 / 无遥测边界、密钥纪律。**CONTRIBUTING.md**：AGENTS.md 对外摘要 + 门禁命令 +
  中文 conventional commit + PR 流程 + 文档归口 + 红线。
- **Issue Forms**（bug / feature）与 **PR 模板**：必填信息（版本、Windows 版本与缩放、WebDAV 状态、
  备份情况、隐私确认）与硬约束自查（视觉语言、zh/en、单文件 < 800 行、不提交密钥/产物）。
- **Dependabot**：npm + cargo 每周、minor+patch 分组、open PR limit 5、**不自动合并**；Tauri 生态
  （`@tauri-apps/*` / `tauri` / `tauri-build` / `tauri-plugin-*`）的 major 升级显式 ignore
  （2.x 是手工 pin 的版本线，major 必须先评估）。
- **CodeQL**：Advanced workflow（javascript-typescript，push main / PR / 每周 cron，`security-events: write`）。
- **仓库元数据**：topics 补齐（tauri / react / typescript / habit-tracker / desktop-app / local-first /
  productivity / windows / canvas-2d / rust），description 增加「本地优先、无账号、无遥测」。

### 安全：CodeQL 首次扫描与告警处置（D-20261115-079 approved）

- 启用 CodeQL（D-078）后首次扫描（run 43623021324）报 **3 条 warning（security severity: high）**，
  全部落在既有代码上，逐条处置而非 dismiss：
  1. `src/storage/archiveManifest.ts`：建筑年表 README 的 Markdown 表格转义只处理了 `|`、没处理反斜杠
     （`js/incomplete-sanitization`）。改为**先转义反斜杠、再转义竖线**，含反斜杠的铭言不再可能拆开单元格；
     不含反斜杠的铭言输出逐字节不变。
  2. `src/components/WebdavPanel.tsx` ×2：服务商识别 / 预设切换用 `endpoint.includes('jianguoyun.com')`，
     恶意 URL 在路径或查询串里塞该字符串会被误判（`js/incomplete-url-substring-sanitization`）。
     改为 `new URL().host` 判断 host（等于 `jianguoyun.com` 或其子域），nextcloud/synology 的 path 标记判断不变。
- 新增 `src/storage/archiveManifest.test.ts`（4 例）与 `src/components/webdavProvider.test.ts`（4 例），
  含「反斜杠 + 竖线组合」「host 之外的 jianguoyun.com 不误判」两条回归。
- 复扫结果与告警关闭状态见发布报告 §15.6。**修复不进入已发布的 0.2.2 二进制**（低危正确性改进，下次发版自然带上）。

### 门禁（0.2.2 终局实测）

| 门禁 | 结果 |
| --- | --- |
| `npx tsc --noEmit` | 0 错误 |
| `npm test` | **112 文件 / 1147 用例全绿**（拆分前后 110/1139；+2 文件 / +8 例为 CodeQL 回归测试） |
| `npm run design:check` | **79 条**（D-075…079，全部 approved） |
| `npm run format:check` | 通过 |
| `npm run check:versions` | 0.2.2 |
| `npm run build` | 通过（index 431.90 kB / gzip 132.36 kB，终局 HEAD 实测） |
| `cargo test --lib` | **7 passed** |
| 带发布配置的签名构建 | 通过（release workflow + 本机 `tauri build --config src-tauri/tauri.release.conf.json`） |
| 独立 verifier | **PASS（P0 = 0）**：P2/P3 逐条处置并写进发布报告 §15.9 / §15.10；真机 T6/T7/T8 仍 blocked |

### 发布结果（2026-11-15 实测）

- **Release `v0.2.2` 已存在**：<https://github.com/LeeeeCm/BlockHabit/releases/tag/v0.2.2>（非 draft /
  非 prerelease / 即 latest），发布 workflow run [43620508223](https://github.com/LeeeeCm/BlockHabit/actions/runs/43620508223)
  **success**（8m39s），末尾新增的 `Verify release (release:check)` 步骤通过。
- **tag 钉住触发提交**：`v0.2.2` → `da20cb6`，与 workflow run 的 `headSha` **完全相同**
  （新增的 `gh release create --target "$GITHUB_SHA"` 生效，发布期间再 push 也不会漂）。
- 资产（6 个）：`BlockHabit_0.2.2_x64-setup.exe`（9,304,643 B，sha256 `1b18d100…`）、
  `.exe.sig`（420 B）、`.exe.sha256`（98 B）、`BlockHabit_0.2.2_x64_en-US.msi`（11,276,288 B）、
  `.msi.sha256`、`latest.json`（1,107 B）。
- `latest.json` 公网 200，version=0.2.2、url 指向 v0.2.2 安装包；`.sig` 与 signature **逐字节一致**（420 B == 420 B）；
  解码比对 minisign keyid：公钥 `c38f798bd203ed59` == 签名 `c38f798bd203ed59`。
- `npm run release:check -- --version 0.2.2 --download` **13/13 通过**（含 `.sha256` 资产内容与 GitHub digest 一致、
  下载安装包实测 sha256 与 digest 一致）。
- **发布侧踩坑并修复**：手动触发 workflow 时把多行中文 notes 用 PowerShell here-string 语法塞进
  `gh workflow run -f notes=...`，导致 Release 正文与 latest.json 的 notes 混入 `@` 标记。
  已用 `gh release edit --notes-file` 修正 Release 正文，并按同一签名/URL 重新生成、`--clobber` 上传
  latest.json（CDN 约 5 分钟后返回干净内容，已实测）。教训：多行发布说明走文件/变量，不要命令行内联 here-string。
- 本机签名构建：`VITE_UPDATER_ENABLED=1` + `tauri build --config src-tauri/tauri.release.conf.json`
  产物与 Release 构建逻辑一致（见发布报告 §15）。

### 仍未做（需真机，blocked）

- **T6 自动更新闭环**（旧版 → 检查更新 → 下载 → 安装 → 重启）、**T7 强制结束/关机落盘**、
  **T8 keyring 凭据管理器**：均需真实 Windows 桌面与安装包，无法在 CI/本地无头环境完成。
  精确步骤见 `docs/release/real-device-acceptance.md` §6 / §7.5 / §8 / §12；本轮只保证
  「发布侧 + 自动化」可证明的部分，不伪造真机结论。

## [0.2.1] — 2026-11-14（第十二轮：可发布状态 —— 记录审核 / 存档握手 / keyring / 发布链路）

人类授权「批准一切必要请求与最佳方案、可新增依赖、可 push main、可生成签名密钥、可配置 secrets、
可把仓库设为公开、可升 0.2.1 并创建 Release」后，本轮把 0.2.0 候选推进到**真正可发布**：
发布链路从「骨架 + 待人类凭证」变成「已配置 + 已出签名包 + 已触发 workflow」。

### 设计记录批量审核（D-20261110-001 … 058）

- 58 条 proposed 记录 status → approved、reviewer → LeeCM，正文（背景/决定/取舍/影响面/验收）**一字未改**，
  仅在文末追加「批量审核（2026-11-14）」履历说明授权来源；`design/RECORDS.md` 台账同步 58 行。
- D-20261110-048 追加履历补充：其第 5 项「F6 暂不接 updater」已被 D-20261111-069 / C4 评估取代。
- `npm run design:check` 记录数 71 → 73（新增 D-072 / D-073）。

### on_before_exit 存档握手（D-20261110-019 approved）

- 补上 D-019 记录里**此前没有真正落地**的实现：`lib.rs` 改为 `.build(...).run(|app, event| ...)`，
  在 `RunEvent::ExitRequested` 且 `code == None` 时 `api.prevent_exit()` + 走同一套
  emit → 前端 `forceFlush()` → `confirm_quit` → 退出（1.5s 超时兜底）。
- 新增 `QuitHandshake(AtomicBool)` 用 `swap` 去重，关机/注销/关窗/托盘退出同时触发也只会握手一次；
  `code == Some(_)`（托盘退出、updater 安装器走 `AppHandle::exit`）必须放行，否则进程永远退不出去。
- 安装器路径在 Windows 上是「起安装器 → `std::process::exit(0)`」，Tauri 退出事件到不了前端：
  `installUpdate()` 新增可选 `beforeInstall` 回调，在 `downloadAndInstall()` 之前 await `forceFlush`；
  失败返回 `save-failed` 并**中止安装**（宁可不更新，也不在未落盘时覆盖安装）。
- 诚实边界：tao 0.37.1 明确不处理 `WM_QUERYENDSESSION`，真·关机/注销不保证送达 `ExitRequested`；
  兜底是既有「关键动作立即落盘」。已写进 D-019 履历与真机验收清单 T7。
- 测试：`cargo test --lib` 3 例；`updater.test.ts` +2 例；`AboutPanel.test.tsx` 断言交付了 `forceFlush`。

### WebDAV 密码进 OS 凭据管理器（D-20261114-072 approved，C4 §4 方案 B）

- 新增 Rust 依赖 `keyring 3.6.3`（**仅 Windows 目标**，`default-features=false` + `windows-native`，
  只多拉 `windows-sys`/`byteorder`；不用 4.x，其 `v1` 特性会带上 Apple/Linux 后端）。前端零新依赖。
- 新增 `src-tauri/src/credentials.rs`：只暴露 `credential_available/set/get/delete` 四个命令；
  `keyring::Error` 一律折平成稳定码，不透原文；service=`com.blockhabit.app`；账号键只允许
  十六进制/连字符/下划线、非空有界（防止把用户名/URL 写进凭据管理器）。
- 新增 `src/platform/credentials.ts`：探测缓存 + `sha256(endpoint + 换行 + username)` 账号派生 + 读写删；
  非 Tauri 一律返回不可用，绝不谎报成功。
- 迁移语义（隐私优先）：启动探测 → 明文搬进凭据管理器**成功后才**清本地明文并打 `credentialStore='os'`
  → 重开回填；失败保持原样下次重试；关闭「记住密码」会同时删除凭据管理器条目；
  存储不可用（浏览器预览/企业策略）时**完全退回旧行为**。`syncNow` 发现标记但无密码时先回填。
- 文案：新增 `rememberPasswordHintOs`（zh/en），仅在 `credentialStore==='os'` 时替换说明行，原文案一字不改。
- 测试：`cargo test --lib` 6 例；`webdavKeyring.test.ts` 10 例；`credentials.test.ts` 6 例。
- **仍未做（需真机）**：C6 真机验收（检查 WebView 数据无明文、重启自动同步、凭据管理器条目可见、
  删除条目后提示重输、卸载残留检查）。

### 装饰模式拖拽落位复用会话旋转（D-20261111-068 履历补充）

- `updateShowcasePlacement` 增加**可选** `rotations` 参数并透传给既有纯函数 `canPlaceModel`：
  拖拽校验与渲染同口径，收敛 D-068「画面上不重叠却拖不过去 / 重叠却能拖过去」的已知限制。
- 不新增持久化字段、不改 schemaVersion/contentVersion；三个参数的旧调用点语义不变。
- 新增 `src/store/showcasePlacement.test.ts` 7 例（含「store 与 canPlaceModel 判定逐位一致」「旋转不写存档」）。

### format:check 扩到全仓源码（D-20261114-073 approved）

- D-050 当年的 19 文件白名单长期没跟上新增文件，仓库里并存两套风格。本次改为目录级范围：
  `prettier --check "src/**/*.{ts,tsx,css}" "scripts/**/*.mjs" .prettierrc.json vite.config.ts index.html
  package.json tsconfig.json tsconfig.node.json`；`.prettierignore` 不动（生成物/设计中枢/文档/临时目录继续排除）。
- 一次性 `prettier --write` 对齐 188 个文件，**零逻辑改动**：对齐前后 `tsc` 均 0 错、`npm test` 均
  108 文件 / 1124 用例全绿。格式规则（semi/singleQuote/printWidth）保持不变。
- CI 新增 `Format check` 与 `Production build` 两步，格式与构建从此是机器门禁。

### 发布链路（C4 / runbook）

- 在仓库外生成 minisign 密钥对（私钥与密码只在本机与 GitHub Actions secrets，不进仓库、不打印）；
  公钥写入 `plugins.updater.pubkey`，`endpoints` 指向
  `https://github.com/LeeeeCm/BlockHabit/releases/latest/download/latest.json`。
- `.gitignore` 增加 `*.key` / `*.key.pub` / `*.pem` / `*.pfx` / `*.p12` 兜底。
- 配置 `TAURI_SIGNING_PRIVATE_KEY` 与 `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` 两个 Actions secrets。
- 仓库转 **public**（Release 资产必须公开，updater 不带 token）；转公开前已对 447 个曾入库文件与全量
  `git log -p` 做密钥/token/私钥/个人邮箱扫描，结论：无敏感信息。
- 版本 0.2.0 → **0.2.1**（`package.json` / `tauri.conf.json` / `Cargo.toml` + `Cargo.lock` 同步）。

### 发布结果（已实测）

- **Release `v0.2.1` 已存在**：<https://github.com/LeeeeCm/BlockHabit/releases/tag/v0.2.1>（非 draft / 非 prerelease / 即 latest），
  tag → `8ac03c9`。
- 资产：`BlockHabit_0.2.1_x64-setup.exe`（9,300,439 B，sha256 `0dc798f4…`，与 GitHub 记录的 digest 一致）、
  `.exe.sig`（420 B，与 latest.json 的 signature 逐字节相同）、`BlockHabit_0.2.1_x64_en-US.msi`（11,276,288 B）、`latest.json`（1,044 B）。
- `latest.json` 公网可访问（`releases/latest/download/latest.json` HTTP 200），version=0.2.1、url 指向 v0.2.1 资产。
- 签名结构性校验：把 pubkey 与 .sig 解码后比对 minisign key id，均为 `c38f798bd203ed59` —— 签名确实由配置里那把公钥对应的私钥签出。
- CI 绿：`36c5d34`、`fae5a0b`、`8ac03c9` 三次 push 的 CI 均 success（含新增 Format check / Production build）。
- `npm run release:check -- --version 0.2.1 --download` 11/11 通过（含 sha256 与 GitHub digest 比对）。
- 首次 Release 触发在 `Verify updater config` 失败（该步骤未注入 secrets 环境变量），已在 `fae5a0b` 修复后重跑成功。
- 未覆盖：真实「旧版本 → 检查更新 → 安装 → 重启」闭环需真机执行，见 `docs/release/real-device-acceptance.md` §6（T6）。

### 验证

- `npx tsc --noEmit` 0 错；`npm test` **109 文件 / 1133 用例全绿**；`design:check` **73 条**；
  `format:check`、`check:versions`（0.2.1）通过；`cargo test --lib` 6 例通过。
- 新增 `npm run release:check -- --version 0.2.1`（`scripts/check-release.mjs`，9 例单测）：一条命令核对
  Release 存在性、资产齐全、latest.json 公网 200、version 一致、url 指向本 tag、`.sig` 与 signature 逐字节一致、
  安装包可下；`--download` 再加 sha256 与 GitHub digest 比对。发布后实测 **11/11 通过**。
- `npm run tauri build -- --config src-tauri/tauri.release.conf.json`（`VITE_UPDATER_ENABLED=1` +
  签名密钥）成功，产出带 `.sig` 的 NSIS/MSI 安装包（体积见发布报告）。
- 仍未自动完成：T6（自动更新真机流程）与 T7（关键动作前强制结束进程验证）需真机人工执行，
  清单与载荷见 `docs/release/real-device-acceptance.md`。

## 0.2.0 至 0.2.1 的历史开发记录

### 2026-11-12（第十一轮：P3 收尾 / 审核摘要 / 发布链路脚手架）

人类确认「开始做」后，处理第十轮 verifier 的 P3 与发布准备项。**未新增运行时依赖、版本仍 0.2.0、无密钥入库。**

#### P3 收尾（D-20261112-071 approved）

- 移动端（实验态）新增工具类 `.touch-target-mobile`：仅在 ≤640px 断点给装饰模式开关与「检查更新」按钮 44×44 命中区域；桌面尺寸不变；不新增颜色/圆角/阴影。
- 图鉴「可建造但未开始」卡片由「开始建造 · 94 / 94 块」改为「开始建造 · 共 94 块」（新增 `gallery.totalBlocks` zh/en），不再把容量读成进度；进行中/已完成口径不变；测试 +1。
- 装饰会话态与 `updateShowcasePlacement` 仍按基础 footprint 二次校验的限制继续在 D-068/发布报告中如实记录（本轮不改 store 接口）。

#### 58 条 proposed 记录批量审核摘要

- `design/REVIEW-QUEUE.md` §12 新增 58 条 proposed 记录的分组摘要：已实施功能 6 / 已实施工程 40 / 文档·方案·决议 12；每条给出「建议批准」，并标注 D-048 的 F6「暂不接 updater」已被 D-069/C4 取代。**未改动任何记录状态**，仅作为人类批量审批入口。

#### 发布链路脚手架（C4，代码就绪；凭证仍待人类）

- 新增 `.github/workflows/release.yml`：手动触发（workflow_dispatch），跑 tsc/test/design/format/check:versions，校验输入版本与三处构建文件一致、**校验 pubkey/endpoints/私钥 secret 非空**，带 `VITE_UPDATER_ENABLED=1` 与 `TAURI_SIGNING_PRIVATE_KEY` 构建签名包，创建 GitHub Release 并生成/上传 `latest.json`。
- 新增 `src-tauri/tauri.release.conf.json`：发布专用 `createUpdaterArtifacts: true`（本地默认构建不受影响，开发者无需密钥）。
- 新增 `scripts/make-latest-json.mjs`：Tauri updater latest.json 纯数据组装 + 校验（version/https/signature/platform），8 例单测；已纳入 `format:check`。
- 新增 `docs/release/release-runbook.md`：密钥生成/保管、pubkey 与 endpoints 填写、Actions secrets、发布步骤、T6 验收、回滚、私有仓库需公开或 CDN 的明确限制、`on_before_exit` 前置项。
- 实测 `npx tauri build --no-bundle --config src-tauri/tauri.release.conf.json` 成功（配置合并路径正确）。

#### 验证

- 实测：`npx tsc --noEmit` 0 错；`npm test` **105 文件 / 1099 用例全绿**（新增 latest.json 8 例 + 图鉴 1 例）；`design:check` **71 条**；`format:check`、`check:versions` 通过；`build` 426.19KB / gzip 130.33KB；`tauri build --no-bundle --config src-tauri/tauri.release.conf.json` 成功。
- 仍未做：签名私钥/pubkey 实际值、发布端点与 latest.json 托管、CI secrets、Windows 代码签名、`on_before_exit` 存档握手、T6/T7 真机验收。

### 2026-11-11（第十轮：人类批准项落地 —— 自由装饰模式 / 内容包 v3 / 手动检查更新）

人类确认「批准所有内容，继续完成，合并 main」后，本轮把此前 blocked 的三项全部落地：
D-20261111-068（自由装饰模式）与 D-20261111-069（手动检查更新）改为 approved，
新增 approved 记录 D-20261111-070（内容包 v3）。**版本号仍 0.2.0；不 push、不打 tag。**

#### C1 自由装饰模式（D-20261111-068 approved）

- 全落成（`completedBlueprintIds` 覆盖 `blueprintOrder` 全部；数量动态，当前 23）后展台出现「装饰模式」开关（默认关）。
- 会话内 90° 象限旋转：整数格点旋转 + bbox 归一化，宽深互换；旋转前校验不出界/不与其它模型（按其会话旋转）重叠，非法不应用并 toast 还原。
- 「换一组植被」：`drawEcoProps` 增加可选 seed（默认 0 与旧实现逐像素一致），装饰模式下用 mulberry32 在 margin 环带内确定性重排。
- 旋转/植被/选中只存在 React state：**不写存档、不改 settings、不改 schema**；退出装饰或重开复原；jsdom 断言操作前后 `exportData()` 深度相等，浏览器断言 localStorage 逐字节不变。
- 复用 `ShowcasePlacements`/现有模型与视觉令牌；旋转按钮移动端 44×44；四主题 zh/en 截图与 reduced-motion 验证通过。
- 测试：logic/showcase 21、render/showcaseLayout 20、pages/Showcase 6；`rotations={}` 与旧调用完全一致（回归断言）。
- 已知限制：store 侧落位二次校验仍按基础 footprint（旋转仅会话态，不扩大 store 接口），极端拖拽会回弹，无数据损坏。

#### C3 内容包 v3（D-20261111-070 approved，CONTENT_VERSION=3）

- 新增 5 座免费扩展蓝图（追加在既有 18 座之后，既有 18 座几何/顺序/块数/色值零改动，FNV 指纹锁定）：
  街角面包房 bakery 98 / 旧书店 bookshop 104 / 邮政所 postoffice 92 / 消防站 firestation 112 / 水塔 watertower 94，
  合计 500 块；全量 **23 座 / 2485 块**。
- 新 5 座全部复用既有批准 24 色材质调色板（无新 hex），每座 7–8 色 / 4–5 材质家族 / accent ≥ 8%；`generatorsV3.ts` 承载 5 个 make*（`generators.ts` 671 行零改动）。
- `CONTENT_VERSION=3`；新增 `CONTENT_PACK_V3_IDS` 与 `city-life-2` pack；`BASE_PACK_IDS` 同时排除 v2+v3（基础包仍恰 12 座/1385 块）。
- 兼容矩阵随版本升级：旧 v2 档读入升 3、未来 v4 needsUpgrade（raw 不变/同步 0 请求/导入拒绝）、merge 取高不写低；三处白名单与 archive `appContentVersion` 自动跟随。
- 图鉴 23 卡 / 容量 23 / 建造·展台·年鉴·档案·关于页数字全部动态；内容包测试 29 例、独立 `.tmp-c3/data-check.mjs` 141 断言 PASS；浏览器四主题 zh/en 23 卡、新座建造正常、0 page error。

#### C4 手动检查更新 + updater 骨架（D-20261111-069 approved）

- 新增依赖 `@tauri-apps/plugin-updater@2.14.1` / `@tauri-apps/plugin-process@2.4.0` 与 Rust `tauri-plugin-updater` / `tauri-plugin-process`，lib.rs 注册、capabilities 授权、`plugins.updater` 占位（空 pubkey/endpoints，`installMode: passive`，未开 `createUpdaterArtifacts`）。
- 新增 `src/platform/updater.ts`：`isUpdaterEnabled()`（`VITE_UPDATER_ENABLED=1` 且 Tauri 运行时）、`checkForUpdate()` 四态、`installUpdate()`、`discardPendingUpdate()`，插件按需动态 import。
- 设置 → 内容路线新增「版本与更新」行：idle/checking/已是最新/发现新版本/失败；**默认构建安全禁用并如实说明「发布链路尚未启用」**；只有用户点击才联网；取消只忽略迟到结果（插件无 abort API，不误报失败）。
- 单测 19 例（updater 10 + AboutPanel 9）含「默认构建不 import 插件/不发请求」；`npm run tauri build -- --no-bundle` 成功（Rust 2m17s）。
- **仍 blocked（需人类提供）**：签名密钥生成与保管、发布端点 URL、`latest.json` 托管、CI release secrets、`createUpdaterArtifacts` 开启、Windows Authenticode（可选）、启用前 Rust `on_before_exit` 存档握手；keyring 仍为设计+迁移方案（未接依赖、未改存储格式）。

#### 文档与验证

- README：23 座 / 2485 块、contentVersion=3、自由装饰模式、版本与更新说明；SURFACES：展台装饰模式、图鉴动态卡数、设置页「版本与更新」行。
- docs/release：内容包 v3 评估更新为已实施；自动更新评估更新实施状态与 blocked 清单；真机验收清单补 T7 装饰模式与更新项。
- 设计记录：D-068/D-069 approved + 履历、新增 D-070 approved；台账 70 条通过。
- Lead 门禁：`npx tsc --noEmit` 0 错；`npm test` **104 文件 / 1090 用例全绿**；`npm run design:check` **70 条记录通过**；`npm run format:check`、`npm run check:versions` 通过；`npm run build` 成功（主入口 426.10KB / gzip 130.28KB，新增内容与更新入口 +11.5KB raw/+2.8KB gzip，无新运行时依赖除已批准的 updater/process）。
- 第十轮独立 verifier：**PASS**（P0=0；P1=1 设计台账未提交 → 随第十轮 docs 提交消除；P2=2 已修复：更新失败详情脱敏可复制 / 内联 lang 三元改映射表；P3=6 记录为已知限制，见发布报告 §6）。verifier 亲测 tsc 0、104/1090、design 70、build 425.82/130.22、tauri build exit 0、内容包独立脚本 23/2485 + 旧 18 座 0 mismatch、浏览器四主题/移动端/装饰/更新禁用态 0 page error。
- `npm run tauri build -- --no-bundle` 成功（含 updater/process 插件）。
- 已以 `--no-ff` 将 `chore/release-prep` 合并到 `main`（merge commit 8f85837，不 push、不打 tag）；随后 `4a4dfcb` 增加 `.gitattributes` 统一文本 LF，修复 Windows 检出 CRLF 导致 `design:check`/Prettier 在 main 工作区失败的问题。

### 2026-11-11（第九轮补充：C4 零依赖项 + C3 内容包脚手架 + D-069）

在第九轮发布候选基础上，继续推进「依赖与人类决策之前就能做」的零依赖收尾。**未新增依赖、未生产内容、未改视觉语言/存储格式/版本号。**

#### C4 自动更新/签名/keyring（零依赖部分，2a87fb1）

- 新增 `scripts/check-versions.mjs`：校验 package.json / tauri.conf.json / Cargo.toml `[package].version` 三处一致（`--json` 可机读），`npm run check:versions` 已接入 CI（Version consistency 步骤）；`scripts/check-versions.test.mjs` 6 例覆盖一致/不一致/缺失/Cargo 解析边界。**未生成签名密钥、未改发布链路。**
- 新增设计记录 **D-20261111-069（proposed）**「手动检查更新入口」：版本与更新行、idle/checking/up-to-date/available/error 状态机、无自动检查/无静默下载、未启用发布链路时诚实禁用；依赖/签名/端点获批后再实现，本轮不写实现代码。
- keyring 维持「rememberPassword 不落盘（B1 已实现）；OS keychain 需人类批准 Rust 依赖」。

#### C3 下一批内容包脚手架（2f30844）

- 新增 `src/logic/blueprints/contentPackKit.ts`：`validateContentPackDraft`（id 唯一、version=nextContentVersion、蓝图必须追加、座数 4–6、每座 80–120 块、整包 400–600 块，规则可覆盖）、`planAppendedOrder` / `packBlockCount` / `existingPackBlueprintIds` / `nextContentVersion`；纯函数、可注入合成注册表。
- `contentPackKit.test.ts` 12 例（含真实注册表 18 座/1985 块断言）。**未生产任何建筑数据、未改 generators.ts、未改 CONTENT_VERSION**；内容主题/规模仍待人类确认。

#### 验证（2026-11-11 续作）

- `npx tsc --noEmit` 0 错；`npm test` **102 文件 / 1008 用例全绿**（新增 2 个测试文件 18 例）；`npm run design:check` **69 条记录通过**（新增 D-069）；`npm run format:check`、`npm run check:versions` 通过；`npm run build` 成功（主入口仍 414.61KB / gzip 127.44KB——脚手架未被运行路径引用）。
- 独立 verifier 结论（前 20 条提交）仍适用；上述续作改动为纯增量、不触碰运行路径，门禁已复跑。
- 仍 blocked：C1（D-068 待审核）、C4 依赖/签名/端点/密钥、C3 内容主题与规模确认、C6 真机验收。

### 2026-11-11（第九轮：Git 整理 + B 类技术收尾 + C 类发布增强 → 发布候选）

本轮按用户目标做三件事：先把历轮未提交成果整理成可回滚的 Git 基线（任务 A），再完成 B1–B6
技术收尾，最后完成 C1–C6 产品/发布增强。**不改版本号、不新增依赖、不 push、不打 tag。**

#### Git 整理（任务 A）

- 在 `main` 之上新建分支 `chore/release-prep`，把工作区约 200 项改动按主题拆成 8 条基线提交：
  工程配置与设计台账 / 0.2.0 基线 / 第四轮打开动机 / Wave 1 / Wave 2 / B1 内容包 / 18 座配色 /
  CHANGELOG。跨轮次共享文件（App.tsx、SettingsDialog、i18n、storage/sync 等）无法按轮次重建
  中间态，已在对应 commit body 说明并合并提交。
- 不提交 `.tmp*`、`dist/`、`src-tauri/target/`、`node_modules`、个人截图产物；每条提交跑
  `tsc` 门禁，基线整体跑全量测试与 `design:check`；最终工作区干净（仅忽略项）。共 20 条提交
  （8 基线 + 12 收尾），未 push、未打 tag。中间提交是按主题切片的工作区快照，跨轮次共享文件
  无法重建独立中间态，**单条中间提交不保证单独可编译**（已在各 commit body 说明）；回滚方式为
  按序列反向 revert 或以分支整体回退。

#### B 类技术收尾

- **B1 A3 WebDAV**：分步自检可取消（AbortController；取消后不再发起后续阶段、仍尽力 DELETE 已创建
  的临时文件，结果区分「已取消 / 取消但清理失败」）；`rememberPassword` 开关（关闭时
  localStorage 绝不写密码、读取旧配置丢弃遗留密码，会话内存内继续可用）；密码 DOM 缓解（已保存
  密码不回填 `input.value`，placeholder 提示留空继续使用，`autoComplete=new-password`）；服务商
  切换统一单一 handler。新增 diagnose 取消 4 例、配置落盘 5 例、面板 4 例。
- **B2 A2 年鉴**：抽出 `src/render/modelStage.ts`（画报/相纸/图鉴/年鉴共用 measure+fit+painter）；
  重构前 25 张 canvas PNG sha256 全等、RGBA 逐像素 diff=0；复制 PNG 失败自动降级下载
  （`copied|downloaded|failed` 三态 + toast）；modelStage 20 例、yearbookCanvas 20 例。
- **B3 A4 档案包**：SettingsDialog 1314 → 740 行（<800），WebDAV 与档案/备份/诊断 UI 抽为
  `WebdavPanel` / `ArchiveDataPanel`（useSync 生命周期不变）；档案 manifest 语义澄清为
  `archiveFormatVersion`（格式版本=1）+ `appContentVersion`（=当前 CONTENT_VERSION），旧
  manifest 的 `contentVersion` 兼容读取；`parseArchiveManifest` 7 例；manifest 再拆
  `archiveManifest.ts`，收尾再把字节/压缩层拆到 `archiveZip.ts`：最终 archive.ts 587 行 /
  archiveManifest.ts 212 行 / archiveZip.ts 263 行（Node 行口径，均 <800）。
- **B4 B2 专注**：今日页新增专注入口条（有可开始的专注习惯且无会话时出现，移动端 ≥48px）；
  多会话展示规则（ready 优先→到点时间含延长→startedAt→id；「另有 N 个专注」副行，确认后自动
  切下一会话）；通知计划/托盘相位抽纯函数（先 `markNotified` 落盘再通知、tooltip 可单测）；
  修「延长后今日页提前待确认」并补 4 例 fake-timers 回归。
- **B5 B3 建筑档案**：移动端接 BottomSheet（嵌套拍立得 z-index 分层、Esc 逐层关闭）；档案舞台
  `data-testid="archive-stage"`；拍立得落成日改为 `completionDateOfBuilds`（=max(placedAt)
  本地日期，与 D-065 同口径；无有效日期显示「不可考」，修掉原来的 UTC+今天错误）；100+ 块
  性能实测（打开 40–45ms、切换 p95 ≤10.7ms、滚动 0 超帧、PNG 15–17ms）。
- **B6 工程卫生**：vitest 排除 `**/.tmp-*/**`（`npm test` 只跑源码测试）；`.prettierignore`
  忽略 `.tmp*`；`format:check` 通过；修正 ShowcaseScene / generators.ts 过期块数注释。

#### C 类产品/发布增强

- **C2 内容路线/关于**：设置页新增「内容路线」分组（默认折叠）——动态展示 18 座 / 1985 块 /
  contentVersion 2、年度免费扩建节奏、跨设备升级说明、本地优先承诺；zh/en 齐全，不写死未来
  内容包日期。新增 AboutPanel 3 例。
- **C1 自由装饰模式**：新增设计记录 **D-20261111-068（proposed，reviewer=pending）**，按最小方案
  设计（全落成后展台解锁，复用 ShowcasePlacements/现有模型自由摆位 + 90° 旋转 + 微生态，不新增
  持久化字段、不做沙盒经济）。**按 AGENTS.md 新机制需人类确认，本轮明确暂停、不写实现代码。**
- **C4 自动更新/签名/keyring**：`docs/release/updater-and-keyring-assessment.md` —— 现状事实、
  Tauri updater 机制与签名密钥/发布端点分步方案、更正「updater 签名 ≠ Windows 代码签名」口径、
  keyring 迁移/回滚方案；需人类批准的依赖/密钥/端点/证书均标 blocked，**未装依赖、未生成密钥、
  未改存储格式**。
- **C3 下一批内容包**：`docs/release/content-pack-v3-assessment.md` —— 不生产内容、不改
  CONTENT_VERSION；给出 5 座/约 500 块/每年一批建议、脚手架改动点（含 BASE_PACK_IDS 推导坑）、
  发布门禁与兼容矩阵；主题/规模等待人类确认。
- **C5 性能基线复测**：首屏 FCP 148–168ms（基线 144ms，+3%~17% 噪声；gzip 主包 +2.4KB）、
  切页 5.9–10.8ms（0 chunk/0 long task）、建造 190 块 p95 3.6–3.8ms（0 超帧）、展台拖拽
  p95 4.0ms、图鉴 18 缩略图首开 40.2ms、展台 18 座 p95 3.7ms、年鉴打开 60.5ms/PNG 导出 49.6ms；
  全部在帧预算内，无功能性回退（详见 `.tmp-c5/report.md`，不提交产物）。
- **C6 真机验收清单**：`docs/release/real-device-acceptance.md` —— 多屏/HiDPI/拖拽双击、A4 真实
  落盘/reveal、A3 真实 Nextcloud/坚果云/群晖、B2 真实 25 分钟+系统通知+托盘、B3 100 块时间线；
  每项列「操作步骤 + 期望结果 + 本机自动化证据」，真机项交人类执行。

#### 验证

- Lead 门禁：`npx tsc --noEmit` 0 错；`npm test` **100 文件 / 990 用例全绿**（全部源码测试；
  2 个历史 `.tmp-verify-a2` 验证脚本已移出匹配范围）；`npm run design:check` **68 条记录通过**
  （含 D-068 proposed）；`npm run format:check` 通过；`npm run build` 成功。
- 构建：主入口 414.61KB（gzip 127.44KB，较上轮 405.40/125.08 +1.9%，来自设置面板拆分与内容路线
  UI，无新依赖）；MiniDeskToy 懒加载 13.45KB（gzip 3.48KB）；CSS 252.17KB（gzip 108.68KB）。
- `npm run tauri build -- --no-bundle` 成功（release exe，Rust 编译 1m36s）。
- B/C 期间浏览器验证：四主题 × zh/en（设置各面板、今日专注入口、摆件三档、档案卡移动端、
  年鉴/拍立得日期）、0 console error；证据在各 `.tmp-b*/shots`。
- 独立 verifier 验证（本轮收尾）：**PASS，P0=0 / P1=0，P2=2 已处置，P3=3 已修正/记录**。verifier
  亲自复跑门禁（100 文件 / 990 用例、68 条记录、tsc 0、format 通过、构建 414.61/127.44）与浏览器
  核验（seed 密码后 input.value 为空且 DOM 无密码、rememberPassword=不记住后 localStorage 无密码、
  今日专注入口四主题、移动端档案 BottomSheet + 嵌套拍立得 Esc 分层、拍立得落成日=max(placedAt)、
  0 console error），并核对 Git/记录卫生（无 tag/remote/stash、版本未变、ls-tree 无禁止路径、6 条
  旧记录仅追加履历、D-068 proposed 已登记）。P2-2 行数口径已处置（见 B3 条目）；P2-1「单条中间
  提交不可编译」为跨轮次主题切片的已知限制（见任务 A 说明），不阻断 HEAD，回滚按序列反向 revert。
  报告 `.tmp-verify-final/report.md`（不提交产物）。

### 2026-11-11（第八轮：18 座蓝图逐座色彩设计）

本轮按人类要求「每一个蓝图都要有颜色设计」，建立材质调色板并逐座检查 18 个模型；不改几何/块数/顺序，不新增色相。

#### 色彩系统（D-20261111-067）

- 固定材质调色板：石/浅/木土/暖光/冷光/生命/信号七族，全部复用仓库既有 hex；每座在 `palette.ts` 声明角色→色值，`palette.test` 验证角色实际出现、≥3 色、跨 ≥2 家族、非中性 accent 占比 ≥ 8%（按座微调）。 *D-20261111-067*
- 6 座灰阶模型补齐材质色：灯塔白塔/红条/蓝灯室、工厂红砖/石烟囱/暖窗、方尖碑沙岩/黄铜顶、金字塔双层沙岩/金尖、机甲分件红胸甲/蓝眼/红天线、城堡灰石/红陶塔顶/暖窗。 *D-20261111-067*
- 扩展 6 座强化识别：树屋绿树冠+露台花池、温室红陶基座/顶脊+绿植槽、钟楼红陶尖顶+黄铜钟、石桥木桥面+黄铜灯、天文台铜绿穹顶、图书馆红砖墙+暖窗+黄铜门灯。 *D-20261111-067*
- 逐座 contact sheet（18 座大图）检查、四主题与 zh/en 渲染回归；基础 12 座几何/块数/顺序与 git HEAD 逐块一致，仅颜色变化；扩展包块数 treehouse 119 / bridge 101，全量 18 座 1985 块。 *D-20261111-067*

#### 验证

- Lead 门禁：`npx tsc --noEmit` 0 错；`npm test` 94 文件 / 913 用例全绿；`npm run design:check` 67 条通过；`npm run tauri build -- --no-bundle` 成功（release exe 1m40s）。
- 构建：主入口 405.40KB（gzip 125.08KB），MiniDeskToy 懒加载 12.80KB（gzip 3.40KB）；CSS 252.17KB（gzip 108.68KB）。
- 独立验证（verifier / `task-25`）：**PASS，P0/P1/P2=0**；18 座 palette 13/13、旧 12 座与 HEAD 逐块几何一致、新 6 座 1985 总数、contact sheet 逐座可辨识、图鉴四主题 zh/en 与建造/展台/档案渲染正常、0 console error；P3 为口径/环境边界（ART 已校正 accent 口径、记录已补实际最小 9.5%、火箭红翼例外、Tauri 真机未测）。报告 `.tmp-verify-color/report.md`。
### 2026-11-10（第七轮：B1 技术前置 — 内容版本门 + 兼容矩阵）

本轮只做 B1 的数据安全前置，不生产内容、不改定价；避免旧客户端/同步在未知蓝图出现时静默丢数据。

#### 内容版本门

- 新增 `src/logic/blueprints/manifest.ts`：`CONTENT_VERSION=1`、base 内容包清单（与 `blueprintOrder` 一致）、版本归一化与「未来版本」判断。 *D-20261110-063*
- `AppState.contentVersion` 为可选字段，独立于 `schemaVersion`：缺省视为 1；追加内容包时只 +1，不升 schemaVersion。 *D-20261110-063*
- 读取门禁在 sanitize **之前**：本地加载遇到更高内容版本 → `needsUpgrade`（挂起持久化、提示升级，未知 blueprint 不清洗不落盘）；导入/远程同步同样拒绝，不覆盖远端。 *D-20261110-063*
- 三处存档白名单接通 `contentVersion`（持久化 / 导出 / 同步），复用唯一 `serializeState`；`mergeAppState` 取双方较高值，避免旧端把内容版本写低。 *D-20261110-063*

#### 扩展内容包（B1 本体）

- 新增 6 座免费扩展蓝图（追加在基础 12 座之后，不改既有建筑数据）：林间树屋 115 / 玻璃温室 83 / 钟楼 99 / 石拱桥 99 / 山顶天文台 90 / 旧图书馆 108，共 594 块；全量 18 座 1979 块（后续色彩阶段 treehouse +4、bridge +2，最终 600 / 1985）。 *D-20261110-063*
- `CONTENT_VERSION` 升 2，manifest 增加 v2 内容包清单；图鉴/建造/容量/展台/年鉴/建筑档案全部沿用动态总数（18），旧 12 座顺序与块数零改动。 *D-20261110-063*
- 图鉴锁定态改为灰阶剪影（只用 `--ink` 透明度派生，忽略建筑自定义色），名字与「待解锁」保持可读；完成 12 座后自动解锁新包第一座，其余按顺序。 *D-20261110-063*
- 新增内容测试 16 例：两包版本/并集顺序、基础 12 座零改动、v2 每座 40–120 块、坐标唯一、无完全悬空、装饰上限、解锁顺序；总计 93 文件 / 904 用例全绿。 *D-20261110-063*

#### 验证

- 新增兼容矩阵测试：旧档补写版本、未来档 needsUpgrade + 原存档字节不变、导入拒绝、双端同步 PUT=0、merge max、内容 manifest 与 18 座蓝图一致性。
- Lead 门禁：`npx tsc --noEmit` 0 错；`npm test` 93 文件 / 905 用例全绿；`npm run design:check` 66 条通过；`npm run tauri build -- --no-bundle` 成功（release exe 1m06s）。
- 构建：主入口 403.84KB（gzip 124.79KB），MiniDeskToy 懒加载 12.80KB（gzip 3.40KB）；CSS 252.17KB（gzip 108.68KB）。
- 独立验证（verifier / `task-21`）：**PASS，P0/P1/P2=0**；旧 12 座逐块与 HEAD 一致、新 6 座 594 块、18 卡/容量/展台/年鉴/B3 全动态、旧档补写 2、未来 v3 needsUpgrade/raw 不变/同步 PUT=0。修复其 P3①「显式 contentVersion=1 保存后仍写 1」→ 读档/保存统一升到当前版本。
- 聚焦复验（`task-22`）：**PASS，P0/P1/P2=0**；显式 v1 读档→2、保存/导出/导入均 2、无字段旧档→2、未来 v3 仍 needsUpgrade+raw 逐字节不变+同步 0 请求；merge 双端显式旧版本也至少写当前版本；报告 `.tmp-verify-b1-fix/report.md`。
- 独立验证（verifier / `task-18`）：**PASS，P0/P1/P2=0**；浏览器 14/14（future contentVersion 本地加载 needsUpgrade 且 raw 逐字节不变、sanitize 前拦截、同步 PUT=0、旧档补写 1、merge max、manifest 与 blueprintOrder 一致），3 个 P3 为文档/环境边界。报告 `.tmp-verify-b1/report.md`。
### 2026-11-10（第六轮：Wave 2 — 数据主权 / 编年史 / 专注陪伴）

本轮实现 Wave 2 三项（D-062 / D-065 / D-064），仍在既有定位与视觉语言内，不新增字段与依赖；记录保持 `proposed`，待人工审核。

#### 数据主权（A4）

- 设置 → 数据安全新增「完整档案包」：生成 README + manifest + 数据 JSON + checksums + 已落成建筑透明 PNG（640×640），桌面写入 `appDataDir/exports/…`（tmp→rename、失败清理、同名 -2、revealItemInDir 打开）；浏览器下载单 ZIP（无依赖 STORE+CRC32，DEFLATE 可选降级）。 *D-20261110-062*
- 档案内 `state.json` 必须经 `prepareImport` round-trip、manifest/checksums/文件三者一致、全包不含 WebDAV 凭据；导出有进度/取消/并发闸。 *D-20261110-062*

#### 编年史（B3）

- 图鉴已落成建筑新增「档案」入口：落成日 = `max(placedAt)`、第 N 座按落成时间、耗时天数、投入最多习惯（`fromHabitId`）、全勤/奖励块、关键块时间线（首/25/50/75/末，可展开当天随笔与心境）、铭言内联编辑、拍立得与保存档案卡 PNG（1280×1760）。 *D-20261110-065*
- 零新字段、旧档缺失日期显示「不可考」；保留图鉴原「点卡片=选择蓝图」交互，零回归。 *D-20261110-065*

#### 专注陪伴（B2）

- 专注会话持久化到设备本地 `blockhabit.focusSessions.v1`（绝对时间，重开恢复 ready）；摆件三档专注面板：倒计时 + 静态环形 + [确认落块] / [再等 5 分钟]（最多 2 次）/ [放弃]（二次确认）。 *D-20261110-064*
- 到点仅进 ready，确认才 `checkIn(actualMinutes)`；`notifiedAt` 先落盘再通知，重启不重复；托盘 tooltip 仅相位变化更新；无监控/阻断/自动完成。 *D-20261110-064*
- 今日页与摆件延长同步：`HabitRow` 用有效 `session.targetMs` 判断 running/ended。

#### 验证

- Lead 门禁：`npx tsc --noEmit` 0 错；`npm test` 89 文件 / 841 用例全绿；`npm run design:check` 66 条通过；`npm run tauri build -- --no-bundle` 成功（release exe 1m50s）。
- 构建：主入口 399.78KB（gzip 123.78KB），MiniDeskToy 懒加载 12.80KB（gzip 3.40KB）；CSS 252.17KB（gzip 108.68KB）；Tauri release exe 构建通过。
- 独立验证（verifier，`task-17`）：**PASS，P0/P1/P2=0**；A4 浏览器 ZIP 8/8 校验（CRC/manifest/checksums/sha256、state round-trip 214 builds、透明 640×640 RGBA、无密码）、B3 浏览器 9/9（落成日/ordinal 不依赖数组顺序/关键块 5 锚点/PNG 1280×1760/嵌套 Esc）、B2 逻辑与摆件状态（ready 不自动完成/确认落卡/放弃无打卡/延长同步）。剩余 6 项 P3 为记录 files 偏差（已校正）与桌面真机/长时计时/性能环境限制。报告 `.tmp-verify-wave2/report.md`。
### 2026-11-10（第五轮：把差异化做出来 — 摆件三档 / 落成年鉴 / WebDAV 自检）

本轮实现 Wave 0 既有缺陷修复与 Wave 1 三条创新项（D-059 / D-060 / D-061），设计记录仍为 `proposed`，待人工审核。

#### 桌面存在感（A1）

- 迷你摆件三档：口袋 220×150（3D + 进度 + 1 个快捷打卡）、标准 280×400（默认，3D + 3 个快捷打卡）、展台 420×560（3D + 今日清单）；双击标题展开主窗，关闭 = 先恢复主窗再收托盘。 *D-20261110-059*
- 置顶改为设置项（默认**关**），设置页可选尺寸与置顶；进入摆件前显式 `setMinSize` 再 `setSize`，退出恢复主窗尺寸/位置并把最小尺寸还原为 900×600；位置存设备本地 `blockhabit.windowLayout.v1`，按当前显示器工作区钳制；新增 capability `set-min-size` / `set-position`。 *D-20261110-059*
- 摆件头部按钮命中区统一 32px；浏览器预览按预设尺寸居中模拟三档视觉，Tauri 下铺满真实窗口。 *D-20261110-059*

#### 长期故事（A2）

- 落成年鉴：统计页「年鉴」入口，按年生成竖版 720×1200@2x 画布（总览 7 项、12 个月热图、建筑年表、时间形状、当年一句），年份切换、保存/复制 PNG、导出可独立阅读的 Markdown；空年份诚实空态；完全本地生成、零新字段、排除墓碑。 *D-20261110-060*

#### 数据主权（A3）

- WebDAV 服务商预设：Nextcloud / 坚果云 / 群晖 / 通用，按用户名重建 DAV 端点；应用专用密码提示；「测试连接」为独立分步自检（地址 → 连接 → 认证 → 读写 → 清理），临时文件 PUT→GET→DELETE，失败后指出阶段与建议（401 点名应用密码、证书/目录/目录不存在等），写路径不触发同步合并；结果全量脱敏，可复制错误详情；浏览器预览明确提示需在桌面端运行。 *D-20261110-061*

#### Wave 0 既有缺陷修复

- 抽出唯一存档字段白名单 `src/store/serializeState.ts`，持久化、导出、WebDAV 推送共用：修复 `repairBrickMonth` 未进持久化/同步导致的「重启重复发月度修复砖额度」。
- `openDataDir()` 改用 `revealItemInDir`（`opener:default` 内），避免未授权 `openPath` 导致的静默失败；对应测试更新。
- zh/en CORS 文案改为「桌面端已走原生 HTTP；浏览器预览受跨域限制」，不再声称直连通道开发中。

#### 验证

- Lead 门禁：`npx tsc --noEmit` 0 错；`npm test` 86 文件 / 764 用例全绿（源码自带 84/744，另含 `.tmp-verify-*` 独立验证 20 例）；`npm run design:check` 66 条通过；`npm run tauri build -- --no-bundle` 成功。
- 独立验证（verifier / guide-impl）：A2 PASS（P0/P1=0，2 个 P2 已修）；Wave 1 有条件通过（P0/P1=0，2 个 P2 已修，A3 剩余 P3 记录为 follow-up）；Wave 0 3/3 PASS。
- 构建：主入口 354.35KB（gzip 108.60KB），MiniDeskToy 懒加载 5.17KB（gzip 1.85KB）；CSS 252.17KB（gzip 108.68KB）；Tauri release exe 构建通过。
- 浏览器实测截图：摆件三档/暗色 `.tmp-a1/`；年鉴 light/dark/oat/fog × zh、en、2025、空态 `.tmp-a2/`；WebDAV 预设/回填/浏览器提示 `.tmp-a3/`。
### 2026-11-10（第四轮：让用户愿意每天打开的桌面习惯应用）

本轮在「定位与美术风格不变」前提下，补上打开动机、可发现性与启动流畅度，并产出竞品与差异化策略。设计记录：D-20261110-052 … -058（均待人工审核）。

#### 打开动机（F 批续）

- 今日简报：问候语 + 今日完成/剩余 + 当前蓝图还差多少块落成；「开始第一个」直接滚动定位第一件未完成习惯并脉冲高亮。 *D-20261110-052*
- 首启空态新增 5 个一键模板（喝水 / 阅读 / 走动 / 早睡 / 记账），点一下创建每日瞬时习惯；完整表单仍保留。 *D-20261110-053*
- 晚间收尾提醒：首次打卡后一次性询问是否每天 21:00 提醒；默认关，设置页可改时间；全局提醒关闭时不触发，每天最多一次，只陈述「还有 N 件没落块」；系统通知权限在用户点「开启」的当下申请。 *D-20261110-055*
- 简报 CTA 在分类筛选下只指向当前可见的第一件未完成习惯（筛选内没有未完成则隐藏按钮），不会出现点了没反应；`prefers-reduced-motion` 下滚动为瞬时。 *D-20261110-052*
- endgame：全部蓝图落成后简报不再回绕提示「下一座」（已建成蓝图会被跳过）。 *D-20261110-052*

#### 可发现性

- 建造 / 展台 / 统计首次进入各给一条可关闭的用法提示（滚轮缩放与拖拽、点击建筑看相纸、热图灰阶含义），设置页「实验室 → 页面提示 → 重看页面提示」可重新出现；tab 按钮补 1–4 快捷键提示。 *D-20261110-054*

#### 启动与流畅

- 水合门：读档完成前不再渲染首启空态，消除「空态一闪 → 真实习惯」。页面懒加载经实测（首切 ~300ms 的 Suspense 延迟提交空白，见 `.tmp-perf/report.md`）后回退为静态 import，切页恢复即时；仅迷你摆件保留懒加载（3.4KB，不再拖累首屏）。 *D-20261110-056*
- 渲染性能实测：建造 190 块入场级联 P95 3.4ms、>16.7ms 帧 0、long task 0；静止时零重绘；展台拖拽单次 pointermove 0.43ms；prod 冷加载 FCP 144ms；DPR 上限 2 生效。结论：**基线达标，不改渲染层**（报告与 24 张像素零差异证据：`.tmp-perf/report.md`）。 *D-20261110-057*

#### 产品策略

- 竞品与差异化文档：15 个应用横向对比、34 条来源、10 条差异化建议（现在就能做 / 需要设计轮 / 明确不做）。 *D-20261110-058*

#### 验证

- 独立验证结论：0 个 P0/P1/P2 缺陷，7 项 P3 全部收敛；功能主路径、四主题 × 双语、600×700、reduced-motion、键盘、水合门、生产 preview 全过；24 张渲染基线截图逐像素 0 差异（22,118,400 px）；最终产物首次切页 11.5 / 9.7 / 23.2ms（二次 5.4/3.9/14.1ms），主 chunk 309.14KB（gzip 94.86KB），212 文件 / 5.45MB。报告 `.tmp-verify-round/report.md`。 *D-20261110-056 / -057*

## [0.2.0] — 2026-11-10

本轮是「定位与美术风格不变」前提下的系统优化，分六批推进；完整清单见
`docs/superpowers/specs/2026-11-10-blockhabit-optimization-plan.md`。

### 数据安全（A 批）

- 读档失败不再被当成「没有存档」而用空态覆盖真实存档；存档来自更高版本时挂起持久化。
- 保存串行化 + 唯一临时文件名，去掉「rename 失败就直接覆盖主档」的非原子回退。
- 存档损坏时原文备份为 `.corrupt-backup` 并明确提示；导入支持 v1 旧档迁移。
- 撤销打卡改为「与事实重建对比」，只移除真正不再满足条件的积木；删除习惯级联清理提醒与缓存。
- 蓝图容量钳制（12 座 × 蓝图块数）与修复积木「不早于习惯创建日」的下界。
- OS 关机 / 注销也走「前端 flush → 确认 → 退出」握手；迷你悬浮件关闭时先恢复窗口尺寸。 *D-20261110-019*

### 奖励回路（B 批）

- 连击里程碑（每满 7 天）掉落的积木渲染为点缀色 bonus 块，并补齐存档/合并/画报全链路。 *D-20261110-007*
- 步进型习惯的「达标 → 减档 → 再加回」不再重复产出积木。 *D-20261110-008*
- 修复积木改为宽口径：每月 2 块 + 连击每满 30 天奖励 1 块，上限 4 块，补签窗口 30 天。 *D-20261110-027*
- 统计页热图回归「灰阶点亮、全完成日满亮」（绿/蓝是第二套色相，与 A1「唯一点缀色」相抵）；绿色只保留给进度条。 *D-20261110-035*
- 全勤领取不再「无条件庆祝」：失败给具体原因，成功才播庆祝音，连击里程碑额外标注。 *D-20261110-035*

### 无障碍与视觉（C 批）

- 焦点环统一为 `--ink` 2px 外环；对话框补齐可访问名称；热图改为 roving tabindex + 方向键导航。
- 新建习惯弹窗「有未保存改动」时先确认再关闭。
- 彩色填充上的文字改用对比度令牌：6 处从 1.85–2.54:1 提升到 4.52–10.68:1（WCAG AA）。 *D-20261110-018*
- 暗色主题夜间环境光加对比度地板，积木不再与背景融为一体。 *D-20261110-017*

### 视觉纪律（D 批）

- 动效令牌收口：17 个时长字面值 + 7 种缓动 → 7 档时长 + 4 档缓动，裸值由测试拦截。 *D-20261110-026*
- 字号阶梯收口：20 档 → 8 档语义令牌（11/12/13/14/16/18/20/24），裸字号由测试拦截。 *D-20261110-028*
- 设置面板改为可折叠分组，3.6 屏 → 2.7 屏，首屏只留外观与提醒。 *D-20261110-029*
- 建造页取景改为「按已放置积木」，开荒期模型放大 1.5×。 *D-20261110-015*
- 界面内 emoji 清零；背景模糊收敛为单一令牌。 *D-20261110-025*
- 清理死 i18n 键、死 CSS、蓝图名双源等历史残留。 *D-20261110-021*
- 瞬时提示统一走 `useTransient`：修掉「连续两次提示时，第二次被第一次的计时器提前清掉」，并保证卸载后计时器归零。 *D-20261110-036*

### 体积与性能（E 批）

- 字体瘦身：移除从未被加载的 MiSans 两档字重与 Rubik 四个无用子集，安装包 **11.47 MB → 7.22 MB**（−37%），五个界面逐像素零回归。 *D-20261110-014*
  > 后续 F4 接入原生 HTTP（WebDAV 绕开 CORS）使安装包回升到 **8.53 MB / MSI 10.13 MB**，相对基线仍为 −25% / −18%；见 *D-20261110-048*。
- 展台热路径零分配化：离屏底座复用、命中检测缓存、偏移积木预计算（pointermove −23%）。 *D-20261110-016*
- 精灵缓存升级为 LRU + 24MB 字节预算，高分屏不再无上限增长。 *D-20261110-020*
- 等距渲染按职责拆为 geometry / color / cube / ground 四模块，`iso.ts` 变为 14 行 barrel；`ui.css`（1218 行）拆为 5 个按序入口（四页逐像素 0 差异）。 *D-20261110-032* / *D-20261110-033* / *D-20261110-034*
- 两个 900 行级场景组件拆分：`BuildScene` 906→786、`ShowcaseScene` 890→796（动画时间线 / 取景数学 / 读砖气泡 / 纯几何派生），两页均逐像素 0 差异。 *D-20261110-044* / *D-20261110-045*
- 生产构建分包：react / tauri / state 独立 chunk，主 chunk **497 kB → 289 kB**，消除 500 kB 告警。 *D-20261110-040*

### 产品化（F 批）

- 首启三步引导 + 第一块积木的专属说明；新建习惯表单把选填项折叠，首屏只剩 4 个控件。 *D-20261110-023* / *D-20261110-031*
- 全蓝图落成后不再静默：建造页给常驻完成态说明，今日页打卡时明确「已无新积木可掉」；无掉块的三类原因抽为纯逻辑并可单测。 *D-20261110-038* / *D-20261110-041*
- 数据主权：设置页可见备份列表、一键恢复、打开数据目录。 *D-20261110-022*
- WebDAV 跨域失败不再误报为「网络错误」，给出可执行的替代方案。 *D-20261110-024*
- 本地诊断包导出（崩溃日志 + 数据体量 + 帧率采样），纯本地不上传；提醒开启但未自启时给出提示。 *D-20261110-030*
- README 校准：修正与实现不符的表述，新增「已知限制」章节。 *D-20261110-024*
- CI：GitHub Actions 跑 `tsc --noEmit` + `npm test` + `npm run design:check`。 *D-20261110-012*

### 工程质量

- 设计中枢：`AGENTS.md` + `design/`（唯一入口）+ 追加式设计台账 + `npm run design:check` 校验；46 条实施记录可逐条追溯。
- 测试规模 **72 文件 / 604 用例**；本轮新增覆盖：积木投影与蓝图注册表、渲染数学（几何/颜色）、场景动画与取景、展台纯几何、瞬时提示。
- 测试抓到并修掉的真实缺陷：`floorContrast` 在极暗前景/背景组合下达不到契约对比度（32 → 64 步）。 *D-20261110-043*
- 端到端验证：`npm run tauri build` 通过（F4 后 NSIS 8.53 MB / MSI 10.13 MB，差异原因见 D-20261110-048）；生产包实测建造页 canvas 采样与 dev 环境一致。 *D-20261110-039* / *D-20261110-046*
- 审核入口：`design/REVIEW-QUEUE.md`（46 条记录按审核成本分组，含待决事项清单）。

## 历史版本

0.2.0 之前的版本没有单独的 CHANGELOG；实现与设计沿革可查：

- `docs/superpowers/specs/2026-08-22-blockhabit-design.md`（原始规格）
- `docs/superpowers/specs/2026-08-23-block-rendering-design.md`（积木立体渲染）
- `docs/superpowers/specs/2026-09-30-blockhabit-optimization-design.md`（上一轮优化）
- `docs/superpowers/specs/2026-10-03-blockhabit-ux-review-fixes.md`（体验评审修复）
