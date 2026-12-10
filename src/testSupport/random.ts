/**
 * 测试支撑代码（仅测试引用）：共享夹具、随机数与常用桩。
 * 放在 src/testSupport 下与被测源码分开，避免测试工具混进生产模块。
 */

/** 确定性伪随机数（mulberry32）：固定种子，失败可复现 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 取 [lo, hi] 的整数 */
export function randInt(rand: () => number, lo: number, hi: number): number {
  return lo + Math.floor(rand() * (hi - lo + 1))
}
