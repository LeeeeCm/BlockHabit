/** 无障碍朗读文案 */
export const a11y = {
  unfinishedHabits: '今日还有未完成习惯',
  bottomNav: '底部导航'
}

export const common = {
  cancel: '取消',
  save: '保存',
  delete: '删除',
  restore: '恢复',
  edit: '编辑',
  confirm: '确定',
  complete: '完成',
  skip: '跳过',
  close: '关闭',
  optional: '选填',
  weekdays: ['日', '一', '二', '三', '四', '五', '六'],
  weekdaysShort: ['一', '二', '三', '四', '五', '六', '日'],
  weekdaysSingle: ['一', '二', '三', '四', '五', '六', '日'],
  /** 今日页标题的「月 日」部分（zh: 11 月 10 日 / en: Nov 10） */
  monthDay: (m: number, d: number) => `${m} 月 ${d} 日`,
  /** 今日页标题的星期部分（zh: 周一 / en: Mon） */
  weekdayLabel: (w: string) => `周${w}`,
  timeMinutes: (m: number) => `${m} 分钟`,
  dismiss: '下滑关闭',
  /** 快捷键提示：把标签与键位拼成可读文案（D-20261110-054） */
  shortcut: (label: string, key: string) => `${label}（${key}）`
}

/** 崩溃兜底界面（ErrorBoundary） */
export const errorBoundary = {
  title: '出了点问题',
  body: '界面刚刚遇到一个意外错误。你的数据仍保存在本地，重新加载即可继续。',
  reload: '重新加载',
  export: '导出诊断信息'
}

export const microMood = {
  energetic: '充实',
  hard: '硬啃',
  spark: '灵感',
  calm: '平静',
  grateful: '感恩',
  focused: '专注',
  tired: '疲惫',
  proud: '自豪'
}

/** 心境选择弹窗（D-20261126-118） */
export const moodDialog = {
  title: '今回心境',
  subtitle: '挑一个最贴近此刻的，也可以写自己的。',
  customTitle: '自定义心境',
  customPlaceholder: '例如：有点困，但坚持下来了',
  customSave: '用这个',
  customEmpty: '先写点什么',
  clear: '清除心境',
  tooLong: '最多 12 个字'
}

export const nav = {
  today: '今日',
  build: '建造',
  showcase: '展台',
  stats: '统计'
}

export const titlebar = {
  settings: '设置',
  minimize: '最小化',
  maximize: '最大化',
  restore: '还原',
  close: '关闭'
}

export const tray = {
  tooltipDone: '今日打卡已全部搞定',
  tooltipProgress: (done: number, total: number) => `今日进度 ${done}/${total}`,
  openMain: '展开主窗口',
  quit: '退出应用'
}
