// 在生产预览的 ?demo-castle 页面控制台运行 await measureDesktop()；只切换页面，不操作业务数据。
export async function measureDesktop() {
  if (!new URLSearchParams(location.search).has('demo-castle')) throw Error('Requires ?demo-castle')
  await document.fonts.ready
  const tabs = [...document.querySelectorAll('.tabbar button')]
  if (tabs.length !== 4 || !tabs[0].matches('[aria-current="page"]')) throw Error('Start on Today')
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve))
  const frames = []
  const responses = []
  let last = await frame()
  async function sample() {
    const now = await frame()
    if (document.hidden) throw Error('Background sample')
    frames.push(+(now - last).toFixed(2))
    last = now
  }
  for (let i = 0; i < 30; i++) await sample()
  const period = [...frames].sort((a, b) => a - b)[15]
  for (const index of [1, 2, 3, 0, 1, 0]) {
    const start = performance.now()
    const tab = tabs[index]
    if (!(tab instanceof HTMLButtonElement)) throw Error('Expected a navigation button')
    tab.click()
    do {
      await sample()
      if (performance.now() - start > 2000) throw Error(`Tab ${index} timed out`)
    } while (!tabs[index].matches('[aria-current="page"]'))
    responses.push(+(performance.now() - start).toFixed(2))
    while (performance.now() - start < 600) await sample()
  }
  return {
    viewport: [innerWidth, innerHeight, devicePixelRatio],
    period,
    responses,
    worstResponse: Math.max(...responses),
    worstFrame: Math.max(...frames),
    missed: frames.filter((ms) => ms > period * 1.5).length,
    long: frames.filter((ms) => ms >= 50).length,
    frames
  }
}
