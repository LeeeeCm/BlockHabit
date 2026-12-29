import { act } from 'react'
import { it, expect, vi } from 'vitest'
import { renderReact } from '../testSupport/react'
import { BlockDropModal } from './BlockDropModal'
import { getBlueprint } from '../logic/blueprints'
const sound = vi.hoisted(() => vi.fn())
vi.mock('../audio/sound', () => ({ playJellySound: sound, playSnapSound: vi.fn() }))
vi.mock('../render/BuildScene', () => ({
  BuildScene: ({ onAnimated }: { onAnimated: () => void }) => (
    <button id="land" onClick={onAnimated} />
  )
}))
it('跳过后迟到的落地回调不会响铃或重新聚焦', () => {
  const v = renderReact(
    <BlockDropModal
      blueprint={getBlueprint('plant')}
      placedCount={1}
      complete={false}
      habitName="Reading"
      checkInId="entry"
      onClose={() => {}}
    />
  )
  try {
    act(() => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    })
    expect(document.querySelector('.drop-overlay.closing')).toBeTruthy()
    act(() => document.querySelector<HTMLButtonElement>('#land')!.click())
    expect(sound).not.toHaveBeenCalled()
  } finally {
    v.unmount()
  }
})
