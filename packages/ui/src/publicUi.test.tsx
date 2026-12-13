import { act, StrictMode, useState, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const entry = import.meta.glob<typeof import('./index')>('./index.ts', { eager: true })[
  './index.ts'
]
const options = [
  { value: 'paper', label: 'Paper' },
  { value: 'ink', label: 'Ink' }
]

let container: HTMLDivElement
let root: Root

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function library() {
  expect(entry, '缺少可复用 UI 公共入口').toBeDefined()
  return entry!
}

function render(node: ReactNode) {
  act(() => root.render(node))
}

function query<T extends HTMLElement = HTMLElement>(selector: string): T {
  const element = container.querySelector<T>(selector)
  expect(element, `应找到 ${selector}`).not.toBeNull()
  return element!
}

function press(element: HTMLElement, key: string, shiftKey = false) {
  act(() => {
    element.dispatchEvent(
      new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true })
    )
  })
}

it('作用域由宿主选主题，不修改 HTML 根主题', () => {
  const { UiTheme } = library()
  const original = document.documentElement.getAttribute('data-theme')
  render(
    <UiTheme theme="dark" data-testid="panel">
      Child
    </UiTheme>
  )
  const scope = query('[data-testid="panel"]')
  expect(scope.hasAttribute('data-bh-ui')).toBe(true)
  expect(scope.getAttribute('data-bh-theme')).toBe('dark')
  expect(document.documentElement.getAttribute('data-theme')).toBe(original)
})

it('按钮默认不提交表单，显式 submit 仍由原生表单处理', () => {
  const { Button, IconButton, IconPlus } = library()
  const submit = vi.fn((event) => event.preventDefault())
  render(
    <form onSubmit={submit}>
      <IconButton aria-label="Add">
        <IconPlus />
      </IconButton>
      <Button type="submit" variant="primary">
        Save
      </Button>
    </form>
  )
  act(() => query<HTMLButtonElement>('[aria-label="Add"]').click())
  expect(submit).not.toHaveBeenCalled()
  expect(query('[aria-label="Add"] svg').getAttribute('aria-hidden')).toBe('true')
  act(() => query<HTMLButtonElement>('button[type="submit"]').click())
  expect(submit).toHaveBeenCalledOnce()
})

it('复用卡片和原生、有名称的表单控件', () => {
  const { Card, Field, Input, Textarea } = library()
  render(
    <Card data-testid="card">
      <Field label="Name" htmlFor="record-name">
        <Input id="record-name" />
      </Field>
      <Field label="Notes" htmlFor="notes">
        <Textarea id="notes" required />
      </Field>
    </Card>
  )
  expect(query('[data-testid="card"]').classList.contains('card')).toBe(true)
  expect(query<HTMLInputElement>('input').type).toBe('text')
  expect(query<HTMLInputElement>('input').labels?.[0].textContent).toBe('Name')
  expect(query<HTMLTextAreaElement>('textarea').labels?.[0].textContent).toBe('Notes')
  expect(query<HTMLTextAreaElement>('textarea').required).toBe(true)
})

it('分段选择和折叠组保留宿主值及键盘操作', () => {
  const { SegmentedControl, Group } = library()
  const onChange = vi.fn()
  render(
    <>
      <SegmentedControl ariaLabel="Finish" options={options} value="paper" onChange={onChange} />
      <Group title="Advanced" collapsible defaultOpen={false}>
        <p>Extra option</p>
      </Group>
    </>
  )
  const group = query('[role="button"][aria-expanded="false"]')
  expect(container.textContent).not.toContain('Extra option')
  press(group, 'Enter')
  expect(group.getAttribute('aria-expanded')).toBe('true')
  expect(container.textContent).toContain('Extra option')
  act(() => query<HTMLButtonElement>('button[aria-pressed="false"]').click())
  expect(onChange).toHaveBeenCalledWith('ink')
  expect(query('button[aria-pressed="true"]').textContent).toBe('Paper')
})

