import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  playSnapSound,
  playJellySound,
  playCelebrationSound,
  playComboChime,
  setSoundMuted,
  _resetAudioContextForTest
} from './sound'

describe('Web Audio sound synthesis', () => {
  let origAudioContext: typeof window.AudioContext
  beforeEach(() => {
    _resetAudioContextForTest()
    setSoundMuted(false)
    origAudioContext = window.AudioContext
  })

  afterEach(() => {
    _resetAudioContextForTest()
    window.AudioContext = origAudioContext
    setSoundMuted(false)
  })

  it('skips audio playback when muted', () => {
    const resumeSpy = vi.fn().mockResolvedValue(undefined)
    window.AudioContext = class MockAudioContext {
      state = 'running'
      currentTime = 0
      destination = {}
      resume = resumeSpy
      createOscillator = vi.fn()
      createGain = vi.fn()
      createBiquadFilter = vi.fn()
    } as unknown as typeof window.AudioContext

    setSoundMuted(true)
    playSnapSound()
    playJellySound()
    playCelebrationSound()
    playComboChime()

    expect(resumeSpy).not.toHaveBeenCalled()
  })

  it('calls resume when context state is suspended', async () => {
    const resumeSpy = vi.fn().mockResolvedValue(undefined)
    const startSpy = vi.fn()

    window.AudioContext = class MockAudioContext {
      state = 'suspended'
      currentTime = 0
      destination = {}
      resume = resumeSpy.mockImplementation(async () => {
        this.state = 'running'
      })
      createOscillator() {
        return {
          type: 'sine',
          frequency: {
            setValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
            linearRampToValueAtTime: vi.fn()
          },
          connect: vi.fn(),
          start: startSpy,
          stop: vi.fn()
        }
      }
      createGain() {
        return {
          gain: {
            setValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
            linearRampToValueAtTime: vi.fn()
          },
          connect: vi.fn()
        }
      }
      createBiquadFilter() {
        return {
          type: 'lowpass',
          frequency: { setValueAtTime: vi.fn() },
          connect: vi.fn()
        }
      }
    } as unknown as typeof window.AudioContext

    playSnapSound('walnut')
    await vi.waitFor(() => {
      expect(resumeSpy).toHaveBeenCalled()
    })
  })

  it('silently skips without throwing if resume rejects', async () => {
    const resumeSpy = vi.fn().mockRejectedValue(new Error('Autoplay blocked'))
    const startSpy = vi.fn()

    window.AudioContext = class MockAudioContext {
      state = 'suspended'
      currentTime = 0
      destination = {}
      resume = resumeSpy
      createOscillator() {
        return { start: startSpy }
      }
      createGain = vi.fn()
    } as unknown as typeof window.AudioContext

    expect(() => {
      playSnapSound('walnut')
    }).not.toThrow()

    await vi.waitFor(() => {
      expect(resumeSpy).toHaveBeenCalled()
    })
    expect(startSpy).not.toHaveBeenCalled()
  })
})

describe('音频空闲挂起生命周期（D-20261213-007）', () => {
  let origAudioContext: typeof window.AudioContext
  let suspendSpy: ReturnType<typeof vi.fn<() => Promise<void>>>
  let ctorSpy: ReturnType<typeof vi.fn<() => void>>
  let resumeSpy: ReturnType<typeof vi.fn<() => Promise<void>>>
  let startSpy: ReturnType<typeof vi.fn<() => void>>
  let ctxState: string

  function installMockCtx() {
    ctxState = 'running'
    ctorSpy = vi.fn()
    resumeSpy = vi.fn()
    startSpy = vi.fn()
    suspendSpy = vi.fn().mockImplementation(async () => {
      ctxState = 'suspended'
    })
    window.AudioContext = class MockAudioContext {
      constructor() {
        ctorSpy()
      }
      state = ctxState
      currentTime = 0
      sampleRate = 44100
      destination = {}
      createBuffer(channels: number, length: number) {
        void channels
        return { getChannelData: () => new Float32Array(length) }
      }
      createBufferSource() {
        return { buffer: null, connect: vi.fn(), start: startSpy, stop: vi.fn() }
      }
      resume = resumeSpy.mockImplementation(async () => {
        this.state = 'running'
      })
      suspend = suspendSpy.mockImplementation(async () => {
        this.state = 'suspended'
      })
      createOscillator() {
        return {
          type: 'sine',
          frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
          connect: vi.fn(),
          start: startSpy,
          stop: vi.fn()
        }
      }
      createGain() {
        return {
          gain: { value: 1, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
          connect: vi.fn()
        }
      }
      createBiquadFilter() {
        return { type: 'lowpass', frequency: { setValueAtTime: vi.fn() }, connect: vi.fn() }
      }
    } as unknown as typeof window.AudioContext
  }

  beforeEach(() => {
    vi.useFakeTimers()
    _resetAudioContextForTest()
    setSoundMuted(false)
    origAudioContext = window.AudioContext
    installMockCtx()
  })

  afterEach(() => {
    _resetAudioContextForTest()
    window.AudioContext = origAudioContext
    setSoundMuted(false)
    vi.useRealTimers()
  })

  it('播放后空闲 2s 自动挂起；期间再播会推后挂起时机', async () => {
    playSnapSound()
    await vi.advanceTimersByTimeAsync(150)
    expect(suspendSpy).not.toHaveBeenCalled()
    // 1.5s 时再播一次 → 挂起截止时间应推后
    await vi.advanceTimersByTimeAsync(1500)
    playSnapSound()
    await vi.advanceTimersByTimeAsync(1500)
    // 距第一次播放已 3s+，但距第二次仅 1.5s → 尚未挂起
    expect(suspendSpy).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(600)
    expect(suspendSpy).toHaveBeenCalled()
  })

  it('挂起后下次播放先恢复再发声', async () => {
    playSnapSound()
    await vi.advanceTimersByTimeAsync(150)
    await vi.advanceTimersByTimeAsync(2100)
    expect(suspendSpy).toHaveBeenCalled()
    // 同一实例上计数：全程只有一个上下文
    expect(ctorSpy).toHaveBeenCalledTimes(1)
    const startsBefore = startSpy.mock.calls.length
    playSnapSound()
    await vi.advanceTimersByTimeAsync(150)
    // 挂起后 resume 恰好一次，且新的发声（start）排在 resume 之后
    expect(resumeSpy).toHaveBeenCalledTimes(1)
    expect(startSpy.mock.calls.length).toBeGreaterThan(startsBefore)
    expect(startSpy.mock.invocationCallOrder[startSpy.mock.calls.length - 1]).toBeGreaterThan(
      resumeSpy.mock.invocationCallOrder[0]
    )
  })

  it('首次延后创建期间的两个并发调用都发声，只构造一个上下文', async () => {
    // 模拟有用户手势能力的前台环境 → 首次创建推迟到绘制之后
    Object.defineProperty(navigator, 'userActivation', {
      value: { isActive: true },
      configurable: true
    })
    try {
      playSnapSound()
      playSnapSound()
      // 两次调用都在等待绘制后的创建点；推进定时器让两者都落地
      await vi.advanceTimersByTimeAsync(200)
      expect(ctorSpy).toHaveBeenCalledTimes(1)
      // 两次播放各自发声（classic 材质每次 = 噪声源 start + 振荡器 start，共 4 次 start）
      expect(startSpy).toHaveBeenCalledTimes(4)
    } finally {
      Reflect.deleteProperty(navigator, 'userActivation')
    }
  })
})
