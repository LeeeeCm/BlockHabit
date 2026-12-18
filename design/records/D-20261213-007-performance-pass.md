---
id: D-20261213-007
date: 2026-12-13
title: 性能与资源收口：统计屏外热图延后渲染、选择器缓存瘦身、窗口入口分包、本地字体子集化、音频生命周期、桌宠静止与隐藏暂停
status: approved
owner: devin
surface: [stats, global]
axioms: [A2, A4, A5]
files: [src/pages/stats/DeferredHeatmap.tsx, src/pages/stats/StatsMetricsView.tsx, src/pages/Stats.tsx, src/pages/Today.tsx, src/logic/useTodayKey.ts, src/store/habitSelectors.ts, src/platform/usePlatform.ts, src/main.tsx, src/app/MainWindow.tsx, src/rubik.css, src/audio/sound.ts, src/logic/checkin.ts, src/pet/PetWindow.tsx, src/components/habitrow/CardBlockDrop.tsx, src/components/habitrow/HabitReflectionSection.tsx, src/components/ui-misc.css]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

G-004 性能实测（`.tmp-g004/perf/*-before.json`）：

- 40 个习惯 × 90 天后连续 40 次打卡，强制 GC 仍保留 40 份打卡索引（Node 堆 +18.7MB）——`habitSelectors` 的缓存条目强引用整张索引，索引按数组引用缓存，永不释放。
- 每个 `usePlatform` 消费者各挂一个 window resize 监听（42 个）。
- 统计页 3640 个日期格一次全部渲染；390 字符不断行的习惯名在统计页溢出 217/207px（zh/en）。
- 四个窗口共用一份 bundle：3 个辅助标签各自加载 736594 B JS + 265658 B CSS；WOFF2 之外的字重/子集全量打入。
- 音频初始化 83.6ms 且 3s 后仍在运行（AudioContext 常开）。
- 桌宠在 prefers-reduced-motion 下 9s 仍重绘 63 次；页面隐藏后画布续帧。
- 热图/统计把墓碑（deletedAt）记录一并计入随笔列表。

## 设计决定

1. **统计屏外延后渲染**：`DeferredHeatmap` 只包裹 HabitHeatmap —— 前 3 行立即渲染并保留 128px 占位槽，其余进入视口 1 槽范围内才挂载；一旦挂载不再驱逐（保键盘漫游与补签状态）；无 IntersectionObserver 时回退为立即渲染；占位 div 可聚焦（role=group + aria-label），聚焦即挂载并把焦点还给当日格。习惯名 `overflowWrap: anywhere`，统计行窄屏换行不被压缩到零宽。随笔列表只统计存活记录（过滤墓碑）。`useTodayKey` 改单次本地午夜超时 + focus/visibility 重臂，不再每小时轮询。
2. **选择器缓存瘦身**：`habitSelectors` 缓存键改 WeakMap<Habit>，只存原始记录数组引用与切片，不再强持整份索引；内容一致时复用旧切片保持引用相等（React 订阅不抖动）。`usePlatform` 共享单一 resize 监听（useSyncExternalStore 订阅计数）。
3. **窗口入口分包**：`src/main.tsx` 四个窗口分支启动时才加载 —— 主窗 `React.lazy` 包 SyncProvider+App（`src/app/MainWindow.tsx`），tray-menu / pet / pet-menu 各自 lazy；不做标签页级路由懒加载。字体：8 个 @fontsource CSS import 改为本地 `src/rubik.css`，按 unicode.json 精确抄写 unicode-range，只引 woff2 —— **沿用 D-20261110-014 的决定：不做 CJK 字形裁切**。
4. **音频生命周期**：前台 Chromium 首次创建 AudioContext 延后到绘制之后（rAF + 0ms 超时，100ms 兜底），不拖延后续热路径音效；防重复上下文与静音竞态；末次播放 2s（最长音效 1.43s）后 idle 挂起，再播时先等 pending suspend 再 resume 并复读静音。
5. **桌宠**：`document.hidden` 或已销毁不排帧；隐藏时取消帧与计时器，可见时恢复；reduce 下不走/不 idle/不眨眼/不碰撞，只画静止 PET_REST_POSE，保留配置气泡与拖拽；中断时清掉未决走动；canvas 监听器用 AbortController 绑定清理（含 pointercancel 清拖拽、避免误点击）。
6. **全勤口径统一**：`dueHabits(habits, day)` 纯函数复用于 buildTodayScope / App.tsx / TraySync / canClaimDay —— 「完成」只看今日应做，全部休息时不算"已完成"；历史热图与连击规则不变。
7. **卡片随笔入口键盘可达**：HabitReflectionSection 非编辑态的 div onClick 改原生 `<button type="button">`，保留外观与 overflow-wrap，Enter 可激活；普通打卡完成后它是唯一的随笔/心境入口。卡内落块 FIT 按果冻横向膨胀最大值推导，不裁切积木；reduce 媒体查询切换中途落定静态。

