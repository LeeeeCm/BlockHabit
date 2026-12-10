import { act, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'

export function renderReact(ui: ReactNode) {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const root = createRoot(container)

  function rerender(next: ReactNode) {
    act(() => root.render(next))
  }

  function unmount() {
    act(() => root.unmount())
    container.remove()
  }

  function queryByTestId(testId: string) {
    return container.querySelector<HTMLElement>(`[data-testid="${testId}"]`)
  }

  function getByTestId(testId: string) {
    const element = queryByTestId(testId)
    if (!element) throw new Error(`Element with data-testid="${testId}" not found`)
    return element
  }

  rerender(ui)
  return { container, rerender, unmount, queryByTestId, getByTestId }
}
