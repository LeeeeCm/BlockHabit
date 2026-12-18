# G-004 · T-087 逐项证据与设计取舍（2026-12-14）

从 [T-081 盘点](goal-G-004-design-audit.md) 的原始来源与行号继续核查。日期以本地时间计。保留早期计划未勾标记、设计原文和全部人工状态。40 条提案按委托选择实现方向，仍为 proposed。维护者已批的 D-20261213-001 至 008 和 D-20261214-001 不变。

离线报告与附件在 `F:\PROJECT001\BlockHabit\.tmp-g004-t086`。report.html 可直接打开，分类选择「记录验收」或「计划子项」再输入全编号或原文。acceptance.csv 保留 784 行，unchecked.csv 保留 120 个未勾子项。assertions.json 含按原要求选出的测试名称、源代码断言和 all4.log 通过行。每个编号只表示证据覆盖的范围。历史截图、标题、表头和重复门禁不计作完成项。旧报告中的数量和性能数字只对当轮有效。

## 40 项提案

| 编号与标题 | 来源 | 本次实现决策 | 逐条状态（按原文行号） |
|---|---|---|---|
| D-20261119-001 Apple HIG 与 Google M3 轻量化交互与动效精修：触控板原生滚动分流、零字族跳变、Grid 0fr/1fr 抽屉、等宽数字与快捷视角复位 | [D-20261119-001-apple-google-motion-ux-optimization.md](../../../design/records/D-20261119-001-apple-google-motion-ux-optimization.md) | 保留滚动节奏与减动，数键仍受模态层保护。 | L62 当前门禁、L63 当前门禁、L64 当前门禁、L65 当前门禁 |
| D-20261124-081 清理零引用字体依赖与设计文档漂移（零可见变化） | [D-20261124-081-cleanup-fonts-and-doc-drift.md](../../../design/records/D-20261124-081-cleanup-fonts-and-doc-drift.md) | 保留依赖精简，不恢复过期字体。 | L46 本轮断言或观察、L47 当前门禁、L48 部分证据、L49 历史未重演 |
| D-20261124-082 统计页按视图拆分与导出画布共享原语（零行为变化） | [D-20261124-082-stats-and-export-convergence.md](../../../design/records/D-20261124-082-stats-and-export-convergence.md) | 保留拆分与共享画布，合并测试按事实和展台拆开。 | L45 当前门禁、L46 本轮断言或观察、L47 本轮断言或观察、L48 部分证据 |
| D-20261124-084 纪念品中心：统计页收拢五个导出入口 | [D-20261124-084-memorabilia-hub.md](../../../design/records/D-20261124-084-memorabilia-hub.md) | 保留纪念品中心及选中建筑传递。 | L42 本轮断言或观察、L43 本轮断言或观察、L44 本轮断言或观察、L45 当前门禁 |
| D-20261124-085 从其他应用导入习惯定义（CSV / JSON，预览后确认） | [D-20261124-085-habit-import.md](../../../design/records/D-20261124-085-habit-import.md) | 保留预览、确认与同名去重。 | L41 本轮断言或观察、L42 本轮断言或观察、L43 本轮断言或观察、L44 当前门禁 |
| D-20261124-086 全局快捷键唤起主窗并回到今日页 | [D-20261124-086-global-shortcut.md](../../../design/records/D-20261124-086-global-shortcut.md) | 保留默认关闭和失败回滚，按代次隔离过期回调。 | L41 部分证据、L42 本轮断言或观察、L43 当前门禁、L44 待真人或设备 |
| D-20261124-087 窄窗口响应式页头与画布高度修复（不再逐字竖排 / 溢出） | [D-20261124-087-responsive-headers.md](../../../design/records/D-20261124-087-responsive-headers.md) | 保留窄屏换行和内容避让。 | L45 部分证据、L46 本轮断言或观察、L47 本轮断言或观察、L48 当前门禁 |
| D-20261124-089 自建一体化下拉选择，替换原生 select | [D-20261124-089-integrated-select.md](../../../design/records/D-20261124-089-integrated-select.md) | 保留共享下拉，补齐首尾跳转与还焦。 | L38 本轮断言或观察、L39 本轮断言或观察、L40 部分证据、L41 当前门禁 |
| D-20261124-090 统计页热图完成格由墨色改为完成绿 | [D-20261124-090-heatmap-green.md](../../../design/records/D-20261124-090-heatmap-green.md) | 保留绿格编码，替代旧灰阶。 | L42 本轮断言或观察、L43 部分证据、L44 当前门禁 |
| D-20261124-091 桌宠 v2：可换形象/大小、右键设置、与打卡联动 | [D-20261124-091-pet-v2.md](../../../design/records/D-20261124-091-pet-v2.md) | 保留积木角色和打卡联动，机器人由D-125替代，右键按独立菜单。 | L47 部分证据、L48 部分证据、L49 待真人或设备、L50 前轮原生边界、L51 部分证据 · 待实机 |
| D-20261124-092 图鉴缩略图修复：建造中显示当前形态 + 计划轮廓，图片不再顶到卡片边缘 | [D-20261124-092-gallery-thumb-fix.md](../../../design/records/D-20261124-092-gallery-thumb-fix.md) | 保留已落块前缀，按后续去双形态记录居中。 | L41 部分证据、L42 部分证据、L43 部分证据、L44 部分证据 · 待实机 |
| D-20261124-093 设置信息架构合并：5 组、全部可折叠、新增桌宠分组 | [D-20261124-093-settings-ia.md](../../../design/records/D-20261124-093-settings-ia.md) | 保留五组与数据诊断归口。 | L42 本轮断言或观察、L43 本轮断言或观察、L44 待真人或设备、L45 当前门禁 |
| D-20261124-097 桌宠在原窗口内无卡片外框（v1 历史，已被 v2 取代） | [D-20261124-097-unframed-pet-v1.md](../../../design/records/D-20261124-097-unframed-pet-v1.md) | 原卡片交互由当前独立透明桌宠和右键菜单替代。 | L32 已有替代、L33 已有替代、L34 已有替代 |
| D-20261126-114 建造页顶栏齐高、设置页按钮填满行宽、WebDAV 只留通用与积木上限统一 | [D-20261126-114-settings-layout-unify.md](../../../design/records/D-20261126-114-settings-layout-unify.md) | 保留同高顶栏、单端点与统一上限，取消重复统计。 | L53 部分证据、L54 本轮断言或观察、L55 本轮断言或观察、L56 部分证据、L57 本轮断言或观察、L58 当前门禁 |
| D-20261126-117 时间滚轮常态收成一行、点击后以浮层上下展开，且不推动设置页 | [D-20261126-117-time-wheel-floating-collapsed.md](../../../design/records/D-20261126-117-time-wheel-floating-collapsed.md) | 保留单行占位、悬浮展开与点击接管。 | L50 本轮断言或观察、L51 本轮断言或观察、L52 本轮断言或观察、L53 本轮断言或观察、L54 当前门禁 |
| D-20261126-118 心境可选可自定义：新增心境弹窗、8 个预设、卡片编辑行重排 | [D-20261126-118-mood-picker-custom.md](../../../design/records/D-20261126-118-mood-picker-custom.md) | 保留自定义及预设互斥，离开编辑按D-132外部点击。 | L57 本轮断言或观察、L58 本轮断言或观察、L59 已有替代、L60 本轮断言或观察、L61 当前门禁 |
| D-20261126-119 打卡弹窗心境行铺满（★ 左 / ＋ 右 / 6 个预设），自定义面板叠在弹窗之上 | [D-20261126-119-drop-modal-mood-row.md](../../../design/records/D-20261126-119-drop-modal-mood-row.md) | 保留首块和落成的心境入口，普通打卡按卡内反馈。 | L43 本轮断言或观察、L44 本轮断言或观察、L45 本轮断言或观察、L46 当前门禁 |
| D-20261126-120 更新通道按配置就绪启用、下拉菜单拼成一体、时间滚轮改为点击后才接管 | [D-20261126-120-updater-config-and-picker-gestures.md](../../../design/records/D-20261126-120-updater-config-and-picker-gestures.md) | 保留配置门、拼接下拉和显式接管滚轮。 | L45 部分证据、L46 本轮断言或观察、L47 本轮断言或观察、L48 当前门禁 |
| D-20261126-121 习惯弹窗复用时间滚轮、指定星期只在该星期出现、全勤积木每天只领一次 | [D-20261126-121-dialog-time-due-days-claim.md](../../../design/records/D-20261126-121-dialog-time-due-days-claim.md) | 保留指定日过滤和按日领取。 | L43 部分证据、L44 本轮断言或观察、L45 本轮断言或观察、L46 本轮断言或观察、L47 当前门禁 |
| D-20261127-125 下线桌宠蓝图与形象切换，图鉴只留建筑，桌宠积木并入在建未完成建筑 | [D-20261127-125-remove-pet-blueprints.md](../../../design/records/D-20261127-125-remove-pet-blueprints.md) | 保留移除桌宠蓝图与无损迁移，按v6内容版本，快捷方式不动。 | L72 部分证据、L73 部分证据 · 已有替代、L74 本轮断言或观察、L75 本轮断言或观察、L76 部分证据、L77 当前门禁、L78 越权未执行 |
| D-20261128-132 打卡随笔编辑只在点击模块外时取消，键盘输入与鼠标移出不再打断 | [D-20261128-132-habit-note-outside-click.md](../../../design/records/D-20261128-132-habit-note-outside-click.md) | 保留外部点击取消及输入保护。 | L43 本轮断言或观察、L44 本轮断言或观察、L45 本轮断言或观察、L46 当前门禁 |
| D-20261128-133 高优先级数据修复：同步墓碑、删除习惯、统计过滤、WebDAV HTTPS 与修复砖上限 | [D-20261128-133-high-priority-data-fixes.md](../../../design/records/D-20261128-133-high-priority-data-fixes.md) | 保留墓碑、重打、HTTPS与库存上限，事件排序加固见本次002。 | L73 本轮断言或观察、L74 本轮断言或观察、L75 本轮断言或观察、L76 本轮断言或观察、L77 本轮断言或观察、L78 当前门禁 |
| D-20261128-134 中优先级 UI 修复：下拉展开动画、习惯卡归档入口、归档统计保留与全勤块描边 | [D-20261128-134-medium-ui-fixes.md](../../../design/records/D-20261128-134-medium-ui-fixes.md) | 保留归档入口与统计，常驻图标和奖励环按新记录替代。 | L75 本轮断言或观察、L76 部分证据、L77 本轮断言或观察、L78 本轮断言或观察、L79 已有替代、L80 本轮断言或观察、L81 当前门禁 |
| D-20261128-135 中优先级数据与交互修复：counter 墓碑、嵌套弹窗、快捷键/输入法、统计口径与导入校验 | [D-20261128-135-medium-data-fixes.md](../../../design/records/D-20261128-135-medium-data-fixes.md) | 保留计数、输入法、嵌套、事实过滤与凭据保护。 | L71 本轮断言或观察、L72 本轮断言或观察、L73 本轮断言或观察、L74 部分证据、L75 本轮断言或观察、L76 部分证据、L77 本轮断言或观察、L78 本轮断言或观察、L79 当前门禁 |
| D-20261129-136 建造目标与图鉴查看解耦，桌面底栏补分割线 | [D-20261129-136-build-target-divider.md](../../../design/records/D-20261129-136-build-target-divider.md) | 保留施工和查看目标分离。 | L51 本轮断言或观察、L52 本轮断言或观察、L53 部分证据、L54 部分证据、L55 当前门禁 |
| D-20261129-137 拍立得双面 3D 翻转与手账背面排版修正 | [D-20261129-137-polaroid-flip-layout.md](../../../design/records/D-20261129-137-polaroid-flip-layout.md) | 保留双面相纸与当前面导出。 | L50 部分证据、L51 部分证据、L52 本轮断言或观察、L53 部分证据、L54 当前门禁 |
| D-20261130-138 移除积木上方的黄色方框标记（奖励块与星标块） | [D-20261130-138-remove-block-frames.md](../../../design/records/D-20261130-138-remove-block-frames.md) | 保留取消方框，凸点由D-139一并取消。 | L43 本轮断言或观察、L44 已有替代、L45 本轮断言或观察、L46 当前门禁 |
| D-20261130-139 移除星标积木的黄色凸点，所有积木统一无特殊标记 | [D-20261130-139-remove-star-stud.md](../../../design/records/D-20261130-139-remove-star-stud.md) | 所有静态积木无额外标记，保留瞬时高亮。 | L41 本轮断言或观察、L42 本轮断言或观察、L43 本轮断言或观察、L44 当前门禁 |
| D-20261130-140 展台复用建造页取景策略：窗口缩放时沙盘重新居中或保持相对位置 | [D-20261130-140-showcase-resize-fit.md](../../../design/records/D-20261130-140-showcase-resize-fit.md) | 保留自动居中和手动相机相对位置。 | L44 本轮断言或观察、L45 部分证据、L46 部分证据、L47 当前门禁 |
| D-20261130-141 低优先级清理：死代码、死 CSS、死 i18n 与测试盲区 | [D-20261130-141-dead-code-cleanup.md](../../../design/records/D-20261130-141-dead-code-cleanup.md) | 保留死代码清理和用例防护，保护设计资产。 | L50 部分证据、L51 本轮断言或观察、L52 当前门禁、L53 历史未重演 |
| D-20261130-142 读档失败/需升级挂起后，导入备份必须恢复持久化并立即落盘 | [D-20261130-142-import-recovery-persistence.md](../../../design/records/D-20261130-142-import-recovery-persistence.md) | 保留恢复后立即写盘，非法导入不解锁。 | L46 本轮断言或观察、L47 本轮断言或观察、L48 部分证据、L49 当前门禁 |
| D-20261130-143 低优先级架构清理：Tauri 判定、下载、触摸手势与回声去重 | [D-20261130-143-runtime-download-touch-echo.md](../../../design/records/D-20261130-143-runtime-download-touch-echo.md) | 保留运行时判定、下载、手势与回声共享。 | L47 本轮断言或观察、L48 部分证据、L49 本轮断言或观察、L50 本轮断言或观察、L51 当前门禁 |
| D-20261130-144 落成结算去重：checkIn 与 checkInDay 共用 applyCompletionBlock | [D-20261130-144-completion-helper.md](../../../design/records/D-20261130-144-completion-helper.md) | 保留统一落成结算和库存上限。 | L41 本轮断言或观察、L42 本轮断言或观察、L43 当前门禁 |
| D-20261130-145 Keyring 探测失败时在设置会话内有限重试，避免整会话退回明文 | [D-20261130-145-keyring-retry.md](../../../design/records/D-20261130-145-keyring-retry.md) | 保留首探和最多三次重试，按应用级Provider驱动。 | L41 本轮断言或观察、L42 本轮断言或观察、L43 本轮断言或观察、L44 当前门禁 |
| D-20261130-146 发布自检增加 minisign 公钥验签（--download） | [D-20261130-146-release-signature-verify.md](../../../design/records/D-20261130-146-release-signature-verify.md) | 保留离线验签和下载门，禁止代签发布验收。 | L42 越权未执行、L43 本轮断言或观察、L44 部分证据、L45 当前门禁 |
| D-20261209-001 量化习惯连胜按当日达标计算 | [D-20261209-001-counter-streak.md](../../../design/records/D-20261209-001-counter-streak.md) | 保留达标后计算连胜和撤销重试保护。 | L32 部分证据 |
| D-20261213-009 仓库根目录复用桌面图标 | [D-20261213-009-root-logo.md](../../../design/records/D-20261213-009-root-logo.md) | 委托保留当前同源根图标，不改快捷方式。 | L24 部分证据 |
| D-20261214-002 同步按实际时刻比较事件，合并后保持心境互斥 | [D-20261214-002-merge-events.md](../../../design/records/D-20261214-002-merge-events.md) | 委托保留时间与心境修复，并修正比较环、重试奖励和全勤平局。 | L24 本轮断言或观察、L26 审批说明 |
| D-20261214-003 手账长廊可单独筛选自定义心境 | [D-20261214-003-custom-mood-filter.md](../../../design/records/D-20261214-003-custom-mood-filter.md) | 委托保留长廊自定义心境筛选、检索和回响收敛。 | L24 本轮断言或观察、L26 审批说明、L28 本轮断言或观察 |
| D-20261214-004 读砖、建筑档案和拍立得沿用打卡的自定义心境 | [D-20261214-004-archive-custom-mood.md](../../../design/records/D-20261214-004-archive-custom-mood.md) | 委托保留读砖、档案、双面相纸自定义心境。 | L24 本轮断言或观察 |