it('折叠组收起时先过渡，动画结束后才卸载内容', () => {
  vi.useFakeTimers()
  const media = Object.assign(new EventTarget(), { matches: false })
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => media)
  )
  const { Group } = library()
  render(
    <Group title="Advanced" collapsible defaultOpen>
      <p>Extra option</p>
    </Group>
  )
  const group = query('[role="button"][aria-expanded="true"]')
  expect(query('.collapse').getAttribute('data-open')).toBe('true')

  press(group, 'Enter')
  expect(query('.collapse').getAttribute('data-open')).toBe('false')
  expect(container.textContent).toContain('Extra option')
  act(() => vi.advanceTimersByTime(250))
  expect(container.textContent).not.toContain('Extra option')
})

it('通用动作图标随公共入口导出并保持装饰语义', () => {
  const icons = library() as Record<string, ((props?: { size?: number }) => ReactNode) | undefined>
  for (const name of ['IconArchive', 'IconMore', 'IconNote', 'IconPin', 'IconStar']) {
    expect(icons[name], `缺少 ${name}`).toBeTypeOf('function')
  }
})

it('选择菜单展开时拼成同一块，并交给面板做过渡', () => {
  const { SelectMenu } = library()
  render(<SelectMenu ariaLabel="Finish" options={options} value="paper" onChange={() => {}} />)
  const trigger = query<HTMLButtonElement>('[role="combobox"]')
  press(trigger, 'ArrowDown')

  expect(trigger.style.borderRadius).toBe('var(--r-sm) var(--r-sm) 0 0')
  expect(trigger.style.borderBottomWidth).toBe('0px')
  const panel = query('.select-menu-panel')
  expect(panel.querySelector('.select-menu-clip')).not.toBeNull()
  expect(query('[role="listbox"]').style.marginTop).toMatch(/^0(px)?$/)
})

it('选择菜单用组合框语义，Tab 离开时关闭且不提交高亮项', () => {
  const { Button, SelectMenu } = library()
  const onChange = vi.fn()
  render(
    <>
      <SelectMenu ariaLabel="Finish" options={options} value="paper" onChange={onChange} />
      <Button data-testid="next">Next</Button>
    </>
  )
  const trigger = query('button[aria-haspopup="listbox"]')
  expect(trigger.getAttribute('role')).toBe('combobox')
  trigger.focus()
  press(trigger, 'ArrowDown')
  const activeId = trigger.getAttribute('aria-activedescendant')
  expect(activeId && document.getElementById(activeId)?.getAttribute('role')).toBe('option')
  const next = query<HTMLButtonElement>('[data-testid="next"]')
  act(() => next.focus())
  expect(document.activeElement).toBe(next)
  expect(container.querySelector('[role="listbox"]')).toBeNull()
  expect(onChange).not.toHaveBeenCalled()
})

it.each([false, true])('长列表按一次 Tab（Shift=%s）关闭且不拦截原生焦点移动', (shiftKey) => {
  const { SelectMenu } = library()
  const onChange = vi.fn()
  const longOptions = Array.from({ length: 12 }, (_, i) => ({
    value: `item-${i}`,
    label: `Item ${i}`
  }))
  render(<SelectMenu ariaLabel="Finish" options={longOptions} value="item-0" onChange={onChange} />)
  const trigger = query('[role="combobox"]')
  trigger.focus()
  press(trigger, 'ArrowDown')
  press(trigger, 'End')

  const list = query('[role="listbox"]')
  expect(list.children).toHaveLength(12)
  expect.soft(list.getAttribute('tabindex')).toBe('-1')
  const tab = new KeyboardEvent('keydown', {
    key: 'Tab',
    shiftKey,
    bubbles: true,
    cancelable: true
  })
  act(() => trigger.dispatchEvent(tab))

  expect(tab.defaultPrevented).toBe(false)
  expect(container.querySelector('[role="listbox"]')).toBeNull()
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
  expect(onChange).not.toHaveBeenCalled()
})

it('禁用的选择菜单拒绝鼠标和键盘展开', () => {
  const { SelectMenu } = library()
  const onChange = vi.fn()
  render(
    <SelectMenu ariaLabel="Finish" options={options} value="paper" onChange={onChange} disabled />
  )
  const trigger = query<HTMLButtonElement>('[role="combobox"]')

  expect.soft(trigger.disabled).toBe(true)
  act(() => trigger.click())
  expect(container.querySelector('[role="listbox"]')).toBeNull()
  for (const key of ['Enter', ' ', 'ArrowDown', 'ArrowUp']) {
    press(trigger, key)
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
  }
  expect(onChange).not.toHaveBeenCalled()
})

