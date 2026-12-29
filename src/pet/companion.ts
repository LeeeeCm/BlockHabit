import { todayKey } from '../logic/dates'
import { formatRemaining } from '../logic/focusSession'
import { PET_REST_POSE, type PetPose } from '../render/petMotion'
import type { PetMood } from '../render/petCanvas'
import type { TranslationSchema } from '../i18n'
import type { PetConfig } from './types'

const NUDGE_KEY = 'blockhabit.petNudge.v1'
export const NUDGE_INTERVAL = 60 * 60 * 1000
export const PET_BUBBLE_MS = 2600

/** 主动提醒仅记本机节流信息，存储不可用时不发。 */
export function claimPetNudge(now: number, day: string): boolean {
  const time = new Date(now)
  if (time.getHours() < 9 || time.getHours() >= 21 || todayKey(time) !== day) return false
  try {
    const last = JSON.parse(localStorage.getItem(NUDGE_KEY) ?? 'null')
    const count = last?.day === day ? last.count : 0
    if (last && now - last.at < NUDGE_INTERVAL) return false
    if (!Number.isInteger(count) || count < 0 || count >= 2) return false
    localStorage.setItem(NUDGE_KEY, JSON.stringify({ day, at: now, count: count + 1 }))
    return true
  } catch {
    return false
  }
}

type Words = TranslationSchema['pet']

export function tapMessage(config: PetConfig, words: Words, now: number): string {
  if (config.focus) {
    const rest = config.focus.restUntil
    if (rest && rest > now) return words.breakTime(formatRemaining(rest - now))
    const remaining = config.focus.endsAt - now
    return config.focus.ready || remaining <= 0 ? words.ready : formatRemaining(remaining)
  }
  if (config.total === 0) return words.rest
  return config.done === config.total ? words.complete : `${config.done}/${config.total}`
}

/** 状态变化触发一次，重复广播和恢复已有进度不重播。 */
export function companionMessage(
  previous: PetConfig,
  config: PetConfig,
  words: Words,
  now: number
) {
  if (config.mode === 'quiet') return
  const { focus, due, reminders, nudgeAt } = config
  if (
    config.focusToast !== false &&
    focus?.ready &&
    !previous.focus?.ready &&
    reminders !== false &&
    now >= focus.endsAt &&
    now - focus.endsAt < PET_BUBBLE_MS * 2
  )
    return { text: words.ready, kind: 'focus' } as const
  if (focus && !focus.ready) {
    if (
      focus.restUntil &&
      focus.restUntil > now &&
      focus.restUntil !== previous.focus?.restUntil &&
      reminders !== false
    )
      return {
        text: words.breakTime(formatRemaining(focus.restUntil - now)),
        kind: 'focus'
      } as const
    if (!previous.focus && reminders !== false)
      return { text: words.focusing, kind: 'focus' } as const
    return
  }
  const reward = config.reward
  if (
    !focus &&
    reward &&
    reward.at !== previous.reward?.at &&
    config.day === previous.day &&
    now >= reward.at &&
    now - reward.at < PET_BUBBLE_MS
  )
    return { text: words[reward.kind], kind: 'progress' } as const
  if (config.total > 0 && config.day === previous.day && config.done > previous.done) {
    return { text: `${config.done}/${config.total}`, kind: 'progress' } as const
  }
  if (reminders === false || focus) return
  if (
    due &&
    due.firedAt !== previous.due?.firedAt &&
    now >= due.firedAt &&
    now - due.firedAt < PET_BUBBLE_MS * 2
  ) {
    return { text: words.due(due.count), kind: 'reminder' } as const
  }
  if (
    config.mode === 'lively' &&
    nudgeAt &&
    nudgeAt !== previous.nudgeAt &&
    now >= nudgeAt &&
    now - nudgeAt < PET_BUBBLE_MS &&
    config.done < config.total
  ) {
    return { text: words.left(config.total - config.done), kind: 'nudge' } as const
  }
}

const actions = ['look', 'stretch', 'hop', 'nod', 'sway', 'doze', 'peek', 'doubleHop'] as const
export type PetAction = (typeof actions)[number]

export function nextPetAction(
  previous: PetAction,
  lively: boolean,
  random = Math.random
): PetAction {
  const choices = actions.filter(
    (action) => action !== previous && (lively || action !== 'doubleHop')
  )
  return choices[Math.floor(random() * choices.length)]
}

export function petActionFrame(action: PetAction, progress: number, direction: 1 | -1) {
  const t = Math.max(0, Math.min(1, progress))
  const arc = Math.sin(Math.PI * t)
  const wave = Math.sin(2 * Math.PI * t)
  const pose: PetPose = { ...PET_REST_POSE }
  let mood: PetMood = 'idle'
  switch (action) {
    case 'look':
      pose.turn = direction * arc * 0.35
      break
    case 'stretch':
      pose.lift = arc * 2
      pose.scaleX = 1 - arc * 0.04
      pose.scaleY = 1 + arc * 0.07
      mood = 'happy'
      break
    case 'hop':
      pose.lift = arc * 7
      break
    case 'doubleHop':
      pose.lift = Math.abs(wave) * (t < 0.5 ? 7 : 2)
      mood = 'happy'
      break
    case 'nod':
      pose.scaleX = 1 + wave * wave * 0.04
      pose.scaleY = 1 - wave * wave * 0.07
      mood = 'happy'
      break
    case 'sway':
      pose.turn = direction * wave * 0.35
      pose.lift = wave * wave * 2
      break
    case 'doze':
      pose.scaleY = 1 - arc * 0.07
      pose.scaleX = 1 + arc * 0.04
      if (arc > 0.35) mood = 'focus'
      break
    case 'peek':
      pose.turn = direction * arc * arc
      if (arc > 0.35) mood = 'ready'
      break
  }
  return { pose, mood, hopping: action === 'hop' || action === 'doubleHop' }
}

export type PetControl = 'press' | 'drag' | 'land' | 'hover' | 'rest'

export function petControl(input: {
  pressed: boolean
  moved: boolean
  hovering: boolean
  landing: boolean
  calm: boolean
  menu: boolean
  reduced: boolean
}): PetControl {
  if (input.reduced || input.menu) return 'rest'
  if (input.pressed) return input.moved ? 'drag' : 'press'
  if (input.landing) return 'land'
  return input.hovering && !input.calm ? 'hover' : 'rest'
}
