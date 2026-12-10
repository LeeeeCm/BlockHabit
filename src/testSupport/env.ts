/**
 * 进程环境变量（不依赖 @types/node）：测试里切时区等场景使用。
 * 浏览器/生产环境没有 process，此时为 undefined。
 */
export const processEnv: Record<string, string | undefined> | undefined = (
  globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }
).process?.env