it('展开中禁用会清除菜单，解禁不恢复旧的展开状态', () => {
  const { SelectMenu } = library()
  const onChange = vi.fn()
  const menu = (disabled: boolean) => (
    <SelectMenu
      ariaLabel="Finish"
      options={options}
      value="paper"
      onChange={onChange}
      disabled={disabled}
    />
  )
  render(menu(false))
  const trigger = query<HTMLButtonElement>('[role="combobox"]')
  press(trigger, 'ArrowDown')
  press(trigger, 'End')
  expect(trigger.getAttribute('aria-expanded')).toBe('true')

  render(menu(true))
  expect(container.querySelector('[role="listbox"]')).toBeNull()
  expect(trigger.getAttribute('aria-controls')).toBeNull()
  expect(trigger.getAttribute('aria-activedescendant')).toBeNull()
  render(menu(false))
  expect(trigger.disabled).toBe(false)
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
  press(trigger, 'ArrowDown')
  expect(query('[role="option"][aria-selected="true"]').textContent).toBe('Paper')
  expect(onChange).not.toHaveBeenCalled()
})

it('选择菜单选项变短时重新高亮仍有效的选择', () => {
  const { SelectMenu } = library()
  const onChange = vi.fn()
  const extended = [...options, { value: 'fog', label: 'Fog' }]
  render(<SelectMenu ariaLabel="Finish" options={extended} value="paper" onChange={onChange} />)
  const trigger = query('[role="combobox"]')
  press(trigger, 'ArrowDown')
  press(trigger, 'End')
  render(<SelectMenu ariaLabel="Finish" options={options} value="paper" onChange={onChange} />)
  const activeId = trigger.getAttribute('aria-activedescendant')
  expect(activeId && document.getElementById(activeId)?.textContent).toBe('Paper')
  press(trigger, 'Enter')
  expect(onChange).toHaveBeenCalledWith('paper')
})

it('键盘移动选项时只滚动下拉列表，将高亮带进可见区', () => {
  const { SelectMenu } = library()
  render(<SelectMenu ariaLabel="Finish" options={options} value="paper" onChange={() => {}} />)
  const trigger = query('[role="combobox"]')
  press(trigger, 'ArrowDown')
  const listbox = query('[role="listbox"]')
  const last = query('[role="option"]:last-child')
  const bounds = vi
    .spyOn(listbox, 'getBoundingClientRect')
    .mockReturnValue(new DOMRect(0, 0, 160, 100))
  const row = vi.spyOn(last, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 200, 160, 28))
  try {
    press(trigger, 'End')
    expect(listbox.scrollTop).toBe(128)
    expect(trigger.getAttribute('aria-activedescendant')).toBe(last.id)
  } finally {
    bounds.mockRestore()
    row.mockRestore()
  }
})

it.each([false, true])('自动聚焦输入框，弹窗关闭后还焦 (StrictMode=%s)', (strict) => {
  const { Dialog, Button, Input } = library()
  function Consumer() {
    const [open, setOpen] = useState(false)
    return (
      <>
        <Button data-testid="open" onClick={() => setOpen(true)}>
          Open
        </Button>
        {open && (
          <Dialog open title="Name" closeLabel="Close" onClose={() => setOpen(false)}>
            <Input aria-label="Name" autoFocus />
          </Dialog>
        )}
      </>
    )
  }
  render(
    strict ? (
      <StrictMode>
        <Consumer />
      </StrictMode>
    ) : (
      <Consumer />
    )
  )
  const opener = query<HTMLButtonElement>('[data-testid="open"]')
  opener.focus()
  act(() => opener.click())
  const input = query('input')
  expect(document.activeElement).toBe(input)
  press(input, 'Escape')
  expect(document.activeElement).toBe(opener)
})

