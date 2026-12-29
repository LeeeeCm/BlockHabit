import type { TranslationSchema } from '../../types'

export const reminder: TranslationSchema['reminder'] = {
  quick: {
    details: 'View details',
    channel: 'Background reminders',
    smart: 'Smart',
    system: 'System',
    card: 'Card',
    pet: 'Pet',
    silent: 'In-app only',
    hide: 'Hide for 1 hour',
    quiet: 'Mute for 1 hour',
    title: 'Today’s actions',
    back: 'Back',
    search: 'Find a habit',
    none: 'No matches',
    empty: 'Nothing due today',
    loading: 'Loading habits',
    retry: 'Try again',
    stale: 'Things changed. Choose again.',
    check: 'Check in',
    step: 'Add one step',
    start: 'Start focus',
    finish: 'Confirm',
    extend: 'Add 5 min',
    cancel: 'Cancel focus',
    later: 'Snooze'
  },
  startBody: (name) => `Time to start "${name}"`,
  dueSoonBody: (name) => `"${name}" reminder window is closing — start now ⏳`,
  dialogTitle: 'Reminder',
  startLabel: (time) => `Start ${time}`,
  endLabel: (time) => `End ${time}`,
  minutesLeft: (n) => `${n} min left before the window closes`,
  dueSoonBadge: 'Due soon',
  startBtn: 'Start now',
  snoozeBtn: 'Snooze',
  snoozedToast: (n) => `Remind you again in ${n} minutes`,
  snoozeLimitToast: 'No snoozes left for today',
  skipBtn: 'Skip today',
  skippedToast: "Won't remind you about this habit today",
  bannerTitle: (count) => `${count} habit${count > 1 ? 's' : ''} waiting to start`,
  bannerHint: 'The bricks are waiting'
}

/** Evening wrap-up reminder (D-20261110-055) */
export const eveningNudge: TranslationSchema['eveningNudge'] = {
  settingsTitle: 'Evening wrap-up reminder',
  settingsDesc: 'One reminder a day when habits are still open.',
  settingsTime: 'Reminder time',
  settingsTimeNote: 'Works while the app is running',
  pickerHour: 'Reminder time, hours',
  pickerMinute: 'Reminder time, minutes',
  consentTitle: 'Want a daily wrap-up reminder?',
  consentBody: (time) =>
    `Defaults to ${time}. Only when habits are still open. You can turn it off anytime.`,
  consentEnable: 'Enable reminder',
  consentLater: 'Not now',
  enabledToast: 'Evening reminder enabled',
  notificationBody: (pending) =>
    `${pending} ${pending > 1 ? 'habits are' : 'habit is'} still open. Time to wrap up.`
}