## 取舍与被否方案

- 否：热图滚出后驱逐重挂载（省内存）。补签/键盘状态会丢，且重渲染成本高于留存。
- 否：CJK 字体子集裁切 —— D-20261110-014 已否决，字形裁切风险不接受。
- 否：标签页级懒加载 —— D-20261110-056 已定「标签页保持现状」（路由懒加载已存在），本记录只切窗口入口。
- 否：修改通知排期本身 —— 只清理冗余轮询，绝对时间通知守望保持不变。

## 影响面

统计页渲染与键盘可达性、今日页、全局按钮按压、字体加载、音频功耗、桌宠功耗、托盘全勤口径。守卫测试：themeMotion / Heatmap / habitSelectors / sound / PetWindow / useTodayKey / todayScope。

## 验收标准

- 统计页 8 热图初始只渲染屏内行（实测 273 格），滚动到最后增至 91 格增量；聚焦占位格挂载后焦点落在当日格；补签回调可达。
- 40×90 样本连续打卡不再按次数保留索引（等维护者 logic.cjs 复测）。
- 辅助窗口 bundle 不再包含主窗全部代码；构建字体请求只剩在用子集。
- 音频 idle 挂起、再播恢复；桌宠 hidden/reduce 无额外重绘。
- 五项门禁通过。


## 复核更正（2026-12-13，devin）

1. **文件路径更正**：正文中 StatsMetricsView 的实际路径是 `src/pages/stats/StatsMetricsView.tsx`（记录原文未写全路径处的指代以该路径为准）。
2. **测量口径更正**：「390」指 **390px 视口宽度**（不是习惯名长度）；不断行长习惯名在该视口下统计页溢出 217/207px（zh/en）。
3. **音频口径更正**：83.6ms 是 AudioContext **单次构造**成本，不是 3s 后仍在运行的持续 CPU。
4. **桌宠口径更正**：9 秒 63 次重绘的样本来自**前台 reduce** 场景（非 hidden）。
5. **标签页口径重申**：D-20261110-056 的决定是标签页**保持静态**（不做路由级 lazy），本记录只切四个窗口入口。
6. **冷启动回归与修正**：p4 实测 main chunk finished 94ms 但首张卡片 392.4ms —— React.lazy/Suspense 让主窗多悬空了约 300ms。入口改为 `await import()` 完成后直接 `createRoot().render()`（无 Suspense 包裹），错误时挂载抛出组件交给 ErrorBoundary；辅助窗口同样改为 await 后挂载。
7. **音频并发修正**：首次延后创建期间的并发调用不得丢弃除第一个外的所有音效 —— 等效调用复用同一上下文；静音与 running 状态在 resume 后复查。

## 变更履历

- 2026-12-13 created (devin)
- 2026-12-13 复核更正：路径/测量口径/冷启动回归与音频并发 (devin)

## 维护者决定

2026-12-14，维护者 LeeCM 在 Orca 任务 6（e48 提问、e50 原答）明确决定「保留全部八项设计」。由组长转达，按原决定登记 D-20261213-001 至 008 为 approved。实机体验另行验收。