it('瞬时值可以是函数且不会被当成更新器调用', () => {
  const { useTransient, Button } = library()
  const payload = vi.fn(() => 'value')
  function Consumer() {
    const [current, show] = useTransient<typeof payload>(1000)
    return (
      <Button onClick={() => show(payload, 0)}>{current === payload ? 'Stored' : 'Empty'}</Button>
    )
  }
  render(<Consumer />)
  const button = query<HTMLButtonElement>('button')
  act(() => button.click())
  expect(payload).not.toHaveBeenCalled()
  expect(button.textContent).toBe('Stored')
})

it('在可滚动区域可展开选项到正常文档流，不被短弹窗裁掉', () => {
  const { Dialog, SelectMenu } = library()
  render(
    <Dialog open title="Preferences" closeLabel="Close" onClose={() => {}}>
      <SelectMenu
        ariaLabel="Finish"
        options={options}
        value="paper"
        onChange={() => {}}
        listLayout="inline"
      />
    </Dialog>
  )
  press(query('[role="combobox"]'), 'ArrowDown')
  const list = query('[role="listbox"]')
  const panel = query('.select-menu-panel')
  expect(panel.style.position).toBe('static')
  expect(list.parentElement?.classList.contains('select-menu-clip')).toBe(true)
})

it('底层选择菜单消费首次 Esc，弹窗关闭还焦', () => {
  const { Button, Dialog, SelectMenu, UiTheme } = library()
  function Consumer() {
    const [open, setOpen] = useState(false)
    return (
      <UiTheme>
        <Button data-testid="open" onClick={() => setOpen(true)}>
          Open
        </Button>
        <Dialog open={open} title="Preferences" closeLabel="Close" onClose={() => setOpen(false)}>
          <SelectMenu ariaLabel="Finish" options={options} value="paper" onChange={() => {}} />
        </Dialog>
      </UiTheme>
    )
  }
  render(<Consumer />)
  const opener = query<HTMLButtonElement>('[data-testid="open"]')
  opener.focus()
  act(() => opener.click())
  const panel = query('[role="dialog"]')
  const titleId = panel.getAttribute('aria-labelledby')
  expect(titleId && document.getElementById(titleId)?.textContent).toBe('Preferences')
  expect(document.activeElement).toBe(panel)
  const trigger = query('button[aria-haspopup="listbox"]')
  trigger.focus()
  press(trigger, 'ArrowDown')
  expect(query('[role="listbox"]')).toBeDefined()
  press(trigger, 'Escape')
  expect(container.querySelector('[role="listbox"]')).toBeNull()
  expect(container.contains(panel)).toBe(true)
  press(trigger, 'Escape')
  expect(container.querySelector('[role="dialog"]')).toBeNull()
  expect(document.activeElement).toBe(opener)
})

it('弹窗初始聚焦面板时 Shift+Tab 回绕到最后一个控件', () => {
  const { Dialog, Button } = library()
  const widths = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(38)
  try {
    render(
      <Dialog
        open
        title="Title"
        closeLabel="Close"
        onClose={() => {}}
        footer={<Button data-testid="last">Apply</Button>}
      >
        Content
      </Dialog>
    )
    const panel = query('[role="dialog"]')
    expect(document.activeElement).toBe(panel)
    press(panel, 'Tab', true)
    expect(document.activeElement).toBe(query('[data-testid="last"]'))
  } finally {
    widths.mockRestore()
  }
})

it('嵌套弹窗可按 layer 提升叠放层级', () => {
  const { Dialog } = library()
  render(
    <Dialog open layer={120} title="Child" closeLabel="Close" onClose={() => {}}>
      Child content
    </Dialog>
  )
  expect(query('.overlay').style.zIndex).toBe('120')
})

it('无页脚的弹窗允许 Tab 到达原生折叠控件', () => {
  const { Dialog } = library()
  const widths = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(38)
  try {
    render(
      <Dialog open title="Options" closeLabel="Close" onClose={() => {}}>
        <details>
          <summary>Advanced options</summary>
          <p>Extra details</p>
        </details>
      </Dialog>
    )
    const close = query('button[aria-label="Close"]')
    close.focus()
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    act(() => close.dispatchEvent(tab))
    expect(tab.defaultPrevented).toBe(false)
    press(close, 'Tab', true)
    expect(document.activeElement).toBe(query('summary'))
  } finally {
    widths.mockRestore()
  }
})

