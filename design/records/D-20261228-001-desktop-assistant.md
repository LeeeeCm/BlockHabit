---
id: D-20261228-001
date: 2026-12-28
title: 常驻桌面助手的提醒、窗口与低打扰反馈
status: proposed
owner: Droid
surface: [global, today, settings, tray, pet, build]
axioms: [A1, A2, A4]
files: [src/app/usePageTab.ts, src/components/QuickMenu.tsx, src/app/PetSync.tsx, src/pet/types.ts, src/pet/companion.ts, src/pet/PetWindow.tsx, src/pet/PetMenuWindow.tsx, src/i18n/locales/zh.ts, src/i18n/locales/en.ts, src/platform/reminderDelivery.ts, src/components/showcase/GrowthReplay.tsx, src/components/quickMenu.css, src/components/ReminderCard.tsx, src/i18n/locales/zh/reminders.ts, src/i18n/locales/en/reminders.ts, src/components/ReminderWatcher.tsx, src/app/menuActions.ts, src/components/BlockDropModal.tsx, src/components/TimeWheelPicker.tsx, src/components/ui-drop.css, src/render/petMotion.ts, src/store/appStore.ts, src/store/localReward.ts, src/platform/delivery.ts, src-tauri/src/reminder_card.rs, src/components/settings/PreferencesGroup.tsx, src-tauri/capabilities/reminder-card.json, src/App.tsx, src/main.tsx, src/components/ReminderDialog.tsx, src/components/TrayMenu.tsx, src/components/useQuickPanel.ts, src/app/TimerWatcher.tsx, src/app/MenuBridge.tsx, src/logic/reminderScheduler.ts, src/platform/useMenuAppearance.ts, src/store/delayReminder.ts, src-tauri/tauri.conf.json, src-tauri/src/lib.rs]
supersedes: []
reviewer: pending
---

## 背景与问题

沿用 G-019 已预留编号，实际补录于 2026-12-29。首次补扫或稍后提醒进入截止区时，下一轮再次催促；同时到期逐项播放声音和发送通知。主窗、托盘、桌宠需要共享事实而不是分别打卡。

## 决定

- 扫描一次只提交一批；进入截止档即消费该档，完成、归档、跨天、跳过、关闭和过期及时失效。前台以已有应用内提示为主，后台以系统摘要为主，不叠加主动渠道。全屏、锁屏和勿扰不以卡片绕过。完全退出不承诺提醒。
- 快捷操作使用主窗的业务规则，回执去重；只按需获取当日摘要，默认不广播名称。优先级为隐藏、直接操控、专注、真实奖励、提醒、陪伴、休眠。保留现有圆润积木、主题与双语令牌，不新增视觉档位。
- 先采集可复跑基线，后按 G-019 分阶段实施。快捷面板、独立卡片和动效是计划范围，不以本记录代替实现或人审。

### 设备渠道与快捷菜单

Windows 默认系统摘要，可在偏好中选择卡片或仅应用内。卡片按需创建，不带习惯名，点击查看详情或稍后提醒，主动进入快捷菜单后才取名称。悬停暂停关闭、拖走收起。系统不允许主动打扰时保留应用内待办。桌宠和托盘以同一今日面板承载查找、计数步进和专注操作。快捷命令令牌只能使用一次，过期后刷新，不重试写入。

### 窗口恢复与操作反馈

桌宠和菜单监听就绪后按需请求摘要，不重播奖励。仅本机领取全勤、建筑竣工的写入回执触发短提示；静默和专注优先。沿用落地回弹，减少动效时静止。搜索框默认聚焦，计数显示当前值与目标。取消滚轮拖动不续滑，跳过落块不补音，回放隐藏即暂停。

智能模式优先已启用且可打扰的桌宠，否则交给 Windows。卡片仅在主动查看单项即时习惯时显示名称，二次点击打卡，改名或记录过期须回主窗。计数、专注与多项走主窗。专注结束由前台提示或后台系统摘要负责，桌宠不叠发。

### Windows 页面切换

原生 WebView2 优先直接提交页面并沿用 D-20261221-004 的新内容入场和指示器节奏，不等待新旧页快照。减少动效、弹窗及隐藏窗口仍不播放。其余环境保留原交叉过渡。对比相同输入序列的提交与帧时间，不把单次结果当作长期帧率保证。

## 取舍与影响面

保留 Tauri 2、React、Zustand、Canvas 及本地存档。先修正已证实的重复投递，不为退出提醒新增服务；Windows 原生操作、通知中心归属必须由安装版独立验证。主窗、辅助窗口与托盘共用同一业务结果。

## 验收

- [ ] 同时 1、3、100 项到期，两轮扫描仅一个批次；贪睡、跨天、完成及开关可回归。
- [ ] 辅助窗口迟到、重载、切换语言、重复请求不丢配置、不多发奖励。
- [ ] 多屏负坐标、缩放、焦点、全屏、锁屏、隐藏恢复与退出实机验证。
- [ ] 对照输入响应、帧时间、长帧、隐藏绘制，验证键盘、减少动效与双语。
