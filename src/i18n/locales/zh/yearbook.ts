/** 一键档案包（D-20261110-062） */
export const archive = {
  title: '完整档案包',
  exportBtn: '导出完整档案包',
  exportHint: '把数据、说明和已落成建筑图打包到本地文件夹；不上传，也不含 WebDAV 凭据。',
  preparing: '正在整理档案…',
  progress: (done: number, total: number) => `已生成 ${done}/${total}`,
  success: '档案包已生成',
  fail: '生成失败，已清理未完成文件',
  cancel: '取消',
  cancelled: '已取消，没有留下半成品',
  partialRetry: '重试',
  openDir: '打开档案包',
  browserZipHint: '浏览器预览会下载一个 ZIP 文件',
  contents: '包含 README、manifest、数据 JSON、校验清单与建筑图'
}

/** 建筑档案卡（D-20261110-065） */
export const buildingArchive = {
  entry: '档案',
  title: '建筑档案',
  completedAt: (date: string) => `落成于 ${date}`,
  /** B5：落成日不可考（缺 placedAt 的旧档） */
  unknownDate: '不可考',
  nth: (n: number) => `第 ${n} 座`,
  metrics: {
    blocks: '积木',
    days: '耗时',
    topHabit: '投入最多',
    perfectDays: '全勤日',
    bonusBlocks: '奖励块'
  },
  timeline: '时间线',
  firstBlock: '首块',
  lastBlock: '最后一块',
  percent: (percent: number) => `${percent}%`,
  noteLabel: '奠基石铭言',
  notePlaceholder: '写一句关于这座建筑的话…',
  saveNote: '保存铭言',
  polaroid: '拍立得',
  savePng: '保存档案卡',
  empty: '这座建筑还没有落成',
  close: '关闭',
  topHabitValue: (name: string, blocks: number) => `${name} · ${blocks} 块`,
  daysValue: (days: number) => `${days} 天`
}

/** 落成年鉴（D-20261110-060） */
export const yearbook = {
  title: '落成年鉴',
  entry: '年鉴',
  entryTooltip: '查看这一年的落成年鉴',
  yearTitle: (year: number) => `${year} 年`,
  emptyTitle: '这一年还没有落成',
  emptyBody: '继续积累，下一块积木会把它填满。',
  exportPng: '保存图片',
  copyPng: '复制图片',
  exportMarkdown: '导出 Markdown',
  savedToast: '年鉴已保存',
  copiedToast: '年鉴已复制到剪贴板',
  copyFail: '复制失败，可点击保存图片',
  /** B2：剪贴板不可用时自动降级下载的提示 */
  copyFallbackToast: '剪贴板不可用，已改为下载 PNG',
  sections: {
    overview: '这一年',
    months: '十二个月',
    buildings: '建筑年表',
    shape: '时间形状',
    quote: '当年一句'
  },
  metrics: {
    checkIns: '打卡',
    blocks: '积木',
    buildings: '落成',
    allClear: '全勤',
    longestStreak: '最长连击',
    focusHours: '专注小时',
    notes: '随笔'
  },
  topHabits: '最常打卡',
  busiestPeriod: '最常时段',
  busiestWeekday: '最常星期',
  noData: '暂无数据',
  buildingDate: (date: string) => `落成于 ${date}`,
  quoteFrom: (name: string) => `—— ${name}`,
  coverTitle: 'BLOCKHABIT YEARBOOK',
  monthsLegendLow: '少',
  monthsLegendHigh: '多',
  markdownHeading: (year: number) => `BlockHabit 落成年鉴 · ${year}`,
  streakDays: (n: number) => `${n} 天`,
  focusHoursValue: (n: number) => `${n} 小时`
}
