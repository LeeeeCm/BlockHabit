if (typeof HTMLCanvasElement !== 'undefined') {
  const getContext = HTMLCanvasElement.prototype.getContext

  // 默认沿用无原生 Canvas 模块时的 null。绘制测试可按需注入自己的上下文。
  HTMLCanvasElement.prototype.getContext = function (
    this: HTMLCanvasElement,
    contextId: string,
    options?: unknown
  ) {
    return contextId === '2d' ? null : Reflect.apply(getContext, this, [contextId, options])
  } as typeof getContext
}
