import { expect, it } from 'vitest'
import { nextPetFrameAt } from './petFrameTiming'

it('schedules the next frame immediately while a pose is animated', () => {
  expect(nextPetFrameAt(100, { animationEndsAt: 120, nextEvents: [300], visibleUntil: [] })).toBe(
    100
  )
})

it('sleeps until the earliest event or visible expiry on a resting pose', () => {
  expect(
    nextPetFrameAt(100, { animationEndsAt: 0, nextEvents: [300, 250], visibleUntil: [90, 190] })
  ).toBe(190)
  expect(
    nextPetFrameAt(100, { animationEndsAt: 0, nextEvents: [300, 250], visibleUntil: [90] })
  ).toBe(250)
})

it('requests a frame for a transition that became due in the preceding update', () => {
  expect(
    nextPetFrameAt(200, { animationEndsAt: 0, nextEvents: [180, 300], visibleUntil: [] })
  ).toBe(200)
})
