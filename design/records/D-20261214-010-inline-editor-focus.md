---
id: D-20261214-010
date: 2026-12-14
title: 随笔和档案铭言退出编辑后归还键盘焦点
status: approved
owner: Codex
surface: [today, gallery]
axioms: [A5, A6]
files: [src/components/HabitRow.tsx, src/components/habitrow/HabitReflectionSection.tsx, src/components/BuildingArchiveModal.tsx, src/components/HabitRow.note.test.tsx, src/components/BuildingArchiveModal.test.tsx]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

在独立 Chromium 中确认随笔与档案铭言保存只写一次，但输入框消失后焦点落在页面主体。档案铭言保存后键盘焦点甚至会退出仍打开的弹层。随笔输入框回车还需在焦点返回前消费本次默认激活，以免再次打开编辑。

## 决定与取舍

仅在显式保存或键盘退出就地编辑时，将焦点还给重新出现的随笔摘要或铭言编辑按钮。点击随笔区域外退出继续遵从点击目标。保留输入法组合行为、已有可见焦点样式、手动键盘操作和各自保存语义，不增加全局键盘监听或延迟。

## 验收

- 编辑习惯、随笔、心境与取消或确认撤销均无额外激活。随笔保存后焦点在对应摘要，可再次用回车主动编辑。
- 档案铭言使用 Ctrl 或 Command 加 Enter 保存，焦点回到弹层内的编辑按钮，不额外产生打卡或奖励。
- 输入法组合回车不提交。外部点击不被抢焦。D-20261214-005 至 009 的委托保留决定不视为本项批准，待人工审核。

## 变更履历

- 2026-12-14 两处共享 src/components/useInlineEditorFocus.ts，在当前编辑入口重新挂载时消费一次还焦请求。

- 2026-12-14，Orca 任务 task_503a6e6c1391，组长依用户委托决定保留本项实现。仍为 proposed，未代签真人评审。

- 2026-12-18 维护者 LeeCM 确认同意本方案，状态更新为 approved。
