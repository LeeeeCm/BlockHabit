export const blockDrop = {
  plusOne: '+1 积木',
  completedHabit: (name: string) => `已完成「${name}」`,
  skip: '跳过动画',
  progress: (p: number, t: number, pct: number) => `进度 ${p} / ${t} 块 (${pct}%)`,
  completedBlueprint: (name: string) => `「${name}」落成！`,
  /** F1：第一块积木落下的专属说明 */
  firstBlockHint: '这是你的第一块积木 —— 它会出现在「建造」页的桌子上，往后的每块都会拼在它旁边。'
}

/** 页面提示（D-20261110-054） */
export const guide = {
  buildTitle: '这是你的工地',
  buildBody: '滚轮缩放、拖拽平移；落下的积木会按蓝图逐块咬合。',
  showcaseTitle: '展台沙盘',
  showcaseBody: '拖动建筑换位置，点一下它会打开落成纪念相纸。',
  statsTitle: '这是你的时间形状',
  statsBody: '灰阶越深，那天完成得越多；点格子可以看那一天。',
  gotIt: '知道了',
  replayTitle: '页面提示',
  replay: '重看页面提示',
  replayToast: '页面提示会在下次进入时重新出现'
}

/** 习惯模板（D-20261110-053） */
export const templates = {
  title: '或者，从这些开始',
  hint: '点一下就能建好，之后随时可改。',
  water: '喝水',
  read: '阅读',
  walk: '走动',
  sleep: '早睡',
  ledger: '记账',
  created: (name: string) => `已建好「${name}」，点卡片完成第一次打卡。`
}

export const today = {
  emptyHint: (bp: string) =>
    `还没有习惯。点右上角 + 创建第一个，\n每完成一个习惯即可为「${bp}」掉落一块积木。`,
  newHabit: '新建习惯',
  archivedCount: (c: number) => `已归档 · ${c}`,
  archiveHabit: '归档习惯',
  collapse: '收起 ▴',
  expand: '展开 ▾',
  deleteConfirmTitle: '删除习惯',
  deleteConfirmMsg: (name: string) =>
    `确定要删除「${name}」吗？它的打卡记录将一并删除，此操作不可恢复。`,
  checkedInToast: (name: string) => `「${name}」已打卡`,
  streakBonusToast: (days: number) => `连击 ${days} 天！这块积木是点缀色奖励块`,
  periods: {
    any: '任意时段',
    morning: '早晨',
    afternoon: '午后',
    evening: '夜晚'
  },
  restDay: '今日免战',
  resilienceContinuation: '连胜保护 · 昨日休整已接续',
  weekMissed: '本周已无法达标',
  freqDaily: '每天',
  freqWeekdays: '工作日',
  freqWeekends: '周末',
  freqCustom: (days: string[]) => `周${days.join('、')}`,
  freqWeekly: (times: number) => `每周 ${times} 次`,
  freqWeeklyProgress: (done: number, times: number) => `每周 ${done}/${times} 次`,
  weekQuotaMet: '本周已达标',
  instantCheckIn: '瞬时打卡',
  targetMinutes: (min: number) => `${min} 分钟`,
  focus: '专注',
  cancelTimer: '放弃',
  earlyFinish: '提前打卡',
  earlyConfirmMsg: (mins: number) =>
    `当前专注时长已超过 20%（已专注 ${mins} 分钟），确定提前结算打卡吗？`,
  checkInTooltip: '点击完成打卡',
  undoTooltip: '已完成，点击可撤销打卡',
  undoConfirmTitle: '撤销打卡',
  undoConfirmBody: '撤销后今日打卡将被移除，对应积木回收，连击与全勤奖励同步重算。确定撤销吗？',
  undoConfirmAction: '撤销打卡',
  timingTooltip: '倒计时进行中',
  completedPill: '已完成',
  readyToFinish: '已满 80%，可直接完成打卡',
  fullCard: {
    title: '今日全勤大满贯！',
    subtitlePlaced: '今日专属全勤奖励积木已落位',
    subtitlePending: '所有在册习惯已全部打卡完成，可领取 1 块全勤奖励积木',
    claimToast: '已领取今日全勤奖励积木！',
    /** B4：领取失败的三种原因，各给一句话 */
    claimFailIncomplete: '还有习惯没完成，先补齐再领',
    claimFailAlready: '今天的全勤积木已经领过了',
    claimFailNoHabits: '还没有可统计的习惯',
    /** B4：连击里程碑让这块全勤积木变成点缀色奖励块时的补充说明 */
    claimBonusToast: '连击里程碑：这块是点缀色奖励块',
    bonusHabitName: '每日全勤大满贯',
    /** 打卡存在但习惯已被删除时的气泡名 */
    deletedHabitName: '已删除习惯',
    claimBtn: '领取全勤积木',
    claimed: '已领全勤'
  },
  view3dModel: '前往建造页面查看 3D 模型',
  filterAll: '全部',
  /** F2：当前蓝图已落成但还有下一座时的提示 */
  activeCompleteNoBlock: '当前蓝图已落成，去「建造」开始下一座吧',
  /** F2：全部蓝图落成后，打卡不再产块时的提示 */
  allBlueprintsDone: '所有蓝图已落成 —— 打卡仍会记录，但不再产生新积木',
  startJourney: '开启第一块积木的专注旅途',
  /** F1 首启三步引导 */
  onboardingStep1Title: '建第一个习惯',
  onboardingStep1Body: '从一件 30 秒就能完成的小事开始：喝一杯水、读一页书。',
  onboardingStep2Title: '打一次卡',
  onboardingStep2Body: '第一块积木会落在你的桌子上，位置就对应它的那一天。',
  onboardingStep3Title: '看它长起来',
  onboardingStep3Body: '每多一天就多一块；这张桌子拼满了，就换下一件作品。',
  onboardingSeeBuild: '看看建造页',
  inRestPeriod: '晨雾休整期 (今日打卡接续)',
  unpinHabit: '取消置顶',
  pinHabit: '置顶习惯',
  addReflectionPlaceholder: '添加打卡随笔...',
  focusedMinutes: (min: number) => `已专注 ${min} 分钟`
}

/** 今日简报（D-20261110-052） */
export const todayBrief = {
  greetings: {
    night: '夜深了',
    morning: '早上好',
    noon: '中午好',
    afternoon: '下午好',
    evening: '晚上好'
  },
  idle: (total: number) => `今天 ${total} 件，一件一件来。`,
  inProgress: (done: number, total: number, pending: number) =>
    `已完成 ${done}/${total}，还有 ${pending} 件没落块。`,
  milestone: (blueprint: string, remaining: number) => `《${blueprint}》还差 ${remaining} 块落成`,
  nextReady: (blueprint: string) => `下一座《${blueprint}》已就绪`,
  startFirst: '开始第一个',
  viewBuild: '去建造页看看'
}
