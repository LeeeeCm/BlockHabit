/// <reference types="vitest/jsdom" />
import { expect, it } from 'vitest'

it('uses the current jsdom window for Web Storage', () => {
  expect(globalThis.localStorage).toBe(jsdom.window.localStorage)
  expect(globalThis.sessionStorage).toBe(jsdom.window.sessionStorage)
})
