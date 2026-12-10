import React, { act } from 'react'
import { renderReact } from '../testSupport/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useSync, loadWebDavConfig, saveWebDavConfig } from './useSync'
import { useAppStore } from '../store/appStore'
import { CONTENT_VERSION } from '../logic/blueprints/manifest'

function renderHookHelper<T>(useHook: () => T) {
  const result: { current: T } = { current: null as unknown as T }
  function TestComponent() {
    result.current = useHook()
    return null
  }
  return { result, ...renderReact(React.createElement(TestComponent)) }
}

describe('useSync hook', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
    // 同步前置条件：已完成磁盘加载（syncNow 对未 hydrated 状态直接拒绝）
    useAppStore.setState({ hydrated: true })
  })

  it('loads default config when storage is empty', () => {
    const config = loadWebDavConfig()
    expect(config.endpoint).toBe('')
    expect(config.username).toBe('')
    expect(config.password).toBe('')
    expect(config.enabled).toBe(false)
  })

  it('saves and loads config correctly', () => {
    const sample = {
      endpoint: 'https://dav.test/webdav',
      username: 'alice',
      password: 'password123',
      enabled: true,
      autoSyncIntervalMinutes: 15,
      lastSyncAt: null,
      lastSyncStatus: 'idle' as const,
      lastSyncError: null
    }
    saveWebDavConfig(sample)
    // B1：新字段 rememberPassword 缺省为 true（旧配置兼容）
    expect(loadWebDavConfig()).toEqual({ ...sample, rememberPassword: true })
  })

  it('syncNow fails if endpoint is empty', async () => {
    const { result, unmount } = renderHookHelper(() => useSync())

    let ok = false
    await act(async () => {
      ok = await result.current.syncNow()
    })

    expect(ok).toBe(false)
    expect(result.current.status).toBe('error')
    expect(result.current.error).toBe('no-endpoint')
    unmount()
  })

  it('syncNow rejects insecure http endpoint before any network request', async () => {
    saveWebDavConfig({
      endpoint: 'http://dav.test/dav/',
      username: 'user',
      password: 'pwd',
      enabled: true
    })
    const { result, unmount } = renderHookHelper(() => useSync())

    let ok = true
    await act(async () => {
      ok = await result.current.syncNow()
    })

    expect(ok).toBe(false)
    expect(result.current.status).toBe('error')
    expect(result.current.error).toBe('insecure-http')
    unmount()
  })

  it('syncNow refuses to run before store hydration', async () => {
    // 预设合法端点：确保失败原因是 hydrated 守卫而非端点校验
    saveWebDavConfig({
      endpoint: 'https://dav.test/dav/',
      username: 'user',
      password: 'pwd',
      enabled: false
    })
    useAppStore.setState({ hydrated: false })
    const { result, unmount } = renderHookHelper(() => useSync())

    let ok = true
    await act(async () => {
      ok = await result.current.syncNow()
    })

    expect(ok).toBe(false)
    // hydrated 守卫静默拒绝：状态不变、无错误码
    expect(result.current.status).toBe('idle')
    expect(result.current.error).toBeNull()
    unmount()
    useAppStore.setState({ hydrated: true })
  })

  it('syncNow refuses to run after a failed disk load (loadFailed)', async () => {
    // 读档失败 ≠ 没有存档：持久化已被挂起以保护真实存档。
    // 若此时同步照常进行，会用「空态 ∪ 远端」调用 importData —— 它会恢复持久化并把
    // 只是暂时读不出来的本地档覆盖掉（启动 2s 后的自动同步就会触发，无需用户任何操作）。
    saveWebDavConfig({
      endpoint: 'https://dav.test/dav/',
      username: 'user',
      password: 'pwd',
      enabled: false
    })
    useAppStore.setState({ hydrated: true, loadFailed: true })
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => new Response(null, { status: 404 }))
    const { result, unmount } = renderHookHelper(() => useSync())

    let ok = true
    await act(async () => {
      ok = await result.current.syncNow()
    })

    expect(ok).toBe(false)
    // 与 needsUpgrade 同口径：静默拒绝，不发任何网络请求、不报错
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(result.current.status).toBe('idle')
    expect(result.current.error).toBeNull()
    unmount()
    useAppStore.setState({ loadFailed: false })
  })

  it('syncNow pushes local data when remote returns 404', async () => {
    saveWebDavConfig({
      endpoint: 'https://dav.test/dav/',
      username: 'user',
      password: 'pwd',
      enabled: true
    })

    // Mock fetch: GET -> 404, PROPFIND -> 207 (目录存在、文件不存在), PUT -> 201
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      if (init?.method === 'GET') {
        return new Response(null, { status: 404, statusText: 'Not Found' })
      }
      if (init?.method === 'PROPFIND') {
        return new Response(null, { status: 207, statusText: 'Multi-Status' })
      }
      if (init?.method === 'PUT') {
        return new Response(null, { status: 201, statusText: 'Created' })
      }
      return new Response(null, { status: 400 })
    })

    const { result, unmount } = renderHookHelper(() => useSync())

    let ok = false
    await act(async () => {
      ok = await result.current.syncNow()
    })

    expect(ok).toBe(true)
    expect(result.current.status).toBe('success')
    expect(result.current.error).toBeNull()
    expect(fetchSpy).toHaveBeenCalledTimes(3)
    unmount()
  })

  it('preserves a peer archive created between the initial empty read and the first push', async () => {
    const previous = useAppStore.getState()
    saveWebDavConfig({
      endpoint: 'https://dav.test/dav/',
      username: 'test',
      password: '',
      enabled: false
    })
    useAppStore.setState({ habits: [], checkIns: [], builds: [], dayClaims: [] })
    const local = useAppStore.getState().addHabit('local habit', { type: 'daily' })
    const peerArchive = JSON.stringify({
      ...JSON.parse(useAppStore.getState().exportData()),
      habits: [{ ...local, id: 'peer-only', name: 'peer habit' }]
    })
    let remoteArchive: string | null = null

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      if (init?.method === 'GET') {
        return remoteArchive === null
          ? new Response(null, { status: 404 })
          : new Response(remoteArchive, { headers: { etag: '"peer-tag"' } })
      }
      if (init?.method === 'PROPFIND') return new Response(null, { status: 207 })
      if (init?.method !== 'PUT') throw new Error(`unexpected method: ${init?.method}`)

      // 另一台设备在本次 GET 与 PUT 之间完成了首次写入。
      remoteArchive ??= peerArchive
      if (new Headers(init.headers).get('If-None-Match') === '*') {
        return new Response(null, { status: 412 })
      }
      remoteArchive = String(init.body)
      return new Response(null, { status: 204 })
    })
    const { result, unmount } = renderHookHelper(() => useSync())
    try {
      await act(async () => {
        expect(await result.current.syncNow()).toBe(true)
      })
      expect(
        JSON.parse(remoteArchive ?? '{}')
          .habits.map(({ id }: { id: string }) => id)
          .sort()
      ).toEqual([local.id, 'peer-only'].sort())
    } finally {
      unmount()
      useAppStore.setState(previous, true)
    }
  })

  it('syncNow merges remote and local data and updates app store', async () => {
    saveWebDavConfig({
      endpoint: 'https://dav.test/dav/',
      username: 'user',
      password: 'pwd',
      enabled: true
    })

    const remoteState = {
      schemaVersion: 2,
      habits: [
        {
          id: 'remote-h1',
          name: 'Remote Habit',
          frequency: { type: 'daily' },
          createdAt: '2026-01-01T00:00:00.000Z'
        }
      ],
      checkIns: [],
      builds: [],
      activeBlueprintId: 'plant',
      // 存档校验会拒绝未知外键（见 adapter.test.ts 的蓝图外键用例）。
      completedBlueprintIds: ['castle'],
      settings: { theme: 'light', language: 'zh' },
      dayClaims: [],
      repairBricks: 1
    }

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      if (init?.method === 'GET') {
        return new Response(JSON.stringify(remoteState), { status: 200, statusText: 'OK' })
      }
      if (init?.method === 'PUT') {
        return new Response(null, { status: 204, statusText: 'No Content' })
      }
      return new Response(null, { status: 400 })
    })

    const { result, unmount } = renderHookHelper(() => useSync())

    let ok = false
    await act(async () => {
      ok = await result.current.syncNow()
    })

    expect(ok).toBe(true)
    expect(result.current.status).toBe('success')
    // Check that store has the remote habit
    const currentHabits = useAppStore.getState().habits
    expect(currentHabits.some((h) => h.id === 'remote-h1')).toBe(true)
    unmount()
  })

  it('syncNow re-merges and re-pushes after a 412 conditional-write conflict', async () => {
    saveWebDavConfig({
      endpoint: 'https://dav.test/dav/',
      username: 'user',
      password: 'pwd',
      enabled: true
    })
    // 本地已有习惯
    useAppStore.setState({
      habits: [
        {
          id: 'local-h1',
          name: 'Local',
          frequency: { type: 'daily' },
          createdAt: '2026-01-01T00:00:00.000Z'
        }
      ]
    })

    const remote1 = {
      schemaVersion: 2,
      habits: [],
      checkIns: [],
      builds: [],
      activeBlueprintId: 'plant',
      completedBlueprintIds: [],
      settings: { theme: 'light', language: 'zh' },
      dayClaims: []
    }
    const remote2 = {
      schemaVersion: 2,
      habits: [
        {
          id: 'remote-h2',
          name: 'Concurrent',
          frequency: { type: 'daily' },
          createdAt: '2026-01-02T00:00:00.000Z'
        }
      ],
      checkIns: [],
      builds: [],
      activeBlueprintId: 'plant',
      completedBlueprintIds: [],
      settings: { theme: 'light', language: 'zh' },
      dayClaims: []
    }

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify(remote1), { status: 200, headers: { ETag: '"e1"' } })
      )
      .mockResolvedValueOnce(new Response(null, { status: 412 })) // 第一次 PUT 条件写失败
      .mockResolvedValueOnce(
        new Response(JSON.stringify(remote2), { status: 200, headers: { ETag: '"e2"' } })
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 })) // 重试 PUT 成功

    const { result, unmount } = renderHookHelper(() => useSync())
    let ok = false
    await act(async () => {
      ok = await result.current.syncNow()
    })

    expect(ok).toBe(true)
    expect(fetchSpy).toHaveBeenCalledTimes(4)
    // 合并结果同时包含本地与并发远端的习惯
    const habits = useAppStore.getState().habits
    expect(habits.some((h) => h.id === 'local-h1')).toBe(true)
    expect(habits.some((h) => h.id === 'remote-h2')).toBe(true)
    unmount()
  })

  it('syncNow reports conflict error when 412 persists after retry', async () => {
    saveWebDavConfig({
      endpoint: 'https://dav.test/dav/',
      username: 'user',
      password: 'pwd',
      enabled: true
    })
    const remote = {
      schemaVersion: 2,
      habits: [],
      checkIns: [],
      builds: [],
      activeBlueprintId: 'plant',
      completedBlueprintIds: [],
      settings: { theme: 'light', language: 'zh' },
      dayClaims: []
    }
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify(remote), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 412 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(remote), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 412 }))

    const { result, unmount } = renderHookHelper(() => useSync())
    let ok = true
    await act(async () => {
      ok = await result.current.syncNow()
    })
    expect(ok).toBe(false)
    expect(result.current.status).toBe('error')
    expect(result.current.error).toBe('conflict')
    unmount()
  })

  it('syncNow reports parse error on corrupted remote archive', async () => {
    saveWebDavConfig({
      endpoint: 'https://dav.test/dav/',
      username: 'user',
      password: 'pwd',
      enabled: true
    })
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response('{oops-not-json', { status: 200 })
    )

    const { result, unmount } = renderHookHelper(() => useSync())
    let ok = true
    await act(async () => {
      ok = await result.current.syncNow()
    })
    expect(ok).toBe(false)
    expect(result.current.error).toBe('parse')
    unmount()
  })
  it.each([
    {
      name: '拒绝更高内容版本的远端存档，且不写坏远端（B1 兼容矩阵）',
      schemaVersion: 2,
      contentVersion: CONTENT_VERSION + 1
    },
    {
      name: '拒绝退役的 v1 远端存档，不覆盖远端原件',
      schemaVersion: 1,
      contentVersion: CONTENT_VERSION
    }
  ])('$name', async ({ schemaVersion, contentVersion }) => {
    saveWebDavConfig({
      endpoint: 'https://dav.test/dav/',
      username: 'user',
      password: 'pwd',
      enabled: true
    })
    const remote = {
      schemaVersion,
      contentVersion,
      habits: [],
      checkIns: [],
      builds: [],
      activeBlueprintId: 'plant',
      completedBlueprintIds: [],
      settings: { theme: 'light', language: 'zh' },
      dayClaims: []
    }
    let putCalls = 0
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      if (init?.method === 'GET') return new Response(JSON.stringify(remote), { status: 200 })
      if (init?.method === 'PUT') {
        putCalls++
        return new Response(null, { status: 204 })
      }
      return new Response(null, { status: 400 })
    })
    const { result, unmount } = renderHookHelper(() => useSync())
    let ok = true
    await act(async () => {
      ok = await result.current.syncNow()
    })
    expect(ok).toBe(false)
    expect(result.current.error).toBe('incompatible')
    expect(putCalls).toBe(0)
    unmount()
  })
})
