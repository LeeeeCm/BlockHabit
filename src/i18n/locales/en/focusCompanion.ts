import type { TranslationSchema } from '../../types'

/** Focus companion (D-20261110-064) */
export const focusCompanion: TranslationSchema['focusCompanion'] = {
  start: 'Start focus',
  startHint:
    'Start from Today or the desk toy; timing keeps running on real time even if the app is closed.',
  focusing: 'Focusing',
  ready: 'Time is up; confirm to place the block',
  notificationBody: (name) => `Focus time for "${name}" is up. Confirm to place the block.`
}
