// jsdom 用例共享 React 的 act 检查，未包在 act 内的组件更新仍会报告警告。
if (typeof document !== 'undefined') {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
}