it('嵌套弹窗退回时还焦到各自的打开控件', () => {
  const { Dialog, Button } = library()
  function Consumer() {
    const [parent, setParent] = useState(false)
    const [child, setChild] = useState(false)
    return (
      <>
        <Button data-testid="parent" onClick={() => setParent(true)}>
          Open parent
        </Button>
        <Dialog
          open={parent}
          title="Parent"
          closeLabel="Close parent"
          focusEnabled={!child}
          onClose={() => setParent(false)}
        >
          <Button data-testid="child" onClick={() => setChild(true)}>
            Open child
          </Button>
        </Dialog>
        <Dialog open={child} title="Child" closeLabel="Close child" onClose={() => setChild(false)}>
          Child content
        </Dialog>
      </>
    )
  }
  render(<Consumer />)
  const parent = query<HTMLButtonElement>('[data-testid="parent"]')
  parent.focus()
  act(() => parent.click())
  const child = query<HTMLButtonElement>('[data-testid="child"]')
  child.focus()
  act(() => child.click())
  expect(container.querySelectorAll('[role="dialog"]')).toHaveLength(2)
  press(document.activeElement as HTMLElement, 'Escape')
  expect(container.querySelectorAll('[role="dialog"]')).toHaveLength(1)
  expect(document.activeElement).toBe(child)
  press(child, 'Escape')
  expect(container.querySelector('[role="dialog"]')).toBeNull()
  expect(document.activeElement).toBe(parent)
})

it('提示保留实时区，新一条提示不会被旧计时器提前关闭', () => {
  const { Toast, useTransient, Button } = library()
  vi.useFakeTimers()
  function Consumer() {
    const [message, show] = useTransient<string>(1000)
    return (
      <>
        <Toast>{message}</Toast>
        <Button onClick={() => show('First')}>1</Button>
        <Button onClick={() => show('Second')}>2</Button>
      </>
    )
  }
  render(<Consumer />)
  const status = query('[role="status"]')
  expect(status.textContent).toBe('')
  act(() => container.querySelectorAll('button')[0].click())
  act(() => vi.advanceTimersByTime(700))
  act(() => container.querySelectorAll('button')[1].click())
  act(() => vi.advanceTimersByTime(400))
  expect(status.textContent).toBe('Second')
  act(() => vi.advanceTimersByTime(600))
  expect(status.textContent).toBe('')
})

it.each([false, '', '   '])('空提示 %j 不渲染提示面板，仍保留实时区', (message) => {
  const { Toast } = library()
  render(<Toast>{message}</Toast>)
  const status = query('[role="status"]')
  expect(status.querySelector('.toast')).toBeNull()
  render(<Toast>{0}</Toast>)
  expect(query('[role="status"]')).toBe(status)
  expect(query('.toast').textContent).toBe('0')
})

it('导览提示在外部默认内联、显式关闭，不改变焦点', () => {
  const { GuideTip } = library()
  const dismiss = vi.fn()
  render(<GuideTip title="Tip" body="Try a label" dismissLabel="Dismiss" onDismiss={dismiss} />)
  const tip = query('[role="note"]')
  expect(tip.style.position).toBe('static')
  expect(tip.contains(document.activeElement)).toBe(false)
  act(() => query<HTMLButtonElement>('button').click())
  expect(dismiss).toHaveBeenCalledOnce()
})

it('系统减少动态偏好变化时更新订阅，卸载后取消监听', () => {
  const { useReducedMotion } = library()
  const media = Object.assign(new EventTarget(), { matches: false })
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => media)
  )
  const remove = vi.spyOn(media, 'removeEventListener')
  function Consumer() {
    return <span>{useReducedMotion() ? 'Static' : 'Animated'}</span>
  }
  render(<Consumer />)
  expect(container.textContent).toBe('Animated')
  act(() => {
    media.matches = true
    media.dispatchEvent(new Event('change'))
  })
  expect(container.textContent).toBe('Static')
  render(null)
  expect(remove).toHaveBeenCalledWith('change', expect.any(Function))
})
