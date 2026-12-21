import {
  effectiveTargetMs,
  isSessionStale,
  EXTEND_MINUTES,
  MAX_EXTENSIONS,
  type FocusSessionLike
} from './focusSession'

export const BREAK_MS = 5 * 60000
export interface FocusPlan {
  rounds: number
  round: number
  confirmedMs: number
  finishBreak: boolean
}

type Planned = FocusSessionLike & { plan?: FocusPlan }

export function readPlan(raw: unknown, targetMs: number): FocusPlan | undefined {
  if (!raw || typeof raw !== 'object') return
  const { rounds, round, confirmedMs, finishBreak } = raw as FocusPlan
  if (
    !Number.isInteger(rounds) ||
    rounds < 1 ||
    rounds > 4 ||
    !Number.isInteger(round) ||
    round < 1 ||
    round > rounds
  )
    return
  const bonus = confirmedMs - (round - 1) * targetMs
  if (
    !Number.isSafeInteger(confirmedMs) ||
    bonus < 0 ||
    bonus > (round - 1) * MAX_EXTENSIONS * EXTEND_MINUTES * 60000 ||
    bonus % (EXTEND_MINUTES * 60000) !== 0
  )
    return
  return { rounds, round, confirmedMs, finishBreak: finishBreak === true }
}

export function nextRound(s: Planned, now: number): Planned | undefined {
  const { plan, targetMs } = s
  if (
    !plan ||
    plan.round >= plan.rounds ||
    now < s.startedAt + effectiveTargetMs(s) ||
    isSessionStale(s, now)
  )
    return
  return {
    startedAt: now + BREAK_MS,
    targetMs,
    plan: { ...plan, round: plan.round + 1, confirmedMs: plan.confirmedMs + effectiveTargetMs(s) }
  }
}

export function restRemaining(s: Planned, now: number) {
  return s.plan && s.plan.round > 1 ? Math.min(BREAK_MS, Math.max(0, s.startedAt - now)) : 0
}

export function earnedMinutes(s: Planned, now: number) {
  const activeMs = Math.min(effectiveTargetMs(s), Math.max(0, now - s.startedAt))
  return Math.max(1, Math.round(((s.plan?.confirmedMs ?? 0) + activeMs) / 60000))
}
