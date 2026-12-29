import { growth } from './zh/growth'
import {
  a11y,
  common,
  errorBoundary,
  microMood,
  moodDialog,
  nav,
  titlebar,
  tray
} from './zh/common'
import { blockDrop, guide, templates, today, todayBrief } from './zh/today'
import { blueprints, build, gallery, polaroid, showcase } from './zh/build'
import { poster, reflections, stats } from './zh/stats'
import { habitDialog } from './zh/habitDialog'
import { settings } from './zh/settings'
import { eveningNudge, reminder } from './zh/reminders'
import { archive, buildingArchive, yearbook } from './zh/yearbook'
import { focusCompanion } from './zh/focusCompanion'

export const zh = {
  common,
  a11y,
  nav,
  titlebar,
  today,
  blockDrop,
  build,
  showcase,
  stats,
  habitDialog,
  gallery,
  polaroid,
  settings,
  reminder,
  blueprints,
  tray,
  errorBoundary,
  microMood,
  moodDialog,
  reflections,
  poster,
  todayBrief,
  templates,
  guide,
  eveningNudge,
  yearbook,
  archive,
  buildingArchive,
  focusCompanion,
  growth,
  pet: {
    breakTime: (time: string) => '休息 ' + time,
    hint: '单击看进度，双击打开主窗，右键打开快捷菜单，拖动可移动',
    mode: '陪伴方式',
    quiet: '安静',
    companion: '陪伴',
    lively: '活泼',
    quietHint: '原地眨眼，点按时回应。桌宠不主动提醒，原有系统提醒照常。',
    companionHint: '偶尔活动，提醒到点的习惯。专注时安静等候，结束时提醒你确认。',
    livelyHint:
      '动作更丰富。每天 9 至 21 点，也会提醒没有设时间的待办，至少间隔一小时，每天最多两次。',
    due: (n: number) => n + ' 项到点',
    left: (n: number) => '还剩 ' + n + ' 项',
    ready: '专注到点',
    focusing: '陪你专注',
    complete: '今日已完成',
    building: '建筑竣工',
    attendance: '今日全勤',
    rest: '今天休息',
    muted: '免打扰已开启，桌宠不会主动提醒。'
  }
}
