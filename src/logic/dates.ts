/** 本地时区日期工具，日期一律用 YYYY-MM-DD 字符串表示 */

export function dateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function todayKey(d: Date = new Date()): string {
  return dateKey(d)
}

export function parseKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d)
  r.setDate(r.getDate() + n)
  return r
}

/** 返回所在周的周一 00:00（周一为一周开始） */
export function weekStart(d: Date): Date {
  const r = new Date(d)
  r.setHours(0, 0, 0, 0)
  const day = (r.getDay() + 6) % 7 // 周一=0 … 周日=6
  r.setDate(r.getDate() - day)
  return r
}

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/

/**
 * 存档里的时间戳 → epoch ms。纯日期（'YYYY-MM-DD'）按**本地零点**理解：
 * `new Date('2026-08-22')` 的默认行为是 UTC 零点，在西半球会落到前一天，
 * 让「习惯从哪天开始存在」差一天。非法字符串返回 NaN（与 new Date 一致）。
 */
export function parseTimestamp(iso: string): number {
  return DATE_ONLY_RE.test(iso) ? parseKey(iso).getTime() : Date.parse(iso)
}

/** 时间戳所在的本地日期键 */
export function localDateKeyOf(iso: string): string {
  return dateKey(new Date(parseTimestamp(iso)))
}

/** 可选存档时间戳所在的本地日期键，缺失或无效时返回 null。 */
export function localDateKeyOfIso(iso: string | undefined | null): string | null {
  if (typeof iso !== 'string' || iso.length === 0) return null
  const ms = parseTimestamp(iso)
  return Number.isFinite(ms) ? dateKey(new Date(ms)) : null
}

/** 两个本地午夜之间按天取整，适用于补签和相对日期。 */
export function daysBetweenKeys(fromKey: string, toKey: string): number {
  const from = new Date(fromKey + 'T00:00:00').getTime()
  const to = new Date(toKey + 'T00:00:00').getTime()
  return Math.round((to - from) / 86_400_000)
}

export function startOfDay(d: Date): Date {
  const r = new Date(d)
  r.setHours(0, 0, 0, 0)
  return r
}

// 仅用于同步冲突和积木排序。旧 ISO 时间无区时，按 UTC 排序以免设备时区改变胜者。
// 展示与打卡归属日仍由 parseTimestamp 和 dateKey 处理。
const NO_ZONE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/

function eventMillis(value: string): number {
  if (typeof value !== 'string') return NaN
  return Date.parse(NO_ZONE.test(value) ? value + 'Z' : value)
}

/** 每个值独立确定排序键：无效旧值早于有效值；两者均无效时按文本稳定排序。 */
export function compareTimestamps(a: string, b: string): number {
  if (a === b) return 0
  const left = eventMillis(a)
  const right = eventMillis(b)
  if (Number.isNaN(left)) {
    if (!Number.isNaN(right)) return -1
    return a < b ? -1 : 1
  }
  if (Number.isNaN(right)) return 1
  return left - right
}
