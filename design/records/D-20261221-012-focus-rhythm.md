---
id: D-20261221-012
date: 2026-12-21
title: 专注习惯的单次计划和轮间休息
status: approved
owner: Codex
surface: [today, mini-widget]
axioms: [A1, A2, A3, A4, A5, A6, A7]
files: [src/components/HabitRow.tsx, src/components/habitrow/HabitFocusSection.tsx, src/components/FocusPlan.tsx, src/store/timerStore.ts, src/app/PetSync.tsx, src/pet/companion.ts, src/i18n/locales/zh/growth.ts, src/i18n/locales/en/growth.ts, src/components/growth.css]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

现有专注只能按习惯预设时长开始。维护者希望能安排番茄钟和休息。

## 设计决定

沿用今日的直接开始和固定卡高。专注按钮旁加计划入口，可选时长和轮数。每轮到点保留延长、确认和取消，可选休息五分钟再继续，也可跳过休息。仅确认时按已有规则合计实际分钟并落块。轮间休息保存在设备本地。专注回看只列已确认的记录。 沿用现有弹窗、分段、按键和 motion-section 动效。间距取既有卡片与控件规格，字号、边线、圆角跟随主题令牌。

## 取舍与被否方案

保留现有导航与计分方式，不添加独立页面、第二套打卡记录或外部服务。

## 影响面

现有 today, mini-widget 界面、双语和回归测试。旧存档无需迁移。

## 验收标准

重启、延长、提前结束、重复点击、跨日与时钟回拨。休息不计分钟，不自动打卡。 检查中英文、窄屏与系统减动。

## 变更履历

- 2026-12-21 created (Codex)
- 2026-12-21 走查后将轮次和到点提示合并入元信息行，休息显示在标题栏下。运行与到点提示分开双语，涉及 HabitRowHeader、today 文案及 FocusRest。
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
