import { useEffect, useRef, useState } from 'react'
import { currentMonitor, getCurrentWindow, LogicalPosition } from '@tauri-apps/api/window'
import { emitTo, listen } from '@tauri-apps/api/event'
import { getTranslation, type Language } from '../i18n'
import {
  companionMessage,
  petControl,
  nextPetAction,
  petActionFrame,
  PET_BUBBLE_MS,
  tapMessage,
  type PetAction
} from './companion'
import { paletteFromDocument, deriveShadingForColor } from '../render/isoColor'
import { paintPet, petStageFloor, type PetMood } from '../render/petCanvas'
import { PET_REST_POSE, petHopPose, PET_AIR_MS, PET_SETTLE_MS } from '../render/petMotion'
import { DEFAULT_PET_CONFIG, petSizeScale, type PetConfig } from './types'
import {
  PET_EDGE_MARGIN,
  PET_SIZE,
  clampPetPosition,
  defaultPetPosition,
  nextMoveDelay,
  stepPetWalk,
  type PetPoint,
  type PetWorkArea
} from '../platform/petMotion'
import { loadPetPosition, savePetPosition } from '../platform/windowLayout'
import { isTauriRuntime } from '../platform/runtime'
import { petOpenMain, setPetHitTop, togglePetMenu } from '../platform/petWindow'
import { nextPetFrameAt } from './petFrameTiming'
import { BUBBLE_HEIGHT, petEdge, petTravelArea, petWindowY, wasPetAtTop } from './petEdge'
import './petWindow.css'

function drawBubble(
  ctx: CanvasRenderingContext2D,
  width: number,
  y: number,
  text: string,
  alpha: number,
  palette: { top: string; ink: string }
): void {
  if (!text || alpha <= 0) return
  ctx.save()
  ctx.globalAlpha = Math.min(1, alpha)
  ctx.font = '600 10px "Rubik", "MiSans", sans-serif'
  const bubbleWidth = Math.min(width - 4, Math.max(30, ctx.measureText(text).width + 16))
  const x = width / 2 - bubbleWidth / 2
  ctx.fillStyle = palette.top
  ctx.strokeStyle = palette.ink
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.roundRect(x, y, bubbleWidth, BUBBLE_HEIGHT, BUBBLE_HEIGHT / 2)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = palette.ink
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  if (ctx.measureText(text).width > bubbleWidth - 16) {
    ctx.fillText(text, width / 2, y + BUBBLE_HEIGHT / 2, bubbleWidth - 16)
  } else {
    ctx.fillText(text, width / 2, y + BUBBLE_HEIGHT / 2)
  }
  ctx.restore()
}

interface Props {
  /** 浏览器预览：不操作真实窗口，只画角色 */
  preview?: boolean
}

const BUBBLE_ENTER_MS = 220 // --dur-md
const HOP_DISTANCE = 16 // 每次自主短跳的窗口位移
const HOP_INTERVAL_MS = 520
const PERSIST_EVERY_MS = 8000
const DRAW_FPS_MS = 16
const HOP_MS = 400
const IDLE_ACTION_MS = 900

/**
 * 积木桌宠窗口（D-20261124-088 / D-20261127-125）。
 *
 * - 透明置顶小窗；固定为圆角积木 + 一枚凸点的积木桌宠形象；
 * - idle 呼吸 + 眨眼，walk 左右移动并碰边反弹；
 * - 拖动改位置；单击跳一下；双击唤起主窗；右键打开桌宠设置。
 * - 主窗通过 `pet-config` 事件同步大小 / 是否走动 / 今日打卡进度。
 */
