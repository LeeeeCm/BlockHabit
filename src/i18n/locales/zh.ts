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
  pet: { hint: '桌宠：双击打开主窗，右键打开桌宠设置，拖动可移动' }
}
