import { afterEach, expect, it } from 'vitest'
import { getTranslation } from '../i18n'
import { normalizeState } from '../storage/adapter'
import { serializeState } from '../store/serializeState'
import { mergeAppState } from '../sync/merge'
import { emptyArchive } from '../testSupport/fixtures'
import { DEFAULT_PET_CONFIG, type PetConfig } from './types'
import {
  claimPetNudge,
  companionMessage,
  nextPetAction,
  NUDGE_INTERVAL,
  PET_BUBBLE_MS,
  petActionFrame,
  tapMessage,
  type PetAction
} from './companion'

const day = '2026-12-21'
const now = new Date(2026, 11, 21, 9).getTime()
const words = getTranslation('zh').pet
const base: PetConfig = { ...DEFAULT_PET_CONFIG, day, total: 3 }
const due = { count: 2, firedAt: now }
const focus = { endsAt: now + 65000, ready: false }
const signal = (patch: Partial<PetConfig>, previous = base) =>
  companionMessage(previous, { ...base, ...patch }, words, now)
afterEach(() => localStorage.removeItem('blockhabit.petNudge.v1'))

it('旧档与异常值默认陪伴，三档设置导出、读取和同步后遵从本机选择', () => {
  const a = emptyArchive()
  expect(normalizeState(a).settings.petMode).toBe('companion')
  expect(
    normalizeState({ ...a, settings: { ...a.settings, petMode: 'other' as never } }).settings
      .petMode
  ).toBe('companion')
  for (const petMode of ['quiet', 'companion', 'lively'] as const) {
    const local = normalizeState(
      JSON.parse(JSON.stringify(serializeState({ ...a, settings: { ...a.settings, petMode } })))
    )
    expect(local.settings.petMode).toBe(petMode)
    expect(mergeAppState(local, normalizeState(a)).settings.petMode).toBe(petMode)
  }
})
it('点按优先显示专注剩余时间，区分休息、未完成和全部完成', () => {
  expect(tapMessage({ ...base, focus }, words, now)).toBe('01:05')
  expect(tapMessage({ ...base, focus }, words, focus.endsAt)).toBe(words.ready)
  expect(tapMessage(base, words, now)).toBe('0/3')
  expect(tapMessage({ ...base, done: 3 }, words, now)).toBe(words.complete)
  expect(tapMessage(DEFAULT_PET_CONFIG, getTranslation('en').pet, now)).toBe('Rest day')
})
it('多项到点只显示数量，重复、过期和未来事件不触发', () => {
  expect(signal({ due })).toEqual({ kind: 'reminder', text: words.due(2) })
  expect(signal({ due }, { ...base, due })).toBeUndefined()
  expect(signal({ due: { ...due, firedAt: now - PET_BUBBLE_MS * 2 } })).toBeUndefined()
  expect(signal({ due: { ...due, firedAt: now + 1 } })).toBeUndefined()
})
it('安静、免打扰和专注中不发主动提醒，延长与到点只显示当前状态', () => {
  expect(signal({ mode: 'quiet', due, done: 1 })).toBeUndefined()
  expect(signal({ reminders: false, due })).toBeUndefined()
  expect(signal({ focus, due })?.text).toBe(words.focusing)
  expect(signal({ focus, due }, { ...base, focus })).toBeUndefined()
  const ready = { endsAt: now, ready: true }
  expect(signal({ focus: ready }, { ...base, focus })?.text).toBe(words.ready)
  expect(signal({ focus: ready }, { ...base, focus: ready })).toBeUndefined()
  expect(signal({ focus }, { ...base, focus: ready })).toBeUndefined()
})
it('同日进度增加才庆祝，重启、跨日、撤销不重播', () => {
  expect(signal({ done: 1, reminders: false })?.text).toBe('1/3')
  expect(signal({ done: 1 }, DEFAULT_PET_CONFIG)).toBeUndefined()
  expect(signal({ done: 1, day: '2026-12-22' })).toBeUndefined()
  expect(signal({ done: 0 }, { ...base, done: 1 })).toBeUndefined()
})
it('白天每小时至多一次，跨重启限两次，到次日重置，存储异常静默', () => {
  const h = NUDGE_INTERVAL
  expect(claimPetNudge(now - 1, day)).toBe(false)
  expect(claimPetNudge(now + 12 * h, day)).toBe(false)
  expect(claimPetNudge(now, day)).toBe(true)
  expect(claimPetNudge(now + h - 1, day)).toBe(false)
  expect(claimPetNudge(now + h, day)).toBe(true)
  expect(claimPetNudge(now + 2 * h, day)).toBe(false)
  expect(claimPetNudge(now + 24 * h, day)).toBe(false)
  expect(claimPetNudge(now + 24 * h, '2026-12-22')).toBe(true)
  localStorage.setItem('blockhabit.petNudge.v1', 'broken')
  expect(claimPetNudge(now, day)).toBe(false)
})
it('只有活泼模式能对未完成事项发额外提醒', () => {
  const nudgeAt = now
  expect(signal({ nudgeAt })).toBeUndefined()
  expect(signal({ mode: 'lively', nudgeAt })?.text).toBe(words.left(3))
  expect(signal({ mode: 'lively', nudgeAt, done: 3 }, { ...base, done: 3 })).toBeUndefined()
  expect(signal({ mode: 'lively', nudgeAt, reminders: false })).toBeUndefined()
})
it('八个动作不连续重复，幅度有界且回到原位', () => {
  const actions: PetAction[] = [
    'look',
    'stretch',
    'hop',
    'nod',
    'sway',
    'doze',
    'peek',
    'doubleHop'
  ]
  for (const action of actions) {
    for (let i = 0; i < 100; i++) {
      const random = () => i / 100
      expect(nextPetAction(action, true, random)).not.toBe(action)
      expect(nextPetAction(action, false, random)).not.toBe('doubleHop')
      const { pose } = petActionFrame(action, i / 100, -1)
      expect(pose.lift).toBeLessThanOrEqual(7)
      expect(Math.abs(pose.turn)).toBeLessThanOrEqual(1)
    }
    const { pose } = petActionFrame(action, 1, 1)
    expect(pose.lift).toBeCloseTo(0)
    expect(pose.turn).toBeCloseTo(0)
    expect(pose.scaleY).toBeCloseTo(1)
  }
})

it('全勤、竣工不重复，静默与专注不庆祝', () => {
  const reward = { kind: 'building' as const, at: now }
  expect(signal({ reward })?.text).toBe('建筑竣工')
  expect(signal({ reward }, { ...base, reward })).toBeUndefined()
  expect(signal({ reward, mode: 'quiet' })).toBeUndefined()
  expect(signal({ reward, focus }, { ...base, focus })).toBeUndefined()
  expect(signal({ reward: { kind: 'attendance', at: now } })?.text).toBe('今日全勤')
})
