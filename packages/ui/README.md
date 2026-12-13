# BlockHabit UI · `@blockhabit/ui`

BlockHabit 的圆角方块、四主题与交互动效，可独立使用。库提供 React 19 组件、TypeScript 类型、作用域 CSS 和可复制的 Claude Code Skill。不包含习惯业务、等距 Canvas、桌宠、存档或 Tauri；不加载外部字体，不修改 `html` / `body`。

## 安装到 React 19 项目

在 BlockHabit 仓库用现有锁文件安装依赖后打包：

```powershell
npm run ui:pack
```

将生成的 `packages/ui/dist/blockhabit-ui-0.1.0.tgz` 放到目标项目可读的位置。在目标项目安装本地包（目标项目提供 `react` 和 `react-dom` 19）：

```powershell
npm install C:/path/to/blockhabit-ui-0.1.0.tgz
```

```tsx
import '@blockhabit/ui/styles.css'
import { Button, Card, Field, Input, UiTheme } from '@blockhabit/ui'

export function Example() {
  return (
    <UiTheme theme="light">
      <Card style={{ padding: '16px' }}>
        <Field label="Name" htmlFor="example-name">
          <Input id="example-name" />
        </Field>
        <Button variant="primary">Save</Button>
      </Card>
    </UiTheme>
  )
}
```

| 用途 | 组件 / API |
| --- | --- |
| 主题、容器 | `UiTheme`：`light` / `dark` / `oat` / `fog`；`Card` |
| 操作 | `Button`：`default` / `primary` / `ghost`，默认 `type="button"`；`IconButton` 必须传 `aria-label` |
| 表单 | `Field` 的 `htmlFor` 对应 `Input` / `Textarea` 的 `id`；支持原生表单 props 和 ref |
| 选择、展开 | `SegmentedControl` / `SelectMenu`：传 `options`、`value`、`onChange` 和 `ariaLabel`；展开时触发器与列表拼成同一块并做过渡；滚动弹层里可用 `listLayout="inline"` 防裁剪；`Collapse` 做高度/透明度过渡，`Group` 复用它本地折叠 |
| 弹层、提示 | `Dialog`：受控 `open`、`title`、`closeLabel`、`onClose`，可传 `footer`、`initialFocusRef` 和嵌套叠层 `layer`；`GuideTip` 默认内联；`Toast` 保持挂载，其 `children` 由宿主更新 |
| 反馈与动效 | `useTransient<T>(defaultMs)`：新消息取代旧计时、`0` 常驻、`null` 清空；`useReducedMotion()`：监听系统偏好，用于可选 JS 动效 |
| SVG | `IconArchive` / `IconCheck` / `IconClose` / `IconEdit` / `IconMore` / `IconNote` / `IconPin` / `IconPlus` / `IconSettings` / `IconStar` / `IconTrash`，默认仅装饰 |

弹窗应放在同一主题的可伸展区域；遇到剪裁或 transform 祖先时，通过 `portalContainer` 指向主题作用域内、剪裁外的元素。不要直接传未设主题的 `document.body`。库不接管宿主的全局滚动，文字与业务状态由宿主提供。React Server Components 场景需在客户端组件内使用交互控件。

## 非 React：只用样式

复制生成的 `dist/styles.css` 与 MIT 许可到目标项目，不用安装 React。在需要的区域使用标记，例如：

```html
<section data-bh-ui data-bh-theme="dark">
  <button type="button" class="btn primary">Apply</button>
</section>
```

样式只进入声明了 `data-bh-ui` 的区域；宿主规则仍可能覆盖里面的元素。CSS 提供皮肤、令牌与静态/减动态反馈，不替 Vue、Svelte 或原生 HTML 实现 JS 控件行为。

## 安装 UI Skill

把 [skills/blockhabit-ui](skills/blockhabit-ui/) **整个目录**复制到目标项目 `.claude/skills/blockhabit-ui/`（不要覆盖已有同名 Skill）。目录内含 `SKILL.md`、设计和接入参考及许可。打开目标项目的 Claude Code 会话，输入 `/blockhabit-ui`，或自然语言指定沿用 BlockHabit 的设计。Skill 不会自动安装 npm 包，也可以只复制它来参考设计。

## 本地演示

若还没有构建产物，先运行 `npm run ui:build` 或 `npm run ui:pack`。然后：

```powershell
npm run ui:demo
```

打开 `http://localhost:1425`。独立示例从公开包名导入，演示四主题、长短布局、中英文、表单、弹窗和提示。外部「宿主按钮」显示样式没有漏出主题作用域。包为本地私有产物，未上传到 npm。