export function PetWindow({ preview = false }: Props) {
  const [language, setLanguage] = useState<Language>('zh')
  const t = getTranslation(language)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const configRef = useRef<PetConfig>(DEFAULT_PET_CONFIG)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuOpenRef = useRef(false)
  menuOpenRef.current = menuOpen
  const noticeRef = useRef<
    NonNullable<ReturnType<typeof companionMessage>>['kind'] | 'tap' | undefined
  >(undefined)
  const bumpUntilRef = useRef(0)
  const bubbleStartRef = useRef(0)
  const bubbleUntilRef = useRef(0)
  const bubbleTextRef = useRef('')
  const requestPaintRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    if (preview || !isTauriRuntime()) return
    let disposed = false
    let lastDueAt = -Infinity
    const unlisten = listen<PetConfig>('pet-config', (event) => {
      const config = event.payload
      if (!config || disposed) return
      const previous = configRef.current
      configRef.current = config
      const lang = config.language ?? 'zh'
      setLanguage(lang)
      const message = companionMessage(previous, config, getTranslation(lang).pet, Date.now())
      // 待办条目可能被收起后重新打开。记住已收到的时间，不在重开时再提醒。
      const repeated = config.due && config.due.firedAt <= lastDueAt
      if (config.due && config.due.firedAt <= Date.now())
        lastDueAt = Math.max(lastDueAt, config.due.firedAt)
      if (message && !(message.kind === 'reminder' && repeated)) {
        const now = performance.now()
        noticeRef.current = message.kind
        bumpUntilRef.current = message.kind === 'progress' ? now + 1000 : 0
        bubbleStartRef.current = now
        bubbleUntilRef.current =
          now + (message.kind === 'reminder' ? PET_BUBBLE_MS * 2 : PET_BUBBLE_MS)
        bubbleTextRef.current = message.text
      } else if (
        (config.mode === 'quiet' && previous.mode !== 'quiet') ||
        config.day !== previous.day ||
        (config.reminders === false &&
          noticeRef.current !== 'progress' &&
          noticeRef.current !== 'tap') ||
        (noticeRef.current === 'reminder' && !config.due) ||
        (noticeRef.current === 'focus' &&
          (!config.focus || config.focus.endsAt !== previous.focus?.endsAt)) ||
        (noticeRef.current === 'nudge' && !config.nudgeAt) ||
        (noticeRef.current === 'tap' && config.focus?.endsAt !== previous.focus?.endsAt) ||
        config.done < previous.done
      ) {
        bumpUntilRef.current = 0
        bubbleUntilRef.current = 0
      }
      requestPaintRef.current?.()
    })
    void unlisten
      .then(() => {
        if (!disposed) return emitTo('main', 'pet-ready', 'pet')
      })
      .catch(() => {})
    return () => {
      disposed = true
      void unlisten.then((fn) => fn()).catch(() => {})
    }
  }, [preview])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2)
    canvas.width = Math.round(PET_SIZE.w * dpr)
    canvas.height = Math.round(PET_SIZE.h * dpr)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const inTauri = isTauriRuntime() && !preview
    const win = inTauri ? getCurrentWindow() : null

    let area: PetWorkArea = { x: 0, y: 0, width: 1440, height: 900 }
    let pos: PetPoint = loadPetPosition() ?? defaultPetPosition(area)
    let currentSize = configRef.current.size
    let travel = petTravelArea(area, currentSize)
    let direction: -1 | 1 = 1
    let mode: 'idle' | 'walk' = 'idle'
    let nextDecision = performance.now() + nextMoveDelay()
    let walkUntil = 0
    let nextIdleAction = performance.now() + 3500 + Math.random() * 4500
    let idleActionStart = 0
    let idleActionKind: PetAction = 'look'
    let idleActionDirection: -1 | 1 = 1
    let nextBlink = performance.now() + 2200 + Math.random() * 2600
    let blinkUntil = 0
    let walkHopStart = 0
    let walkHopDirection: -1 | 1 = 1
    let walkFromX = 0
    let walkToX = 0
    let nextWalkHopAt = 0
    let lastPersist = 0
    let lastDraw = 0
    let disposed = false
    let frame: number | undefined
    let wakeTimer: number | undefined
    let palette = paletteFromDocument()
    const themeObserver = new MutationObserver(() => {
      palette = paletteFromDocument()
      requestFrame()
    })
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    })

    let hovering = false
    let landAt = -Infinity
    const drag = {
      active: false,
      moved: false,
      startScreenX: 0,
      startScreenY: 0,
      startWin: { x: 0, y: 0 },
      scale: 1
    }

    void (async () => {
      if (!inTauri || !win) return
      const monitor = await currentMonitor().catch(() => null)
      if (!monitor || disposed) return
      const f = monitor.scaleFactor || 1
      area = {
        x: monitor.workArea.position.x / f,
        y: monitor.workArea.position.y / f,
        width: monitor.workArea.size.width / f,
        height: monitor.workArea.size.height / f
      }
      travel = petTravelArea(area, currentSize)
      const saved = loadPetPosition() ?? defaultPetPosition(area)
      // 旧版正好贴顶的窗口也按新上沿对齐。其余已保存的位置不主动移动。
      if (wasPetAtTop(area, saved.y)) saved.y = travel.y + PET_EDGE_MARGIN
      pos = clampPetPosition(saved, travel)
      requestFrame()
      await win.setPosition(new LogicalPosition(pos.x, petWindowY(area, pos.y))).catch(() => {})
      await win.setAlwaysOnTop(true).catch(() => {})
    })()

    async function persist() {
      if (inTauri) savePetPosition(pos)
    }

    // latest-wins：只保留最新位置，避免 60fps 位移请求在 IPC 队列里堆积
    let pendingMove: { x: number; y: number } | null = null
    let moving = false
    async function flushMove() {
      if (!win || moving) return
      moving = true
      try {
        while (pendingMove) {
          const next = pendingMove
          pendingMove = null
          await win.setPosition(new LogicalPosition(next.x, next.y)).catch(() => {})
        }
      } finally {
        moving = false
      }
    }
    function moveTo(x: number, y: number) {
      if (!win) return
      pendingMove = { x, y: petWindowY(area, y) }
      void flushMove()
    }

    // D-20261213-007：减少动态 = 静止 PET_REST_POSE（保留气泡/拖拽可见反馈）；
    // 窗口隐藏时完全不排帧不排唤醒（实测 reduce 下 9s 仍重绘 63 次）。
    const reducedMedia =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null
    let reduced = reducedMedia?.matches ?? false

    // WebView2 的 document.hidden 不一定跟随原生窗口 hide()。
    let nativeVisible = !win
    const paused = () => !nativeVisible || document.hidden

    let lastTop: number | undefined
    let lastBottom = 0
    function syncHitArea({ top, bottom }: ReturnType<typeof petEdge>) {
      if (!win) return
      if (top === lastTop && bottom === lastBottom) return
      lastTop = top
      lastBottom = bottom
      const update = bottom ? setPetHitTop(top, bottom) : setPetHitTop(top)
      void update.catch(() => {
        if (lastTop === top && lastBottom === bottom) lastTop = undefined
      })
    }

    const unlistenScale = win?.onScaleChanged?.(() => {
      lastTop = undefined
      requestFrame()
    })

    function requestFrame() {
      if (disposed || paused()) return
      if (wakeTimer !== undefined) {
        window.clearTimeout(wakeTimer)
        wakeTimer = undefined
      }
      if (frame === undefined) frame = requestAnimationFrame(tick)
    }

    function tick(now: number) {
      frame = undefined
      if (disposed || paused()) return

      if (now - lastDraw < DRAW_FPS_MS) {
        requestFrame()
        return
      }
      lastDraw = now

      const config = configRef.current
      if (currentSize !== config.size) {
        const pinned = pos.y === Math.round(travel.y + PET_EDGE_MARGIN)
        currentSize = config.size
        travel = petTravelArea(area, currentSize)
        if (pinned) pos.y = travel.y + PET_EDGE_MARGIN
        pos = clampPetPosition(pos, travel)
        moveTo(pos.x, pos.y)
      }
      const alert = now < bubbleUntilRef.current && noticeRef.current === 'reminder'
      const calm = config.mode === 'quiet' || !!config.focus || now < bubbleUntilRef.current
      const control = petControl({
        pressed: drag.active,
        moved: drag.moved,
        hovering,
        landing: now < landAt + PET_SETTLE_MS,
        calm,
        menu: menuOpenRef.current,
        reduced
      })
      const roam = config.roam !== false && !reduced && !calm && control === 'rest'
      const restingMood: PetMood =
        alert || config.focus?.ready ? 'ready' : config.focus ? 'focus' : 'idle'

      if (reduced) {
        // 静止姿态：不眨眼、不走动、不 idle 小动作、不 bump；
        // 只保留打卡气泡的可见反馈，唤醒仅来自气泡过期。
        blinkUntil = 0
        if (mode === 'walk' || walkHopStart > 0) {
          // 中断进行中的走动/跳动，避免切回时从半路续跳
          mode = 'idle'
          walkHopStart = 0
          nextDecision = now + nextMoveDelay()
        }
        idleActionStart = 0
        const bubbleNow =
          now < bubbleUntilRef.current && bubbleTextRef.current
            ? { text: bubbleTextRef.current, alpha: 1 }
            : undefined
        const edge = petEdge(area, pos.y, currentSize, bubbleNow ? 'bubble' : 'rest')
        syncHitArea(edge)
        const rendererStatic = ctx as CanvasRenderingContext2D
        rendererStatic.setTransform(dpr, 0, 0, dpr, 0, 0)
        rendererStatic.clearRect(0, 0, PET_SIZE.w, PET_SIZE.h)
        rendererStatic.save()
        const sizeScaleStatic = petSizeScale(config.size)
        const floorStatic = petStageFloor(PET_SIZE.w, PET_SIZE.h)
        rendererStatic.translate(PET_SIZE.w / 2, floorStatic - edge.shift)
        rendererStatic.scale(sizeScaleStatic, sizeScaleStatic)
        rendererStatic.translate(-PET_SIZE.w / 2, -floorStatic)
        paintPet(rendererStatic, {
          width: PET_SIZE.w,
          height: PET_SIZE.h,
          mood: restingMood,
          palette,
          shading: config.color ? deriveShadingForColor(config.color) : undefined,
          pose: { ...PET_REST_POSE, x: 0 },
          blinking: false
        })
        rendererStatic.restore()
        if (bubbleNow)
          drawBubble(
            rendererStatic,
            PET_SIZE.w,
            edge.bubbleY,
            bubbleNow.text,
            bubbleNow.alpha,
            palette
          )
        if (now < bubbleUntilRef.current) {
          wakeTimer = window.setTimeout(
            requestFrame,
            Math.max(0, bubbleUntilRef.current - performance.now())
          )
        }
        return
      }

      // 气泡出现时保持表情，眨眼推迟到提示结束，静止气泡也无需反复重绘。
      if (now < bubbleUntilRef.current) {
        blinkUntil = 0
        nextBlink = Math.max(nextBlink, bubbleUntilRef.current)
      }
      if (now >= nextBlink) {
        blinkUntil = now + 120
        nextBlink = now + 2400 + Math.random() * 3000
      }
      const blink = now < blinkUntil ? 0 : 1

      if (menuOpenRef.current || !roam) {
        if (mode === 'walk') {
          mode = 'idle'
          walkHopStart = 0
          nextDecision = now + nextMoveDelay()
        }
      }
      if (!menuOpenRef.current && roam && mode === 'idle' && now >= nextDecision) {
        mode = 'walk'
        walkUntil = now + 1200 + Math.random() * 1200
        direction = Math.random() < 0.5 ? -1 : 1
        nextWalkHopAt = now
        idleActionStart = 0
        nextIdleAction = now + 5000 + Math.random() * 5000
      } else if (mode === 'walk' && now >= walkUntil && walkHopStart === 0) {
        mode = 'idle'
        nextDecision = now + nextMoveDelay()
      }

      if (!menuOpenRef.current && mode === 'walk' && roam && !drag.active) {
        if (now >= nextWalkHopAt) {
          const step = stepPetWalk(pos, direction, HOP_DISTANCE, travel)
          walkFromX = pos.x
          walkToX = step.pos.x
          walkHopDirection = direction
          direction = step.direction
          walkHopStart = now
          nextWalkHopAt = now + HOP_INTERVAL_MS
        }
        if (walkHopStart > 0) {
          const t = Math.min(1, (now - walkHopStart) / HOP_MS)
          const eased = t * t * (3 - 2 * t)
          pos = { ...pos, x: walkFromX + (walkToX - walkFromX) * eased }
          if (inTauri) moveTo(pos.x, pos.y)
          if (t >= 1) {
            pos = { ...pos, x: walkToX }
            walkHopStart = 0
          }
        }
        if (now - lastPersist >= PERSIST_EVERY_MS) {
          lastPersist = now
          void persist()
        }
      }

      if (calm || menuOpenRef.current || mode === 'walk' || control !== 'rest') {
        idleActionStart = 0
      } else {
        if (idleActionStart > 0 && now - idleActionStart >= IDLE_ACTION_MS) idleActionStart = 0
        if (idleActionStart === 0 && now >= nextIdleAction) {
          const lively = config.mode === 'lively'
          idleActionKind = nextPetAction(idleActionKind, lively)
          idleActionDirection = Math.random() < 0.5 ? -1 : 1
          idleActionStart = now
          nextIdleAction =
            now + (lively ? 3500 + Math.random() * 4500 : 7000 + Math.random() * 6000)
        }
      }

      const idle =
        idleActionStart > 0
          ? petActionFrame(
              idleActionKind,
              (now - idleActionStart) / IDLE_ACTION_MS,
              idleActionDirection
            )
          : undefined

      const bumpHop =
        now < bumpUntilRef.current
          ? Math.sin(((bumpUntilRef.current - now) / 1000) * Math.PI) * 8
          : 0
      const bubble =
        now < bubbleUntilRef.current && bubbleTextRef.current
          ? { text: bubbleTextRef.current, alpha: (now - bubbleStartRef.current) / BUBBLE_ENTER_MS }
          : undefined

      const paletteNow = palette
      const renderer = ctx as CanvasRenderingContext2D
      // 每帧重置变换：走动时窗口与角色同时在动，残留的 dt 缩放会在边缘留下 1px 细线
      renderer.setTransform(dpr, 0, 0, dpr, 0, 0)
      renderer.clearRect(0, 0, PET_SIZE.w, PET_SIZE.h)
      const walkPose =
        walkHopStart > 0 && now - walkHopStart < HOP_MS
          ? petHopPose(now - walkHopStart, walkHopDirection)
          : null
      const interaction =
        control === 'press'
          ? { ...PET_REST_POSE, scaleY: 0.97 }
          : control === 'drag'
            ? PET_REST_POSE
            : control === 'land'
              ? petHopPose(now - landAt + PET_AIR_MS, 1)
              : control === 'hover'
                ? petActionFrame('look', 0.5, direction).pose
                : null
      const pose = interaction ?? walkPose ?? idle?.pose ?? { ...PET_REST_POSE, lift: bumpHop }
      const hopping = mode === 'walk' || walkPose || idle?.hopping
      const edge = petEdge(area, pos.y, currentSize, bubble ? 'bubble' : hopping ? 'hop' : 'rest')
      syncHitArea(edge)
      const visualPose = { ...pose, x: 0, lift: Math.min(pose.lift, edge.maxLift) }
      const mood: PetMood = now < bumpUntilRef.current ? 'happy' : (idle?.mood ?? restingMood)
      renderer.save()
      const sizeScale = petSizeScale(config.size)
      const floor = petStageFloor(PET_SIZE.w, PET_SIZE.h)
      renderer.translate(PET_SIZE.w / 2, floor - edge.shift)
      renderer.scale(sizeScale, sizeScale)
      renderer.translate(-PET_SIZE.w / 2, -floor)
      paintPet(renderer, {
        width: PET_SIZE.w,
        height: PET_SIZE.h,
        mood,
        palette: paletteNow,
        shading: config.color ? deriveShadingForColor(config.color) : undefined,
        pose: visualPose,
        blinking: blink === 0
      })
      renderer.restore()
      if (bubble)
        drawBubble(renderer, PET_SIZE.w, edge.bubbleY, bubble.text, bubble.alpha, paletteNow)

      const menuOpen = menuOpenRef.current
      const wakeAt = nextPetFrameAt(now, {
        animationEndsAt: Math.max(
          control === 'land' ? landAt + PET_SETTLE_MS : 0,
          bubble ? bubbleStartRef.current + BUBBLE_ENTER_MS : 0,
          walkHopStart > 0 ? walkHopStart + HOP_MS : 0,
          idleActionStart > 0 ? idleActionStart + IDLE_ACTION_MS : 0,
          bumpUntilRef.current
        ),
        nextEvents: [
          nextBlink,
          !menuOpen && mode === 'idle' && roam ? nextDecision : Infinity,
          !calm && !menuOpen && mode === 'idle' && control === 'rest' ? nextIdleAction : Infinity,
          mode === 'walk' && walkHopStart === 0 ? walkUntil : Infinity,
          !menuOpen && mode === 'walk' && roam && !drag.active
            ? Math.min(nextWalkHopAt, lastPersist + PERSIST_EVERY_MS)
            : Infinity
        ],
        visibleUntil: [blinkUntil, bubbleUntilRef.current]
      })
      if (wakeAt <= now) requestFrame()
      else wakeTimer = window.setTimeout(requestFrame, Math.max(0, wakeAt - performance.now()))
    }

    const listenerAbort = new AbortController()
    const listenerOpts = { signal: listenerAbort.signal } as AddEventListenerOptions
    for (const name of ['pointerenter', 'pointerleave'] as const) {
      canvas.addEventListener(
        name,
        () => {
          hovering = name === 'pointerenter'
          requestFrame()
        },
        listenerOpts
      )
    }
    canvas.addEventListener(
      'pointerdown',
      (event: PointerEvent) => {
        if (event.button !== 0 || menuOpenRef.current) return
        if (drag.active) return
        landAt = -Infinity
        drag.active = true
        drag.moved = false
        drag.startScreenX = event.screenX
        drag.startScreenY = event.screenY
        drag.scale = window.devicePixelRatio || 1
        drag.startWin = { x: pos.x, y: pos.y }
        requestFrame()
        ;(event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId)
      },
      listenerOpts
    )

    let lastClickAt = -Infinity
    canvas.addEventListener(
      'pointermove',
      (event: PointerEvent) => {
        if (!drag.active) return
        const dx = (event.screenX - drag.startScreenX) / drag.scale
        const dy = (event.screenY - drag.startScreenY) / drag.scale
        if (!drag.moved && Math.hypot(dx, dy) < 4) return
        if (!drag.moved) requestFrame()
        drag.moved = true
        const next = clampPetPosition({ x: drag.startWin.x + dx, y: drag.startWin.y + dy }, travel)
        if (next.y !== pos.y) requestFrame()
        pos = next
        if (inTauri) moveTo(pos.x, pos.y)
      },
      listenerOpts
    )

    canvas.addEventListener(
      'pointerup',
      (event: PointerEvent) => {
        if (!drag.active) return
        drag.active = false
        requestFrame()
        ;(event.currentTarget as HTMLElement).releasePointerCapture?.(event.pointerId)
        if (drag.moved) {
          if (!reduced) landAt = performance.now()
          void persist()
          lastClickAt = -Infinity
          return
        }
        const now = performance.now()
        if (now - lastClickAt < 320) {
          lastClickAt = -Infinity
          void petOpenMain()
        } else {
          lastClickAt = now
          const config = configRef.current
          noticeRef.current = 'tap'
          bubbleTextRef.current = tapMessage(
            config,
            getTranslation(config.language).pet,
            Date.now()
          )
          bubbleStartRef.current = now
          bubbleUntilRef.current = now + PET_BUBBLE_MS
          bumpUntilRef.current = config.focus ? 0 : now + 1000
        }
      },
      listenerOpts
    )

    // 系统取消指针（触摸转滚动手势/窗口失焦）：清拖拽且不得当成点击
    canvas.addEventListener(
      'pointercancel',
      () => {
        if (!drag.active) return
        drag.active = false
        drag.moved = false
        requestFrame()
        lastClickAt = -Infinity
      },
      listenerOpts
    )

    canvas.addEventListener(
      'contextmenu',
      (event) => {
        event.preventDefault()
        // 先本地暂停，避免面板 IPC 返回前桌宠又多跳一步。
        menuOpenRef.current = true
        setMenuOpen(true)
        requestFrame()
        void togglePetMenu().then((visible) => {
          menuOpenRef.current = visible
          setMenuOpen(visible)
          requestFrame()
        })
      },
      listenerOpts
    )

    const onVisibilityChange = () => {
      if (paused()) {
        drag.active = false
        hovering = false
        landAt = -Infinity
        lastClickAt = -Infinity
        // 隐藏即停：取消已排帧与唤醒计时（后台 setTimeout 仍会触发，这就是 63 次重绘的来源）
        if (frame !== undefined) {
          cancelAnimationFrame(frame)
          frame = undefined
        }
        if (wakeTimer !== undefined) {
          window.clearTimeout(wakeTimer)
          wakeTimer = undefined
        }
      } else {
        requestFrame()
      }
    }
    const onReducedChange = () => {
      reduced = reducedMedia?.matches ?? false
      if (reduced) {
        // 落定静止：中断进行中的走动与待跳步
        mode = 'idle'
        walkHopStart = 0
        idleActionStart = 0
      }
      requestFrame()
    }
    reducedMedia?.addEventListener?.('change', onReducedChange)
    requestPaintRef.current = requestFrame
    document.addEventListener('visibilitychange', onVisibilityChange)
    const setVisible = (visible: boolean) => {
      if (disposed) return
      nativeVisible = visible
      onVisibilityChange()
    }
    // 先监听再读启动状态。查询期间发生的显隐事件优先，避免旧值覆盖新状态。
    let visibilityChanged = false
    const unlisten = win
      ? listen<boolean>('pet-visibility', ({ payload }) => {
          visibilityChanged = true
          setVisible(payload)
        })
      : undefined
    if (win && unlisten) {
      void unlisten
        .then(() => win.isVisible())
        .catch(() => true)
        .then((visible) => {
          if (!visibilityChanged) setVisible(visible)
        })
    } else {
      requestFrame()
    }
    return () => {
      disposed = true
      void unlisten?.then((fn) => fn()).catch(() => {})
      void unlistenScale?.then((fn) => fn()).catch(() => {})
      requestPaintRef.current = null
      themeObserver.disconnect()
      document.removeEventListener('visibilitychange', onVisibilityChange)
      reducedMedia?.removeEventListener?.('change', onReducedChange)
      listenerAbort.abort()
      if (frame !== undefined) cancelAnimationFrame(frame)
      if (wakeTimer !== undefined) window.clearTimeout(wakeTimer)
      void persist()
    }
  }, [preview])

  useEffect(() => {
    if (preview || !isTauriRuntime()) return
    let disposed = false
    const unlisten = listen<boolean>('pet-menu-state', (event) => {
      if (disposed) return
      const visible = Boolean(event.payload)
      menuOpenRef.current = visible
      setMenuOpen(visible)
      requestPaintRef.current?.()
    })
    return () => {
      disposed = true
      void unlisten.then((fn) => fn()).catch(() => {})
    }
  }, [preview])

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'flex-start',
        background: preview ? 'var(--bg)' : 'transparent',
        overflow: 'hidden',
        userSelect: 'none'
      }}
    >
      <div style={{ width: PET_SIZE.w, height: PET_SIZE.h, flexShrink: 0, overflow: 'hidden' }}>
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={t.pet.hint}
          title={t.pet.hint}
          style={{
            width: PET_SIZE.w,
            height: PET_SIZE.h,
            display: 'block',
            cursor: 'grab',
            touchAction: 'none'
          }}
        />
      </div>
    </div>
  )
}
