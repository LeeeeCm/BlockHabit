/** 晚间收尾提醒（D-20261110-055） */
export const eveningNudge = {
  settingsTitle: '晚间收尾提醒',
  settingsDesc: '到点提醒你还没完成的事，每天最多一次。',
  settingsTime: '提醒时间',
  settingsTimeNote: '应用运行中生效',
  /** 时间滚轮两列的无障碍名称（D-20261126-115） */
  pickerHour: '提醒时间 小时',
  pickerMinute: '提醒时间 分钟',
  consentTitle: '要每天提醒你收尾吗？',
  consentBody: (time: string) => `默认 ${time}，只在你还有没完成的事时提醒，随时可在设置里关闭。`,
  consentEnable: '开启提醒',
  consentLater: '暂时不用',
  enabledToast: '已开启晚间收尾提醒',
  notificationBody: (pending: number) => `还有 ${pending} 件没落块，今天还没收尾。`
}

/** 习惯到点提醒 */
export const reminder = {
  quick: {
    details: '查看详情',
    channel: '后台提醒方式',
    smart: '智能',
    system: '系统',
    card: '卡片',
    pet: '桌宠',
    silent: '仅应用内',
    hide: '隐藏一小时',
    quiet: '静默一小时',
    title: '今日快捷操作',
    back: '返回',
    search: '查找习惯',
    none: '没有匹配的习惯',
    empty: '今天没有待办',
    loading: '正在读取今日习惯',
    retry: '重新读取',
    stale: '状态已更新，请重新选择。',
    check: '打卡',
    step: '加一次',
    start: '开始专注',
    finish: '确认完成',
    extend: '延长 5 分钟',
    cancel: '取消专注',
    later: '稍后提醒'
  },
  /** 系统通知正文：首次提醒 */
  startBody: (name: string) => `该开始「${name}」了`,
  /** 系统通知正文：截止临近催促 */
  dueSoonBody: (name: string) => `「${name}」的提醒窗口快关了，抓紧开始 ⏳`,
  dialogTitle: '到点提醒',
  /** 条目时间行："开始 21:30" */
  startLabel: (time: string) => `开始 ${time}`,
  /** 条目时间行："截止 23:00" */
  endLabel: (time: string) => `截止 ${time}`,
  minutesLeft: (n: number) => `距截止还有 ${n} 分钟`,
  dueSoonBadge: '临近截止',
  startBtn: '开始打卡',
  snoozeBtn: '稍后提醒',
  snoozedToast: (n: number) => `${n} 分钟后再提醒`,
  snoozeLimitToast: '今天的贪睡次数已用完',
  skipBtn: '跳过今天',
  skippedToast: '今天不再提醒这个习惯',
  /** Today 页横幅标题 */
  bannerTitle: (count: number) => `${count} 个习惯在等你开始`,
  bannerHint: '积木在等它落位'
}
