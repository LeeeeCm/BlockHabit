# Integration

## React 19

Use the local `blockhabit-ui-0.1.0.tgz` from the UI kit, or build it in the source checkout with `npm run ui:pack`. The tarball is local, not an npm registry release. `react` and `react-dom` are peers supplied by the host. When the user has authorized local installation, install the selected tarball in the target project:

```powershell
npm install C:/path/to/blockhabit-ui-0.1.0.tgz
```

```tsx
import '@blockhabit/ui/styles.css'
import { Button, UiTheme } from '@blockhabit/ui'

<UiTheme theme="light">
  <Button variant="primary" onClick={onApply}>{labels.apply}</Button>
</UiTheme>
```

Use named exports: `Button`, `IconButton` (requires `aria-label`), `Card`, `Field` (match `htmlFor` and input `id`), `Input`, `Textarea`, `SegmentedControl`, `SelectMenu`, `Collapse`, `Group`, `GuideTip`, `Dialog`, and `Toast`. Choose `light`, `dark`, `oat`, or `fog` on `UiTheme`. For select/segment control pass `value`, `options: [{ value, label }]`, `ariaLabel`, `onChange`; the host changes the value. Use `listLayout="inline"` on `SelectMenu` inside a scrollable dialog so its options remain in the body flow. The trigger and list form one continuous rounded block while the panel expands downward. For `Dialog` pass `open`, `title`, `closeLabel`, `onClose`, content and optionally a `footer`. Mount the dialog inside `UiTheme`; if it would be clipped by a host container, portal to an element inside the same theme that is outside the clipping/transform ancestor. Do not point a portal at an unthemed `document.body`. Avoid stacking modals; if required, pass a higher `layer` to the top dialog, pass `focusEnabled={false}` to the background dialog, and verify handoff.

Use `disabled` on `SelectMenu` and `SegmentedControl` during pending actions. Disabling an open `SelectMenu` dismisses it without changing the value. Tab and Shift+Tab close an open menu without selecting the highlighted option or taking over focus navigation.

You can mix host buttons with kit controls inside `UiTheme`, including buttons styled by Tailwind's utilities layer. Don't add kit classes like `.btn` or `.icon-btn` to a host button unless it should also receive kit styling.

Use `useTransient<T>(defaultMs)` with an always-mounted `Toast`: `show(value)` replaces a message, `show(value, 0)` holds it, and `show(null)` clears it. `useReducedMotion()` is for JS effects; the CSS already opts out of decorative motion. In React Server Components, place interactive usages in a client component.

## CSS only / different stack

Copy the built `styles.css` into the host's local styles/assets and load it once. No npm or React runtime is required to copy the CSS. Start with `<section data-bh-ui data-bh-theme="light">`. Example: a native `button.btn.primary`, a `.card`, `.field > label` with a native input or `.bh-ui-input`, and `.seg` with real buttons and `.active` for visual selection. For other controls, match the native semantics of the target stack rather than copying React-specific behavior. CSS alone does not implement selection, focus traps, dismissals or timers.

Scope it to the intended surface; don't use the marker on the whole document just to style one component. The kit doesn't affect elements outside, but the host's existing rules can still target elements inside. Keep host style overrides explicit and local. Retain the MIT notice when copying the stylesheet or substantial portions.