## 历史未勾项与本轮人工验收

下表按原始行号定位。历史提交、启动安装版和发布不执行。具体断言与局限见离线清单。设备、真实服务和实际用户体验未代签。

| 来源与行 | 子项 | 结论与取舍 |
|---|---|---|
| [pet-front-handoff.md L156](../../../docs/handoff/pet-front-handoff.md#L156) | 猫：凹字形一整面 + 4 枚凸点（含尾巴顶上那枚）+ 耳与脸同平面 + 无三角 | 已有替代 · D-20261127-125已下线两种桌宠蓝图，历史验收不再恢复。 |
| [pet-front-handoff.md L157](../../../docs/handoff/pet-front-handoff.md#L157) | 猫与机器人的**大小**和 `?pet-preview=1&skin=cat`（手写版）在同一个 96×128 窗里**目测一致** | 已有替代 · D-20261127-125已下线两种桌宠蓝图，历史验收不再恢复。 |
| [pet-front-handoff.md L158](../../../docs/handoff/pet-front-handoff.md#L158) | 三面明暗 / 描边 / 圆角 / 凸点画法与手写版**并排比对无差异** | 已有替代 · D-20261127-125已下线两种桌宠蓝图，历史验收不再恢复。 |
| [pet-front-handoff.md L159](../../../docs/handoff/pet-front-handoff.md#L159) | 机器人同样可爱、不诡异 | 已有替代 · D-20261127-125已下线两种桌宠蓝图，历史验收不再恢复。 |
| [pet-front-handoff.md L160](../../../docs/handoff/pet-front-handoff.md#L160) | 两只的 8 种姿态（静止/跳跃/压扁/happy/眨眼/focus/ready/侧倾）都正常 | 已有替代 · D-20261127-125已下线两种桌宠蓝图，历史验收不再恢复。 |
| [pet-front-handoff.md L161](../../../docs/handoff/pet-front-handoff.md#L161) | `npm run tauri build -- --no-bundle` 后实机 96×128 窗口确认，走动无 1px 细线 | 部分证据 · 外部未执行 · D-20261127-125已下线两种桌宠蓝图，历史验收不再恢复。 |
| [pet-front-handoff.md L162](../../../docs/handoff/pet-front-handoff.md#L162) | 设计记录追加「变更履历」+ `design:check` / `tsc` / `test` / `format:check` 全绿 | 部分证据 · 已有替代 · D-20261127-125已下线两种桌宠蓝图，历史验收不再恢复。 |
| [content-pack-v3-assessment.md L179](../../../docs/release/content-pack-v3-assessment.md#L179) | 下一批座数（建议 5）与主题/命名（§3.2 候选是否采用）。 | 本轮断言或观察 · D-070已实际落地，座数和绘制以v3冻结值为准，发布节奏与命名审批不代签。 |
| [content-pack-v3-assessment.md L180](../../../docs/release/content-pack-v3-assessment.md#L180) | 内容包 id（建议 `district`）与 `releasedAt`。 | 文档/历史定位 · D-070已实际落地，座数和绘制以v3冻结值为准，发布节奏与命名审批不代签。 |
| [content-pack-v3-assessment.md L181](../../../docs/release/content-pack-v3-assessment.md#L181) | 每座块数预算（建议 80–120）与整包总量（建议 400–600）。 | 本轮断言或观察 · D-070已实际落地，座数和绘制以v3冻结值为准，发布节奏与命名审批不代签。 |
| [content-pack-v3-assessment.md L182](../../../docs/release/content-pack-v3-assessment.md#L182) | 是否沿用 D-067 材质调色板（不新增色相）——建议是。 | 本轮断言或观察 · D-070已实际落地，座数和绘制以v3冻结值为准，发布节奏与命名审批不代签。 |
| [content-pack-v3-assessment.md L183](../../../docs/release/content-pack-v3-assessment.md#L183) | 发布节奏：是否随 0.3.0 一次性发布、是否每年一批。 | 越权未执行 · D-070已实际落地，座数和绘制以v3冻结值为准，发布节奏与命名审批不代签。 |
| [content-pack-v3-assessment.md L184](../../../docs/release/content-pack-v3-assessment.md#L184) | i18n 名称定稿（zh/en），由 Lead 写入。 | 本轮断言或观察 · D-070已实际落地，座数和绘制以v3冻结值为准，发布节奏与命名审批不代签。 |
| [content-pack-v3-assessment.md L185](../../../docs/release/content-pack-v3-assessment.md#L185) | 是否需要先补 updater（C4）再发内容包——建议"应用更新通道就绪后再升 contentVersion"，否则旧设备只能靠 `needsUpgrade` 保护、同步会暂停。 | 越权未执行 · D-070已实际落地，座数和绘制以v3冻结值为准，发布节奏与命名审批不代签。 |
| [content-pack-v3-assessment.md L186](../../../docs/release/content-pack-v3-assessment.md#L186) | 设计记录由谁写、谁审（记录先于代码）。 | 审批说明 · D-070已实际落地，座数和绘制以v3冻结值为准，发布节奏与命名审批不代签。 |
| [release-runbook.md L20](../../../docs/release/release-runbook.md#L20) | 已决定版本号，并同步三处：`package.json`、`src-tauri/tauri.conf.json`、`src-tauri/Cargo.toml` | 本轮断言或观察 · 版本一致性仅验现状0.2.5，未启动发版。 |
| [updater-and-keyring-assessment.md L196](../../../docs/release/updater-and-keyring-assessment.md#L196) | 生成正式签名密钥对并确定保管/备份责任人（丢失即断更）——**仍 blocked**，步骤见 §1.5.2 第 1 条。 | 越权未执行 · 采用手动检查及有条件凭据迁移，自动检查不加，密钥持有、签名与线上流程不代办。 |
| [updater-and-keyring-assessment.md L197](../../../docs/release/updater-and-keyring-assessment.md#L197) | 发布端点：HTTPS 静态 JSON 的托管位置（对象存储/CDN/GitHub Releases）与域名——**仍 blocked**。 | 本轮断言或观察 · 采用手动检查及有条件凭据迁移，自动检查不加，密钥持有、签名与线上流程不代办。 |
| [updater-and-keyring-assessment.md L198](../../../docs/release/updater-and-keyring-assessment.md#L198) | CI release workflow 与 secrets 管理；仓库 remote/发布权限——**仍 blocked**。 | 部分证据 · 外部未执行 · 采用手动检查及有条件凭据迁移，自动检查不加，密钥持有、签名与线上流程不代办。 |
| [updater-and-keyring-assessment.md L199](../../../docs/release/updater-and-keyring-assessment.md#L199) | 是否允许启动自动检查（默认建议关）——**仍 blocked**。 | 本轮断言或观察 · 采用手动检查及有条件凭据迁移，自动检查不加，密钥持有、签名与线上流程不代办。 |
| [updater-and-keyring-assessment.md L200](../../../docs/release/updater-and-keyring-assessment.md#L200) | Windows Authenticode 证书预算与类型（可选）——**仍 blocked**。 | 越权未执行 · 采用手动检查及有条件凭据迁移，自动检查不加，密钥持有、签名与线上流程不代办。 |
| [updater-and-keyring-assessment.md L274](../../../docs/release/updater-and-keyring-assessment.md#L274) | 自动更新：是否允许"启动自动检查"？默认建议关（手动入口）——**仍待决定**。 | 本轮断言或观察 · 采用手动检查及有条件凭据迁移，自动检查不加，密钥持有、签名与线上流程不代办。 |
| [updater-and-keyring-assessment.md L275](../../../docs/release/updater-and-keyring-assessment.md#L275) | 发布端点：选 GitHub Releases / 对象存储 / 自建？域名与访问控制？——**仍待人类提供**。 | 本轮断言或观察 · 采用手动检查及有条件凭据迁移，自动检查不加，密钥持有、签名与线上流程不代办。 |
| [updater-and-keyring-assessment.md L276](../../../docs/release/updater-and-keyring-assessment.md#L276) | 签名密钥：谁生成、谁保管、离线备份放哪？是否接受"私钥丢失即断更"？——**仍待人类提供**。 | 越权未执行 · 采用手动检查及有条件凭据迁移，自动检查不加，密钥持有、签名与线上流程不代办。 |
| [updater-and-keyring-assessment.md L277](../../../docs/release/updater-and-keyring-assessment.md#L277) | Windows 代码签名：是否购买证书（OV/EV/Azure）？预算？——**仍待决定（可选）**。 | 越权未执行 · 采用手动检查及有条件凭据迁移，自动检查不加，密钥持有、签名与线上流程不代办。 |
| [updater-and-keyring-assessment.md L278](../../../docs/release/updater-and-keyring-assessment.md#L278) | keyring：是否批准 Rust `keyring` crate（方案 B）？还是先只做方案 A？——**方向已批准、依赖未批（实施 pending）**。 | 本轮断言或观察 · 采用手动检查及有条件凭据迁移，自动检查不加，密钥持有、签名与线上流程不代办。 |
| [updater-and-keyring-assessment.md L279](../../../docs/release/updater-and-keyring-assessment.md#L279) | keyring：迁移时是否立即清除 legacy 明文（推荐）？——**仍待决定**。 | 本轮断言或观察 · 采用手动检查及有条件凭据迁移，自动检查不加，密钥持有、签名与线上流程不代办。 |
| [2026-08-22-blockhabit.md L17](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L17) | 安装 rustup（MSVC 工具链）并验证 | 本轮断言或观察 · 历史脚手架已建成，以本地构建与Rust验现状，安装首启和提交不执行。 |
| [2026-08-22-blockhabit.md L30](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L30) | 在子目录生成 Tauri 模板后移到根（根目录已有 docs/ 非空，脚手架拒绝非空目录） | 当前门禁 · 历史脚手架已建成，以本地构建与Rust验现状，安装首启和提交不执行。 |
| [2026-08-22-blockhabit.md L38](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L38) | 安装依赖与工具 | 本轮断言或观察 · 历史脚手架已建成，以本地构建与Rust验现状，安装首启和提交不执行。 |
| [2026-08-22-blockhabit.md L45](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L45) | `npm run tauri dev` 首次编译跑通空白窗口（Rust 首编约 3-10 分钟） | 待真人或设备 · 历史脚手架已建成，以本地构建与Rust验现状，安装首启和提交不执行。 |
| [2026-08-22-blockhabit.md L46](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L46) | `git init && git add -A && git commit -m "chore: tauri+vite+react scaffold"` | 越权未执行 · 历史脚手架已建成，以本地构建与Rust验现状，安装首启和提交不执行。 |
| [2026-08-22-blockhabit.md L52](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L52) | `src/types.ts`：按 spec §5 定义 `Habit / CheckIn / BlockType / BlockDef / Blueprint / PlacedBlock / AppState / Theme` | 当前门禁 · 旧模型演进至schema2，主题令牌与本地读写按当前规则验证。 |
| [2026-08-22-blockhabit.md L79](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L79) | `src/theme.css`：spec §3.1 CSS 变量（light 默认 + `[data-theme='dark']` 覆盖），`html,body,#root{height:100%}` 基础样式，Inter 字体栈 | 本轮断言或观察 · 旧模型演进至schema2，主题令牌与本地读写按当前规则验证。 |
| [2026-08-22-blockhabit.md L80](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L80) | Commit: `feat: types and theme tokens` | 越权未执行 · 旧模型演进至schema2，主题令牌与本地读写按当前规则验证。 |
| [2026-08-22-blockhabit.md L86](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L86) | 失败测试：load 空/损坏返回 null；save→load 往返；损坏数据触发备份回调 | 本轮断言或观察 · 旧模型演进至schema2，主题令牌与本地读写按当前规则验证。 |
| [2026-08-22-blockhabit.md L109](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L109) | 实现：`createLocalStorageAdapter(): StorageAdapter`，`load()` 内 try/catch + JSON.parse 校验 `schemaVersion===1`，失败返回 null；`save()` JSON.stringify | 本轮断言或观察 · 旧模型演进至schema2，主题令牌与本地读写按当前规则验证。 |
| [2026-08-22-blockhabit.md L110](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L110) | `npx vitest run` 通过；Commit `feat: storage adapter` | 部分证据 · 外部未执行 · 旧模型演进至schema2，主题令牌与本地读写按当前规则验证。 |
| [2026-08-22-blockhabit.md L116](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L116) | `dates.ts`：`todayKey(d=new Date())`（本地 YYYY-MM-DD）、`weekStart(d)`（返回周一 00:00 Date）、`addDays(d,n)`、`dateKey(d)` | 本轮断言或观察 · 保留纯逻辑，提交与历史红灯不重演。 |
| [2026-08-22-blockhabit.md L117](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L117) | **checkin.test.ts → checkin.ts**： | 本轮断言或观察 · 保留纯逻辑，提交与历史红灯不重演。 |
| [2026-08-22-blockhabit.md L121](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L121) | **streak.test.ts → streak.ts**： | 本轮断言或观察 · 保留纯逻辑，提交与历史红灯不重演。 |
| [2026-08-22-blockhabit.md L124](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L124) | **blueprint.test.ts → blueprint.ts**： | 本轮断言或观察 · 保留纯逻辑，提交与历史红灯不重演。 |
| [2026-08-22-blockhabit.md L133](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L133) | `npx vitest run` 全绿；Commit `feat: checkin/streak/blueprint logic` | 部分证据 · 外部未执行 · 保留纯逻辑，提交与历史红灯不重演。 |
| [2026-08-22-blockhabit.md L139](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L139) | `castle.ts`：导出 `castleBlueprint: Blueprint`。9×9 地基：周边墙高 2（basic）、四角塔 5×5？→ 四角 2×2 塔高 5 顶层 flag、正面门中 2 宽 gate(z=0..1)、中心主楼 3×3 高 4 带 window。生成顺序**自下而上、由内向外**（按 z 升序、`x+y` 距中心升序排序）保证视觉稳定 | 本轮断言或观察 · 两座初始建筑按当前目录冻结坐标与顺序。 |
| [2026-08-22-blockhabit.md L140](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L140) | `factory.ts`：11×7 厂房：围墙高 2、双烟囱高 6（chimney 顶）、屋顶 window 天窗、正面 gate。同规则排序 | 本轮断言或观察 · 两座初始建筑按当前目录冻结坐标与顺序。 |
| [2026-08-22-blockhabit.md L141](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L141) | 测试（两蓝图共用）：块数 100~250、无悬空块（每个 z>0 块正下方存在块或 z===0）、无重复坐标、排序满足 z 升序 | 本轮断言或观察 · 两座初始建筑按当前目录冻结坐标与顺序。 |
| [2026-08-22-blockhabit.md L142](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L142) | `index.ts`：`blueprints: Record<string, Blueprint>`、`getBlueprint(id)`；Commit `feat: castle and factory blueprints` | 本轮断言或观察 · 两座初始建筑按当前目录冻结坐标与顺序。 |
| [2026-08-22-blockhabit.md L148](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L148) | `createAppStore(adapter)`：state=AppState 默认值（activeBlueprintId:'castle'）+ actions： | 本轮断言或观察 · 现行store、投影和缓存替代初版。 |
| [2026-08-22-blockhabit.md L154](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L154) | 订阅 debounce 300ms `adapter.save(state)`；启动 `await adapter.load()` 恢复 | 部分证据 · 现行store、投影和缓存替代初版。 |
| [2026-08-22-blockhabit.md L155](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L155) | Commit `feat: app store with persistence` | 越权未执行 · 现行store、投影和缓存替代初版。 |
| [2026-08-22-blockhabit.md L161](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L161) | 数学测试：`worldToScreen` 纯函数 | 本轮断言或观察 · 现行store、投影和缓存替代初版。 |
| [2026-08-22-blockhabit.md L172](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L172) | `drawCube(ctx, sx, sy, c, colors)`：以 (sx,sy) 为立方体**顶面中心**画菱形顶 + 左右平行四边形，1px 描边 `--line` 色；`drawFlag/drawWindow/drawGate` 在对应面上叠加点缀色小图形 | 本轮断言或观察 · 现行store、投影和缓存替代初版。 |
| [2026-08-22-blockhabit.md L173](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L173) | Commit `feat: isometric renderer` | 越权未执行 · 现行store、投影和缓存替代初版。 |
| [2026-08-22-blockhabit.md L179](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L179) | App：底部三 tab（今日/建造/统计）+ 右上设置齿轮；`setTheme` 初始化 | 本轮断言或观察 · 主界面新增展台，原三栏改四栏，首块与普通块反馈分离。 |
| [2026-08-22-blockhabit.md L180](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L180) | Today：日期头 + 习惯列表 + "+"悬浮按钮；HabitRow 显示名称、频率、今日状态（未○灰/已●点缀色）、streak 徽标；点击已归档习惯不显示 | 本轮断言或观察 · 主界面新增展台，原三栏改四栏，首块与普通块反馈分离。 |
| [2026-08-22-blockhabit.md L181](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L181) | HabitDialog：新建/编辑（名称必填、频率 daily∣weekly+n 次滑条 1-7） | 本轮断言或观察 · 主界面新增展台，原三栏改四栏，首块与普通块反馈分离。 |
| [2026-08-22-blockhabit.md L182](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L182) | 打卡交互：点击行 → `store.checkIn()` 返回 placed → 行内方块翻转动效（CSS transform 240ms）+ 底部 toast "🏰 +1 积木"（仅文案，无 emoji 也可） | 本轮断言或观察 · 主界面新增展台，原三栏改四栏，首块与普通块反馈分离。 |
| [2026-08-22-blockhabit.md L183](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L183) | Commit `feat: today page with check-in` | 越权未执行 · 主界面新增展台，原三栏改四栏，首块与普通块反馈分离。 |
| [2026-08-22-blockhabit.md L189](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L189) | BuildScene：Canvas 全区，DPR 适配；wheel 缩放 (0.5~2)、pointer 拖拽平移；每帧绘制 = 已放积木（按 blueprint 顺序）+ 未放位置虚线剪影（alpha 0.15）；落块动画：新块从 +6z 落下 ease-out-bounce 300ms（requestAnimationFrame，仅动画期间重绘 + dirty flag） | 本轮断言或观察 · 主界面新增展台，原三栏改四栏，首块与普通块反馈分离。 |
| [2026-08-22-blockhabit.md L190](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L190) | Build 页：蓝图名 + 进度 `X / Y` + 进度条；完成后落成仪式覆盖层（灰白粒子 canvas 2s + 点缀色标题"落成！"）→ 选择下一蓝图按钮列表（排除已完成）；空状态引导文案 | 本轮断言或观察 · 主界面新增展台，原三栏改四栏，首块与普通块反馈分离。 |
| [2026-08-22-blockhabit.md L191](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L191) | Commit `feat: build scene with ceremony` | 越权未执行 · 主界面新增展台，原三栏改四栏，首块与普通块反馈分离。 |
| [2026-08-22-blockhabit.md L197](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L197) | Stats：每习惯卡（current/best streak、总次数，纯 Task4 函数） | 本轮断言或观察 · 保留统计与本地优先，热图按完成绿。 |
| [2026-08-22-blockhabit.md L198](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L198) | Heatmap：近 13 周列网格，日格灰阶 = 当日完成比例，全完成日点缀色；无图表库 | 本轮断言或观察 · 保留统计与本地优先，热图按完成绿。 |
| [2026-08-22-blockhabit.md L199](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L199) | Commit `feat: stats page` | 越权未执行 · 保留统计与本地优先，热图按完成绿。 |
| [2026-08-22-blockhabit.md L205](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L205) | SettingsDialog：主题切换（亮/暗）、导出（`@tauri-apps/plugin-dialog` save + `plugin-fs` writeFile，浏览器回退 a[download]）、导入（file input + `importData` 校验，成功/失败 toast） | 本轮断言或观察 · 保留统计与本地优先，热图按完成绿。 |
| [2026-08-22-blockhabit.md L206](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L206) | tauriStorage：同 adapter 接口，读写 `appDataDir/blockhabit.json`，损坏时备份 `blockhabit.backup-v{n}.json`（spec §8） | 本轮断言或观察 · 保留统计与本地优先，热图按完成绿。 |
| [2026-08-22-blockhabit.md L207](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L207) | 启动时 `adapter = window.__TAURI_INTERNALS__ ? tauriStorage : localStorageAdapter` | 本轮断言或观察 · 保留统计与本地优先，热图按完成绿。 |
| [2026-08-22-blockhabit.md L208](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L208) | Commit `feat: settings and tauri persistence` | 越权未执行 · 保留统计与本地优先，热图按完成绿。 |
| [2026-08-22-blockhabit.md L214](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L214) | 按 ip-as-logo 方法论手绘 SVG 吉祥物：小方块角色（4-7 大形状、黑白 + 点缀色 3 色内、下角构图）——一个头上顶着积木的方形小家伙；同时作应用内关于页形象 | 部分证据 · 当前同源图标沿用，禁止操作快捷方式及覆盖安装版。 |
| [2026-08-22-blockhabit.md L215](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L215) | 由 logo.svg 派生 32/128/128@2x/icon.ico（`npx @tauri-apps/cli icon src/assets/logo-square.png`，先从 SVG 导出 png） | 部分证据 · 当前同源图标沿用，禁止操作快捷方式及覆盖安装版。 |
| [2026-08-22-blockhabit.md L216](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L216) | Commit `feat: logo and app icons` | 越权未执行 · 当前同源图标沿用，禁止操作快捷方式及覆盖安装版。 |
| [2026-08-22-blockhabit.md L220](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L220) | `npm run tauri build` 出 NSIS 安装包（src-tauri/target/release/bundle/） | 部分证据 · 外部未执行 · 当前同源图标沿用，禁止操作快捷方式及覆盖安装版。 |
| [2026-08-22-blockhabit.md L221](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L221) | 手动走查：新建 2 习惯 → 打卡看掉块 → 连点验证进度 → 落成仪式 → 换工厂蓝图 → 重启验证持久化 → 导出/导入 → 暗色主题 | 部分证据 · 待实机 · 当前同源图标沿用，禁止操作快捷方式及覆盖安装版。 |
| [2026-08-22-blockhabit.md L222](../../../docs/superpowers/plans/2026-08-22-blockhabit.md#L222) | `npx vitest run` 全绿；Commit `chore: release build config` | 部分证据 · 外部未执行 · 当前同源图标沿用，禁止操作快捷方式及覆盖安装版。 |
| [2026-09-24-mobile-app.md L21](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L21) | **Step 1: 编写平台检测与触觉反馈单元测试** | 本轮断言或观察 · 模拟平台及触觉可测，历史红灯不重演。 |
| [2026-09-24-mobile-app.md L66](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L66) | **Step 2: 运行测试验证失败** | 历史未重演 · 模拟平台及触觉可测，历史红灯不重演。 |
| [2026-09-24-mobile-app.md L71](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L71) | **Step 3: 实现平台检测与触觉反馈核心逻辑** | 本轮断言或观察 · 模拟平台及触觉可测，历史红灯不重演。 |
| [2026-09-24-mobile-app.md L148](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L148) | **Step 4: 运行测试验证通过** | 本轮断言或观察 · 模拟平台及触觉可测，历史红灯不重演。 |
| [2026-09-24-mobile-app.md L153](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L153) | **Step 5: 提交更改** | 越权未执行 · 模拟平台及触觉可测，历史红灯不重演。 |
| [2026-09-24-mobile-app.md L169](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L169) | **Step 1: 检查 index.html 视口 meta 标签** | 本轮断言或观察 · 当前窄屏实测，设备安全区需实机。 |
| [2026-09-24-mobile-app.md L178](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L178) | **Step 2: 编写移动端专用样式 `src/mobile.css`** | 本轮断言或观察 · 当前窄屏实测，设备安全区需实机。 |
| [2026-09-24-mobile-app.md L220](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L220) | **Step 3: 在 `src/theme.css` 中引入并在 `src/main.tsx` 中导入** | 本轮断言或观察 · 当前窄屏实测，设备安全区需实机。 |
| [2026-09-24-mobile-app.md L224](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L224) | **Step 4: 运行应用编译并运行现有测试确认无样式冲突** | 当前门禁 · 当前窄屏实测，设备安全区需实机。 |
| [2026-09-24-mobile-app.md L229](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L229) | **Step 5: 提交更改** | 越权未执行 · 当前窄屏实测，设备安全区需实机。 |
| [2026-09-24-mobile-app.md L245](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L245) | **Step 1: 编写 BottomTabBar 单元测试** | 本轮断言或观察 · 底部四项导航以当前行为为准。 |
| [2026-09-24-mobile-app.md L272](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L272) | **Step 2: 运行测试验证失败** | 历史未重演 · 底部四项导航以当前行为为准。 |
| [2026-09-24-mobile-app.md L277](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L277) | **Step 3: 实现 BottomTabBar 组件** | 本轮断言或观察 · 底部四项导航以当前行为为准。 |
| [2026-09-24-mobile-app.md L411](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L411) | **Step 4: 运行测试验证通过** | 本轮断言或观察 · 底部四项导航以当前行为为准。 |
| [2026-09-24-mobile-app.md L416](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L416) | **Step 5: 在 `src/App.tsx` 中集成平台自适应条件渲染** | 本轮断言或观察 · 底部四项导航以当前行为为准。 |
| [2026-09-24-mobile-app.md L423](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L423) | **Step 6: 提交更改** | 越权未执行 · 底部四项导航以当前行为为准。 |
| [2026-09-24-mobile-app.md L440](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L440) | **Step 1: 编写触控手势数学逻辑测试** | 本轮断言或观察 · 建造与展台共用触摸手势。 |
| [2026-09-24-mobile-app.md L470](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L470) | **Step 2: 运行测试验证失败** | 历史未重演 · 建造与展台共用触摸手势。 |
| [2026-09-24-mobile-app.md L475](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L475) | **Step 3: 实现触控手势引擎 `src/render/touchGesture.ts`** | 本轮断言或观察 · 建造与展台共用触摸手势。 |
| [2026-09-24-mobile-app.md L502](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L502) | **Step 4: 运行测试验证通过** | 本轮断言或观察 · 建造与展台共用触摸手势。 |
| [2026-09-24-mobile-app.md L507](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L507) | **Step 5: 将触控监听挂载到 `BuildScene.tsx` 与 `ShowcaseScene.tsx`** | 部分证据 · 建造与展台共用触摸手势。 |
| [2026-09-24-mobile-app.md L514](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L514) | **Step 6: 提交更改** | 越权未执行 · 建造与展台共用触摸手势。 |
| [2026-09-24-mobile-app.md L531](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L531) | **Step 1: 编写 BottomSheet 组件测试** | 本轮断言或观察 · 保留移动抽屉，真机动画待验。 |
| [2026-09-24-mobile-app.md L563](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L563) | **Step 2: 运行测试验证失败** | 历史未重演 · 保留移动抽屉，真机动画待验。 |
| [2026-09-24-mobile-app.md L568](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L568) | **Step 3: 实现 BottomSheet 组件** | 本轮断言或观察 · 保留移动抽屉，真机动画待验。 |
| [2026-09-24-mobile-app.md L686](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L686) | **Step 4: 运行测试验证通过** | 本轮断言或观察 · 保留移动抽屉，真机动画待验。 |
| [2026-09-24-mobile-app.md L691](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L691) | **Step 5: 在 `HabitDialog.tsx` 与 `SettingsDialog.tsx` 中使用 `usePlatform` 自适应** | 本轮断言或观察 · 保留移动抽屉，真机动画待验。 |
| [2026-09-24-mobile-app.md L695](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L695) | **Step 6: 提交更改** | 越权未执行 · 保留移动抽屉，真机动画待验。 |
| [2026-09-24-mobile-app.md L710](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L710) | **Step 1: 编写 HabitRow 移动端触觉与大尺寸点击区测试** | 本轮断言或观察 · 触控习惯保留计量、专注和即时分支。 |
| [2026-09-24-mobile-app.md L746](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L746) | **Step 2: 运行测试验证** | 本轮断言或观察 · 触控习惯保留计量、专注和即时分支。 |
| [2026-09-24-mobile-app.md L751](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L751) | **Step 3: 优化 HabitRow 在移动端的按压动画与触控热区** | 本轮断言或观察 · 触控习惯保留计量、专注和即时分支。 |
| [2026-09-24-mobile-app.md L758](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L758) | **Step 4: 运行全部单测确保无回归** | 当前门禁 · 触控习惯保留计量、专注和即时分支。 |
| [2026-09-24-mobile-app.md L763](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L763) | **Step 5: 提交更改** | 越权未执行 · 触控习惯保留计量、专注和即时分支。 |
| [2026-09-24-mobile-app.md L781](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L781) | **Step 1: 编写 CRDT 数据合并单元测试** | 本轮断言或观察 · 合并按事实和墓碑处理，保留同刻本地偏好，不声称完整CRDT。 |
| [2026-09-24-mobile-app.md L832](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L832) | **Step 2: 运行测试验证失败** | 历史未重演 · 合并按事实和墓碑处理，保留同刻本地偏好，不声称完整CRDT。 |
| [2026-09-24-mobile-app.md L837](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L837) | **Step 3: 实现 CRDT 合并算法与 WebDAV 客户端** | 本轮断言或观察 · 合并按事实和墓碑处理，保留同刻本地偏好，不声称完整CRDT。 |
| [2026-09-24-mobile-app.md L918](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L918) | **Step 4: 运行测试验证通过** | 本轮断言或观察 · 合并按事实和墓碑处理，保留同刻本地偏好，不声称完整CRDT。 |
| [2026-09-24-mobile-app.md L923](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L923) | **Step 5: 在 `SettingsDialog.tsx` 中添加 WebDAV 配置面板** | 本轮断言或观察 · 合并按事实和墓碑处理，保留同刻本地偏好，不声称完整CRDT。 |
| [2026-09-24-mobile-app.md L925](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L925) | **Step 6: 提交更改** | 越权未执行 · 合并按事实和墓碑处理，保留同刻本地偏好，不声称完整CRDT。 |
| [2026-09-24-mobile-app.md L940](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L940) | **Step 1: 运行全量单元测试套件** | 当前门禁 · 只复验构建和测试，未打标签。 |
| [2026-09-24-mobile-app.md L945](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L945) | **Step 2: 运行 Vite 生产环境构建** | 本轮断言或观察 · 只复验构建和测试，未打标签。 |
| [2026-09-24-mobile-app.md L950](../../../docs/superpowers/plans/2026-09-24-mobile-app.md#L950) | **Step 3: 提交并标记实施里程碑就绪** | 越权未执行 · 只复验构建和测试，未打标签。 |
| [goal-G-004.md L64](../../../docs/superpowers/plans/goal-G-004.md#L64) | 对照最小与默认窗口、四套主题和双语，确认首屏密度、常用操作可发现性、空场景与图鉴构图。 | 部分证据 · 待实机 · 均留真人验收或专用服务授权，本地模拟不作代签。 |
| [goal-G-004.md L65](../../../docs/superpowers/plans/goal-G-004.md#L65) | 在目标机器确认首块和落成的节奏、连续打卡、首次声音、减少动态、真实触控板、读屏、触屏软键盘和高 DPI。 | 部分证据 · 待实机 · 均留真人验收或专用服务授权，本地模拟不作代签。 |
| [goal-G-004.md L66](../../../docs/superpowers/plans/goal-G-004.md#L66) | 用隔离测试档在安装版检查系统快捷键、托盘、桌宠显示/隐藏、休眠跨日、退出重启与长时间空闲 CPU/内存；不用真实存档做覆盖测试。 | 部分证据 · 待实机 · 均留真人验收或专用服务授权，本地模拟不作代签。 |
| [goal-G-004.md L67](../../../docs/superpowers/plans/goal-G-004.md#L67) | 如需验证真实 WebDAV 服务，另用专用测试目录与两台测试设备，确认断网重试、冲突收敛及撤销不复活。 | 部分证据 · 外部未执行 · 均留真人验收或专用服务授权，本地模拟不作代签。 |

## 证据边界

- T-086 对同一时间的不同合法表示、可达坏习惯字段、同日重打、双向交换、左右结合、重复同步、墓碑和奖励逐一回归。合并设置、同刻习惯和笔记仍有本地优先约定。没有声称全部存档字段都相同。
- T-088 以模拟插件和应用挂载验证晚到注册、关闭后失效、再次启用、冲突回滚与消息。没有操作系统级快捷键。设置五组、首块嵌套、归档删除、数据导入、四页尺寸、纪念品和相纸由无头 Chromium 在独立合成环境测量。
- T-077 的 13 条新增与 T-079 的 6 次保存仍未归因。没有复用旧标识、访问真实档或打开可点击原生窗。沿用 T-080 的控制和正对照结果，后续仅在专用离线环境中排查。
- 未验项目按清单检索「部分证据」「待真人」「历史未重演」「越权未执行」。D-20261213-009 仅保留当前同源文件，Orca 侧栏视觉待确认。旧标记不改为人审通过。
