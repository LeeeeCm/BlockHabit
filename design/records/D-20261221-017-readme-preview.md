---
id: D-20261221-017
date: 2026-12-21
title: 双语项目首页简化与运行画面预览
status: approved
owner: Codex
surface: [global]
axioms: [A1, A3, A4, A6, A7]
files: [README.md, README.zh-CN.md, docs/README.md, docs/guide.md, docs/guide.zh-CN.md]
supersedes: []
reviewer: LeeCM
---

## 背景与问题

仓库首页在用户看到核心体验前列出大量目录、技术标签与实现说明，缺少对打卡、建造和展示的直观说明。

## 设计决定

首页用一句话解释习惯打卡与积木的关系，提供清晰的 Windows 和实验性 macOS 入口。用生产前端的真实截图说明玩法，中文和英文分别展示各自界面。明确演示数据来源。功能细节、开发与故障排查保留在独立指南。

## 取舍与被否方案

不使用概念效果图或真实用户存档。减少首页重复段落，保留文档和语言入口。沿用应用的品牌与渲染。

## 影响面

仓库首页与静态文档资产，不改变客户端或发布包。

## 验收标准

检查中英文、图片可读性、相对链接和发布地址。确认无个人信息及非示例数据。

## 变更履历

- 2026-12-21 created (Codex)
- 2026-12-26 人类审核通过（reviewer = LeeCM）：按维护者确认，status proposed → approved，正文未改。
