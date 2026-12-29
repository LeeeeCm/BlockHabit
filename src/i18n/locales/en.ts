import { growth } from './en/growth'
import type { TranslationSchema } from '../types'
import {
  a11y,
  common,
  errorBoundary,
  microMood,
  moodDialog,
  nav,
  titlebar,
  tray
} from './en/common'
import { blockDrop, guide, templates, today, todayBrief } from './en/today'
import { blueprints, build, gallery, polaroid, showcase } from './en/build'
import { poster, reflections, stats } from './en/stats'
import { habitDialog } from './en/habitDialog'
import { settings } from './en/settings'
import { eveningNudge, reminder } from './en/reminders'
import { archive, buildingArchive, yearbook } from './en/yearbook'
import { focusCompanion } from './en/focusCompanion'

export const en = {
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
    breakTime: (time: string) => 'Rest ' + time,
    hint: 'Click for progress, double-click to open, right-click for quick actions, or drag to move',
    mode: 'Pet behavior',
    quiet: 'Quiet',
    companion: 'Companion',
    lively: 'Playful',
    quietHint:
      'Stays put, blinks and responds to clicks. Pet reminders are off. System reminders are unchanged.',
    companionHint:
      'Moves occasionally, signals scheduled habits and waits quietly until your focus session ends.',
    livelyHint:
      'More playful moves. Also nudges you about unscheduled habits from 9 am to 9 pm, at most twice a day and at least an hour apart.',
    due: (n) => n + ' due',
    left: (n) => n + ' left',
    ready: 'Time’s up',
    focusing: 'Focus time',
    complete: 'All done',
    building: 'Built!',
    attendance: 'Day claimed',
    rest: 'Rest day',
    muted: 'Do not disturb is on. Pet reminders are paused.'
  }
} satisfies TranslationSchema
