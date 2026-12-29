# 设计记录台账（Records Ledger）

> 一条设计 = 一行。**只允许追加与改状态，不允许删除行**（删除规则见 `README.md` §5）。
> 每条记录正文在 `records/<id>-<slug>.md`；机器索引 `index.json` 由 `npm run design:check` 保证与本表一致。

## 状态说明

| 状态 | 含义 | 谁可以设置 |
|---|---|---|
| `proposed` | 已提出，等待审核 | 任何人（含 AI） |
| `approved` | 人类已批准，可以实施 | **仅人类** |
| `implemented` | 已实现并通过验收 | **仅人类**（AI 可提交待审） |
| `superseded` | 被更新的设计取代（全文保留） | 任何人 |
| `deprecated` | 不再推荐，但未删除（全文保留） | 任何人 |
| `revoked` | 人类否决 | **仅人类** |

## 台账

| id | 日期 | 标题 | 状态 | 表面 | 审核人 |
|---|---|---|---|---|---|
| D-20261110-001 | 2026-11-10 | 建立设计中枢：唯一入口、追加式记录、删除需人工审核 | approved | — | LeeCM |
| D-20261110-002 | 2026-11-10 | 设计基线抽取：四主题令牌 / 积木美术 / 界面表面 / 文案语气（`design/TOKENS| approved |SURFACES| LeeCM | approved | — | LeeCM |
| D-20261110-003 | 2026-11-10 | 审计：工程与数据正确性（34 条 / P0×2、P1×9） | approved | — | LeeCM |
| D-20261110-004 | 2026-11-10 | 审计：视觉与体验（33 条 / P1×9，含浏览器实测） | approved | today, build, stats | LeeCM |
| D-20261110-005 | 2026-11-10 | 审计：产品与工程运营（22 条 / P0×1、P1×6） | approved | — | LeeCM |
| D-20261110-006 | 2026-11-10 | 全面优化方案（合并 89 条审计为 46 条，A–G 七批落地） | approved | — | LeeCM |
| D-20261110-007 | 2026-11-10 | 实施批次 A（A1/A2/A3 三个 P0）+ B2 counter 刷块 | approved | today, settings | LeeCM |
| D-20261110-008 | 2026-11-10 | 实施 A4 兜底三件套 + A5a 旧档导入 + A6 损坏档提示 | approved | today, build, stats, settings | LeeCM |
| D-20261110-009 | 2026-11-10 | 实施 A5b/A7 撤销保块 + A8 容量钳制 + A9 删除清理 + A12 补签下限 + CI | approved | build, stats | LeeCM |
| D-20261110-010 | 2026-11-10 | 实施 B1：连击里程碑奖励块全链路接回（数据→投影→渲染→反馈）+ 两主题截图验证 | approved | build, showcase, today | LeeCM |
| D-20261110-011 | 2026-11-10 | 实施 C1 减少动态 + C2 键盘焦点环 + C8 消除启动主题闪变 | approved | 全局 | LeeCM |
| D-20261110-012 | 2026-11-10 | 实施 C6 不抢 autoFocus + C7 十弹窗可访问名称 + C10 原生控件收口 | approved | today, stats, settings | LeeCM |
| D-20261110-013 | 2026-11-10 | 实施 C5 热图 roving tabindex + C9 习惯弹窗关闭前保护 | approved | stats, today | LeeCM |
| D-20261110-014 | 2026-11-10 | 实施 E1 字体瘦身：dist 9.80→5.42MB，五个界面逐像素零回归 | approved | 全局 | LeeCM |
| D-20261110-015 | 2026-11-10 | 实施 D10 建造页自适应取景（开荒期 1.5×，地基虚线不裁切） | approved | build | LeeCM |
| D-20261110-016 | 2026-11-10 | 实施 E2 展台热路径零分配化（离屏底座复用 / footprint 缓存 / 偏移预计算） | approved | showcase | LeeCM |
| D-20261110-017 | 2026-11-10 | 实施 C4 环境光对比度地板（仅墨黑 dusk/night 生效，其余 14 组合不变） | approved | build, showcase | LeeCM |
| D-20261110-018 | 2026-11-10 | 实施 C3 彩色填充/文字令牌：6 处 1.85–2.54:1 → 4.52–10.68:1 | approved | 全局 | LeeCM |
| D-20261110-019 | 2026-11-10 | 实施 A10 OS 关机关存握手 + 迷你悬浮件关闭恢复尺寸（cargo check 通过） | approved | today | LeeCM |
| D-20261110-020 | 2026-11-10 | 实施 E3 精灵缓存 LRU + 24MB 字节预算（高分屏内存封顶） | approved | 全局 | LeeCM |
| D-20261110-021 | 2026-11-10 | 实施 D5/D6/D8 清理：8 个死 i18n 键、Blueprint.name 死数据、9 条死 CSS | approved | 全局 | LeeCM |
| D-20261110-022 | 2026-11-10 | 实施 F3 数据主权：应用内备份列表 + 一键恢复 + 打开数据目录 | approved | settings | LeeCM |
| D-20261110-023 | 2026-11-10 | 实施 F1 上半：首启三步引导 + 首块积木专属说明 | approved | today | LeeCM |
| D-20261110-024 | 2026-11-10 | 实施 F11 文档校准 + F4 上半：WebDAV 跨域不再误报网络错误（完整修复待依赖审批） | approved | settings | LeeCM |
| D-20261110-025 | 2026-11-10 | 实施 D9：emoji 清零 + 背景模糊收敛单令牌（像素零变化） | approved | 全局 | LeeCM |
| D-20261110-026 | 2026-11-10 | 实施 D3 动效令牌收口：17 时长 + 7 缓动 → 7 档 + 4 档，裸值归零 | approved | 全局 | LeeCM |
| D-20261110-027 | 2026-11-10 | 实施 F8 修复积木宽口径（月 2 块 + 连击 30 天 + 窗口 30 天，上限 4） | approved | stats | LeeCM |
| D-20261110-028 | 2026-11-10 | 实施 D7 字号阶梯收口：20 档 → 8 档语义令牌，裸字号归零 | approved | 全局 | LeeCM |
| D-20261110-029 | 2026-11-10 | 实施 D4 设置面板 IA：可折叠分组，3.6 屏 → 2.7 屏 | approved | settings | LeeCM |
| D-20261110-030 | 2026-11-10 | 实施 F9 本地诊断包（崩溃日志+数据体量+帧率）+ F7 提醒自启自检 | approved | settings | LeeCM |
| D-20261110-031 | 2026-11-10 | 实施 F1 下半：新建习惯表单选填项默认折叠（首屏 4 个控件） | approved | today | LeeCM |
| D-20261110-032 | 2026-11-10 | 实施 E4 第一步（颜色域拆出 isoColor.ts）+ F5 收尾（CHANGELOG） | approved | 全局 | LeeCM |
| D-20261110-033 | 2026-11-10 | 实施 E4 二/三步：iso.ts 拆为 geometry/color/cube/ground，barrel 保接口 | approved | 全局 | LeeCM |
| D-20261110-034 | 2026-11-10 | 实施 E4 收尾：ui.css 拆为 5 个按序入口，四页逐像素零差异 | approved | 全局 | LeeCM |
| D-20261110-035 | 2026-11-10 | 实施 B3 热图灰阶化（回归 AESTHETIC）+ B4 领取反馈按结果分支 | superseded | stats, today | LeeCM |
| D-20261110-036 | 2026-11-10 | 实施 D5 遗留：useTransient 收口 15 处瞬时提示，修掉重叠计时器 bug | approved | 全局 | LeeCM |
| D-20261110-037 | 2026-11-10 | 自审计与审核摘要：核验 36 条记录声明，产出 REVIEW-QUEUE 与决策清单 | approved | 全局 | LeeCM |
| D-20261110-038 | 2026-11-10 | 实施 F2 上半：全蓝图落成显式完成态 + 打卡不产块时说明原因 | approved | build, today | LeeCM |
| D-20261110-039 | 2026-11-10 | 端到端集成验证：完整 tauri build 通过，E1/E4 声明复核无回退 | approved | 全局 | LeeCM |
| D-20261110-040 | 2026-11-10 | 生产构建分包：主 chunk 497→296 kB，消除 500 kB 告警 | approved | 全局 | LeeCM |
| D-20261110-041 | 2026-11-10 | 把「打卡无掉块」原因判别抽为纯逻辑并补 5 例单测（F2 收尾） | approved | today | LeeCM |
| D-20261110-042 | 2026-11-10 | 测试覆盖体检：给积木投影（builds）与蓝图注册表补 18 例单测 | approved | 全局 | LeeCM |
| D-20261110-043 | 2026-11-10 | 渲染数学底座补测（几何 18 / 颜色 18 例），修掉 floorContrast 契约漏洞 | approved | 全局 | LeeCM |
| D-20261110-044 | 2026-11-10 | 实施 E5：BuildScene 906→786 行（动画/取景/气泡拆分），逐像素零差异 | approved | build | LeeCM |
| D-20261110-045 | 2026-11-10 | 实施 E5 第二步：ShowcaseScene 890→796 行（纯几何派生拆出），逐像素零差异 | approved | showcase | LeeCM |
| D-20261110-046 | 2026-11-10 | 最终集成验证：E5/分包/测试补强后再出包，体积与分包指标达标 | approved | 全局 | LeeCM |
| D-20261110-047 | 2026-11-10 | F5 收尾：CHANGELOG 与 46 条记录对齐；方案「不需决策」部分全部完成 | approved | 全局 | LeeCM |
| D-20261110-048 | 2026-11-10 | 六项待决按建议决议：F4 批依赖落地原生 HTTP、D1 公理改写、D2 保留装饰色、LICENSE=MIT | approved | settings | LeeCM |
| D-20261110-049 | 2026-11-10 | 实施 B5：奖励块分两级（连击单环 / 全勤双环），同一枚点缀色 | approved | build, showcase | LeeCM |
| D-20261110-050 | 2026-11-10 | F10 平台范围决议（移动端=实验）+ F5 收尾（Prettier 作用域化，ESLint 不接的理由） | approved | 全局 | LeeCM |
| D-20261110-051 | 2026-11-10 | 优化方案收尾验收：46 条 + 6 项决策全部有结论，出包与门禁全绿 | approved | 全局 | LeeCM |
| D-20261110-052 | 2026-11-10 | 今日简报：打开即看到今天要做什么 + 离落成还差几块 + 一键开始 | approved | today | LeeCM |
| D-20261110-053 | 2026-11-10 | 习惯模板：空态 5 个一键起步选项，降低首次创建门槛 | approved | today | LeeCM |
| D-20261110-054 | 2026-11-10 | 页面提示系统：首次进入三页各一条可关闭提示 + 设置内重看 | approved | build, showcase, stats | LeeCM |
| D-20261110-055 | 2026-11-10 | 晚间收尾提醒：首次打卡后自愿开启，每天最多一次 | approved | today, settings | LeeCM |
| D-20261110-056 | 2026-11-10 | 启动流畅：水合门 + 页面懒加载 + 空闲预取 | approved | global | LeeCM |
| D-20261110-057 | 2026-11-10 | 渲染层性能实测与零视觉回归优化 | approved | build, showcase | LeeCM |
| D-20261110-058 | 2026-11-10 | 竞品格局与差异化策略文档 | approved | — | LeeCM |
| D-20261110-059 | 2026-11-10 | 桌面摆件三档形态（口袋/标准/展台）+ 置顶开关 | superseded | mini-widget, settings | LeeCM |
| D-20261110-060 | 2026-11-10 | 落成年鉴：按年汇总的年度回顾与可保存作品 | approved | stats, yearbook | LeeCM |
| D-20261110-061 | 2026-11-10 | WebDAV 服务商预设 + 分步连接自检 | approved | settings | LeeCM |
| D-20261110-062 | 2026-11-10 | 一键档案包：可读、可校验、可导入的本地档案馆 | approved | settings | LeeCM |
| D-20261110-063 | 2026-11-10 | 内容二期：免费扩展蓝图包与内容版本门 | approved | build, gallery, stats, settings | LeeCM |
| D-20261110-064 | 2026-11-10 | 桌面专注陪伴：摆件倒计时，到点确认落块，不监控 | approved | mini-widget, today | LeeCM |
| D-20261110-065 | 2026-11-10 | 建筑即编年史：图鉴里的建筑档案卡 | approved | build, gallery | LeeCM |
| D-20261110-066 | 2026-11-10 | 创新路线图与优先级：三波次（每天看见 / 陪伴与带走 / 长期故事） | approved | — | LeeCM |
| D-20261111-067 | 2026-11-11 | 蓝图色彩系统：18 座模型逐座配色与材质母题 | approved | build, gallery, showcase, archive | LeeCM |
| D-20261111-068 | 2026-11-11 | 自由装饰模式：全落成后的展台补充玩法（最小方案） | superseded | showcase | LeeCM |
| D-20261111-069 | 2026-11-11 | 手动检查更新入口（关于页） | approved | settings | LeeCM |
| D-20261111-070 | 2026-11-11 | 内容包 v3：城市与生活续章 5 座（约 500 块）与 CONTENT_VERSION=3 | approved | build, gallery, stats, settings | LeeCM |
| D-20261112-071 | 2026-11-12 | P3 收尾：移动端触控目标 44px、图鉴未开始容量口径、装饰会话态说明 | approved | showcase, gallery, settings | LeeCM |
| D-20261114-072 | 2026-11-14 | WebDAV 密码交给 OS 凭据管理器（C4 §4 方案 B：keyring + 迁移/回退 + 文案） | approved | settings | LeeCM |
| D-20261114-073 | 2026-11-14 | format:check 扩到全仓源码（src/** + scripts/**），一次性 Prettier 对齐并纳入 CI | approved | 全局 | LeeCM |
| D-20261115-074 | 2026-11-15 | 自动同步与 keyring 迁移提到应用级（修「不开设置页就永不同步」） | approved | settings | LeeCM |
| D-20261115-075 | 2026-11-15 | 发布侧自检闭环：tag 钉住触发提交 / 空 notes 兜底 / .sha256 资产 / release:check 收尾 | approved | — | LeeCM |
| D-20261115-076 | 2026-11-15 | 纯拆分 4 个超过 800 行的文件（Today / MiniDeskToy / SettingsDialog / en.ts），零行为变化 | approved | — | LeeCM |
| D-20261115-077 | 2026-11-15 | 清理 verifier 遗留 P3：安装成功后释放 Update 句柄 / credential_set 空串删除旧条目 | approved | — | LeeCM |
| D-20261115-078 | 2026-11-15 | 仓库门面与供应链：Actions 升版 / SECURITY / CONTRIBUTING / Issue 模板 / Dependabot / CodeQL / 仓库元数据 | approved | — | LeeCM |
| D-20261115-079 | 2026-11-15 | CodeQL 首次扫描 3 条告警处置：README 表格转义补反斜杠 / WebDAV 服务商识别改为解析 host | approved | settings, build | LeeCM |
| D-20261115-080 | 2026-11-15 | 还清单文件 800 行工程债：纯拆分剩余 6 个超长文件（ShowcaseScene / BuildScene / appStore / App / HabitRow / archive.test） | approved | — | LeeCM |
| D-20261119-001 | 2026-11-19 | Apple HIG 与 Google M3 轻量化交互与动效精修：触控板原生滚动分流、零字族跳变、Grid 0fr/1fr 抽屉、等宽数字与快捷视角复位 | approved | global, today, build, stats, settings | LeeCM |
| D-20261124-081 | 2026-11-24 | 清理零引用字体依赖与设计文档漂移（零可见变化） | approved | — | LeeCM |
| D-20261124-082 | 2026-11-24 | 统计页按视图拆分与导出画布共享原语（零行为变化） | approved | stats, yearbook, building-archive, polaroid, monthly-poster | LeeCM |
| D-20261124-083 | 2026-11-24 | 设置收敛：摆件尺寸与置顶移入摆件标题栏 | superseded | mini-widget, settings | pending |
| D-20261124-084 | 2026-11-24 | 纪念品中心：统计页收拢五个导出入口 | approved | stats, yearbook, building-archive, polaroid, monthly-poster | LeeCM |
| D-20261124-085 | 2026-11-24 | 从其他应用导入习惯定义（CSV / JSON，预览后确认） | approved | settings | LeeCM |
| D-20261124-086 | 2026-11-24 | 全局快捷键唤起主窗并回到今日页 | approved | settings | LeeCM |
| D-20261124-087 | 2026-11-24 | 窄窗口响应式页头与画布高度修复（不再逐字竖排 / 溢出） | approved | today, build, showcase, stats | LeeCM |
| D-20261124-088 | 2026-11-24 | 积木桌宠取代三档摆件（透明悬浮窗 / 自主走动 / 可拖拽） | superseded | mini-widget, settings, titlebar | pending |
| D-20261124-089 | 2026-11-24 | 自建一体化下拉选择，替换原生 select | approved | stats, gallery, settings | LeeCM |
| D-20261124-090 | 2026-11-24 | 统计页热图完成格由墨色改为完成绿 | approved | stats | LeeCM |
| D-20261124-091 | 2026-11-24 | 桌宠 v2：可换形象/大小、右键设置、与打卡联动 | approved | mini-widget, settings, titlebar | LeeCM |
| D-20261124-092 | 2026-11-24 | 图鉴缩略图修复：建造中显示当前形态 + 计划轮廓 | approved | gallery | LeeCM |
| D-20261124-093 | 2026-11-24 | 设置信息架构合并：5 组、全部可折叠、新增桌宠分组 | approved | settings | LeeCM |
| D-20261124-094 | 2026-11-24 | 桌宠材质色 DIY 与第三形象（猫） | approved | mini-widget, settings | LeeCM |
| D-20261124-095 | 2026-11-24 | 移除机器人桌宠形象 | approved | mini-widget, settings | LeeCM |
| D-20261124-096 | 2026-11-24 | 正脸积木桌宠、落成形象与到点打卡气泡（v1 历史，已被 v2 取代） | superseded | mini-widget, settings, build, gallery | LeeCM |
| D-20261124-097 | 2026-11-24 | 桌宠在原窗口内无卡片外框（v1 历史，已被 v2 取代） | superseded | mini-widget | LeeCM |
| D-20261124-098 | 2026-11-24 | 旧桌宠蓝图解锁形象、待机动作与尺寸收敛 | superseded | mini-widget, settings, gallery | LeeCM |
| D-20261124-099 | 2026-11-24 | 图鉴缩略图修复：去除双形态叠加与白色底板并居中当前形态 | approved | gallery | LeeCM |
| D-20261124-100 | 2026-11-24 | 三页顶栏高度统一、倒角方块动作与移除建造页夜灯 | approved | build, showcase, stats | LeeCM |
| D-20261124-101 | 2026-11-24 | 桌宠右键面板改为独立透明窗，不移动桌宠 | approved | mini-widget | LeeCM |
| D-20261124-102 | 2026-11-24 | 今日页日期栏并入统一顶栏 | approved | today | LeeCM |
| D-20261124-103 | 2026-11-24 | 四页顶栏标题与说明排印统一 | approved | today, build, showcase, stats | LeeCM |
| D-20261124-104 | 2026-11-24 | 桌宠窗口收紧到角色外沿，减少透明死区 | approved | mini-widget | LeeCM |
| D-20261124-105 | 2026-11-24 | 四页顶栏齐高齐位、统计标题归位与全项目隐藏滚动条 | approved | global, today, stats | LeeCM |
| D-20261124-106 | 2026-11-24 | 模型图鉴分组标题与桌宠蓝图可置顶 | superseded | gallery | pending |
| D-20261124-107 | 2026-11-24 | 桌宠蓝图在图鉴中默认置顶（取代按钮方案） | superseded | gallery | LeeCM |
| D-20261124-108 | 2026-11-24 | 习惯弹窗「更多设置」与首个选填字段的间距对齐 | approved | today | LeeCM |
| D-20261124-109 | 2026-11-24 | 今日/统计页滚动容器铺满整行，修复两侧滚轮失效 | approved | today, stats | LeeCM |
| D-20261125-110 | 2026-11-25 | 周频习惯今日打卡即显示完成，卡片频率改为本周完成数/目标 | approved | today, stats | LeeCM |
| D-20261125-111 | 2026-11-25 | 退役全圆胶囊，按钮与徽章统一为倒角方块 | approved | global, today, build, stats, settings, gallery | LeeCM |
| D-20261125-112 | 2026-11-25 | 桌宠眼睛改为纵向长椭圆，避免小尺寸缩成圆点 | superseded | mini-widget | pending |
| D-20261125-113 | 2026-11-25 | 桌宠眼睛改为竖向胶囊，取代椭圆方案 | approved | mini-widget | LeeCM |
| D-20261125-114 | 2026-11-25 | 提取可移植 UI 组件、交互动效与设计 Skill | approved | global, settings, today | LeeCM |
| D-20261125-115 | 2026-11-25 | 修正组件库的键盘顺序、禁用反馈与宿主样式边界 | approved | global, stats, gallery, settings | LeeCM |
| D-20261126-114 | 2026-11-26 | 建造页顶栏齐高、设置页按钮填满行宽、WebDAV 只留通用与积木上限统一 | approved | build, settings | LeeCM |
| D-20261126-115 | 2026-11-26 | 晚间收尾提醒改为整行布局，时间选择改为 Apple 闹钟式双列循环滚轮 | superseded | settings | pending |
| D-20261126-117 | 2026-11-26 | 时间滚轮常态一行、点击后浮层上下展开，不推动设置页 | approved | settings | LeeCM |
| D-20261126-118 | 2026-11-26 | 心境可选可自定义：新增心境弹窗、8 个预设、卡片编辑行重排 | approved | today, settings, stats | LeeCM |
| D-20261126-119 | 2026-11-26 | 打卡弹窗心境行铺满（★ 左 / ＋ 右 / 6 个预设），自定义面板叠在弹窗之上 | approved | today | LeeCM |
| D-20261126-120 | 2026-11-26 | 更新通道按配置就绪启用、下拉菜单拼成一体、时间滚轮改为点击后才接管 | approved | settings, stats, gallery | LeeCM |
| D-20261126-121 | 2026-11-26 | 习惯弹窗复用时间滚轮、指定星期只在该星期出现、全勤积木每天只领一次 | approved | today, habit-dialog | LeeCM |
| D-20261126-122 | 2026-11-26 | 桌宠建好蓝图后直接用蓝图积木拼成外形，并修掉移动时的 1px 细线 | superseded | mini-widget, build, gallery | pending |
| D-20261127-123 | 2026-11-27 | 桌宠改用独立的正面正交投影，正脸面对用户 | superseded | mini-widget | pending |
| D-20261127-124 | 2026-11-27 | 桌宠回到积木桌宠画风（单块积木 + 一枚凸点），正脸、缩小，不再逐块复刻蓝图 | superseded | mini-widget | pending |
| D-20261127-125 | 2026-11-27 | 下线桌宠蓝图与形象切换，图鉴只留建筑，桌宠积木并入在建未完成建筑 | approved | gallery, settings, mini-widget, build | LeeCM |
| D-20261127-126 | 2026-11-27 | 设置分组与习惯弹窗「更多设置」的展开/收拢改为高度过渡动画 | approved | settings, habit-dialog | LeeCM |
| D-20261127-127 | 2026-11-27 | 展台多沙盘 + 堆场 + 右键旋转/收拢，退役装饰模式与实验室微生态开关 | approved | showcase, settings | LeeCM |
| D-20261128-128 | 2026-11-28 | 沙盘级植被铺满整张沙盘，避开建筑占地，并给每个沙盘设计加底色 | superseded | showcase | pending |
| D-20261128-129 | 2026-11-28 | 沙盘设计收敛为颜色选择：移除展台植被，仅保留沙盘底色 | approved | showcase | LeeCM |
| D-20261128-130 | 2026-11-28 | 移除建造页绿色装饰：下线逐建筑微生态，建造与展台都不再生成植被 | approved | build, showcase | LeeCM |
| D-20261128-131 | 2026-11-28 | 内容包 v6「城市与生活 III」：追加 12 座建筑蓝图 | approved | build, gallery, showcase, archive | LeeCM |
| D-20261128-132 | 2026-11-28 | 打卡随笔编辑只在点击模块外时取消，键盘输入与鼠标移出不再打断 | approved | today | LeeCM |
| D-20261128-133 | 2026-11-28 | 高优先级数据修复：同步墓碑、删除习惯、统计过滤、WebDAV HTTPS 与修复砖上限 | approved | today, stats, settings | LeeCM |
| D-20261128-134 | 2026-11-28 | 中优先级 UI 修复：下拉展开动画、习惯卡归档入口、归档统计保留与全勤块描边 | approved | today, stats, gallery, habit-dialog | LeeCM |
| D-20261128-135 | 2026-11-28 | 中优先级数据与交互修复：counter 墓碑、嵌套弹窗、快捷键/输入法、统计口径与导入校验 | approved | today, stats, settings | LeeCM |
| D-20261129-136 | 2026-11-29 | 建造目标与图鉴查看解耦，桌面底栏补分割线 | approved | today, build, gallery, global | LeeCM |
| D-20261129-137 | 2026-11-29 | 拍立得双面 3D 翻转与手账背面排版修正 | approved | polaroid, showcase, build, memorabilia | LeeCM |
| D-20261130-138 | 2026-11-30 | 移除积木上方的黄色方框标记（奖励块与星标块） | approved | build, showcase, polaroid, archive | LeeCM |
| D-20261130-139 | 2026-11-30 | 移除星标积木的黄色凸点，所有积木统一无特殊标记 | approved | build, showcase, polaroid, archive | LeeCM |
| D-20261130-140 | 2026-11-30 | 展台复用建造页取景策略：窗口缩放时沙盘重新居中或保持相对位置 | approved | showcase | LeeCM |
| D-20261130-141 | 2026-11-30 | 低优先级清理：死代码、死 CSS、死 i18n 与测试盲区 | approved | global | LeeCM |
| D-20261130-142 | 2026-11-30 | 读档失败/需升级挂起后，导入备份必须恢复持久化并立即落盘 | approved | settings | LeeCM |
| D-20261130-143 | 2026-11-30 | 低优先级架构清理：Tauri 判定、下载、触摸手势与回声去重 | approved | global | LeeCM |
| D-20261130-144 | 2026-11-30 | 落成结算去重：checkIn 与 checkInDay 共用 applyCompletionBlock | approved | global | LeeCM |
| D-20261130-145 | 2026-11-30 | Keyring 探测失败时在设置会话内有限重试，避免整会话退回明文 | approved | settings | LeeCM |
| D-20261130-146 | 2026-11-30 | 发布自检增加 minisign 公钥验签（--download） | approved | — | LeeCM |
| D-20261209-001 | 2026-12-09 | 量化习惯连胜按当日达标计算 | approved | today, stats, build | LeeCM |
| D-20261213-001 | 2026-12-13 | 今日页准确性修复：专注三入口统一开始计时、今日口径以应做为准、落块弹窗只关自己、量化步进不报已打卡、滚轮分流落实 | approved | today, global | LeeCM |
| D-20261213-002 | 2026-12-13 | 今日首屏精简：移除重复简报与专注入口条，习惯卡管理动作收进「更多」菜单，卡片去重复说明，桌面底栏改横排，首启空态前置主动作 | approved | today, global | LeeCM |
| D-20261213-003 | 2026-12-13 | 弹窗底栏恢复桌面留白；设置页移除重复的资产统计与页尾口号，快捷键说明并入通用组 | approved | settings, habit-dialog | LeeCM |
| D-20261213-004 | 2026-12-13 | 空场景取景与提示：建造页零积木按地基取景，展台无建筑时只给一个去今日的入口、有建筑可放时才提示拖动 | approved | build, showcase | LeeCM |
| D-20261213-005 | 2026-12-13 | 日常打卡改为卡内短促落块：首块与落成保留完整落块弹窗，随笔/心境/撤销入口不变 | approved | today | LeeCM |
| D-20261213-006 | 2026-12-13 | 动效节奏统一：按压统一 0.97、卡片悬停去位移与叠加阴影、状态勾去旋转、toast 避让新底栏 | approved | today, global | LeeCM |
| D-20261213-007 | 2026-12-13 | 性能与资源收口：统计屏外热图延后渲染、选择器缓存瘦身、窗口入口分包、本地字体子集化、音频生命周期、桌宠静止与隐藏暂停 | approved | stats, global | LeeCM |
| D-20261213-008 | 2026-12-13 | 准确性与焦点收口：连击文案按真实周数/单位、月报只计存活分钟、统计窄屏指标换行、移动端抽屉焦点归还、滚轮插值中途落定 | approved | today, stats, global | LeeCM |
| D-20261213-009 | 2026-12-13 | 仓库根目录复用桌面图标 | approved | global | LeeCM |
| D-20261213-010 | 2026-12-13 | 同步最新 UI 节奏到可移植组件库 | approved | global, settings, stats, gallery, habit-dialog | LeeCM |
| D-20261214-001 | 2026-12-14 | 专注首帧倒计时不超目标，进行中显示已过整分钟 | approved | today | LeeCM |
| D-20261214-002 | 2026-12-14 | 同步按实际时刻比较事件，合并后保持心境互斥 | approved | global, settings | LeeCM |
| D-20261214-003 | 2026-12-14 | 手账长廊可单独筛选自定义心境 | approved | stats | LeeCM |
| D-20261214-004 | 2026-12-14 | 读砖、建筑档案和拍立得沿用打卡的自定义心境 | approved | build, gallery | LeeCM |
| D-20261214-005 | 2026-12-14 | 零块图鉴保留浅色计划轮廓 | approved | gallery | LeeCM |
| D-20261214-006 | 2026-12-14 | 拍立得在减动下直接切换当前面 | approved | polaroid | LeeCM |
| D-20261214-007 | 2026-12-14 | 图鉴内的模型画布随卡片等比居中 | approved | gallery, showcase | LeeCM |
| D-20261214-008 | 2026-12-14 | 分类及专注小按钮遵守减动，统计分段统一按压 | approved | today, stats | LeeCM |
| D-20261214-009 | 2026-12-14 | 新建或编辑习惯时回车保存不再触发原按钮 | approved | today | LeeCM |
| D-20261214-010 | 2026-12-14 | 随笔和档案铭言退出编辑后归还键盘焦点 | approved | today, gallery | LeeCM |
| D-20261214-011 | 2026-12-14 | 导入与恢复先保留可读档，失败可重试 | approved | settings | LeeCM |
| D-20261221-001 | 2026-12-21 | 导航与分段选中标记随动，补齐局部切换、抽屉和控件按压反馈 | approved | global, today, build, showcase, stats, settings, habit-dialog, gallery | LeeCM |
| D-20261221-002 | 2026-12-21 | 折叠区首次展开保留起始帧，组间距跟随高度收拢 | approved | global, settings, habit-dialog, today | LeeCM |
| D-20261221-003 | 2026-12-21 | 四个主页面仅在内容区做短距离交叉过渡 | approved | global, today, build, showcase, stats | LeeCM |
| D-20261221-004 | 2026-12-21 | 主页面与底栏切换同步放慢到 300ms | approved | global, today, build, showcase, stats | LeeCM |
| D-20261221-005 | 2026-12-21 | 补签确认后关闭弹窗并在统计页提示实际结果 | approved | stats | LeeCM |
| D-20261221-006 | 2026-12-21 | Windows 桌宠按姿态收短头顶的透明点击区域 | approved | mini-widget | LeeCM |
| D-20261221-007 | 2026-12-21 | 桌宠按可见头顶贴近工作区上缘 | approved | mini-widget | LeeCM |
| D-20261221-008 | 2026-12-21 | 今日习惯卡按打卡成功时的内容高度预留空间 | approved | today | LeeCM |
| D-20261221-009 | 2026-12-21 | 主窗加载和应用内提醒沿用轻量积木入场 | approved | global, today, reminder | LeeCM |
| D-20261221-010 | 2026-12-21 | 今日页确认面板脱离完成卡片的层叠范围 | approved | today | LeeCM |
| D-20261221-011 | 2026-12-21 | 积木桌宠的三档陪伴、点按回应与到点提醒 | approved | mini-widget, settings, today | LeeCM |
| D-20261221-012 | 2026-12-21 | 专注习惯的单次计划和轮间休息 | approved | today, mini-widget | LeeCM |
| D-20261221-013 | 2026-12-21 | 统计页的周月复盘和逐日核实 | approved | stats | LeeCM |
| D-20261221-014 | 2026-12-21 | 展台建筑落成时间线与年度回放 | approved | showcase, stats | LeeCM |
| D-20261221-015 | 2026-12-21 | 习惯复盘分段对齐与按日间隔排期 | approved | stats, today, habit-dialog | LeeCM |
| D-20261221-016 | 2026-12-21 | 习惯复盘的提醒建议复用晚间收尾时间滚轮 | approved | stats | LeeCM |
| D-20261221-017 | 2026-12-21 | 双语项目首页简化与运行画面预览 | approved | global | LeeCM |
| D-20261226-001 | 2026-12-26 | 清理 UI 硬编码 rgba 阴影技术债、补守卫测试并同步设计规范漂移 | proposed | global, today, build, stats, settings, tray, mobile | pending |
| D-20261228-001 | 2026-12-28 | 常驻桌面助手的提醒、窗口与低打扰反馈 | proposed | global, today, settings, tray, pet, build | pending |
| D-20261229-001 | 2026-12-29 | 今日签到卡跨时段统一高度 | proposed | today, mobile | pending |
| D-20261229-002 | 2026-12-29 | 今日签到卡压缩为标题与共享操作区 | proposed | today, mobile | pending |

> 后续设计请按 `README.md` §3 模板新增记录，并在此表追加一行。
