# Design and motion

## Visual choices

- Start with structural contrast: paper/surface, ink, muted ink, and a thin line. Neutral controls use an ink/surface inversion for the primary action, not the accent. Use the single accent only for a small, meaningful highlight; the established danger/progress colors are semantic exceptions, not decoration.
- Use the host's text where a brief, accurate action is clearer than an icon. Use rounded 24-unit SVG strokes, `currentColor`, and an accessible name on icon-only controls. Avoid emoji as functional icons.
- Tier by radius: `--r-xs` 6 px (small marks), `--r-sm` 10 px (controls), `--r-md` 14 px (cards and notices), `--r-lg` 20 px (dialogs). Leave the fully rounded capsule out. Use 1 px separators/surfaces and the existing 1.5 px outline on controls; add space before extra borders or shadows. Don't fabricate 3D with heavy CSS shadows.
- In a full adoption, start with Paper or Ink and use the generated theme variables as the source of values. Paper: `--bg` `#fafafa`, `--surface` `#ffffff`, `--ink` `#0a0a0a`, `--ink-2` `#6b6b6b`, `--line` `#e8e8e8`. Ink: `#0a0a0a`, `#171717`, `#fafafa`, `#9a9a9a`, `#2b2b2b`, respectively. Both use `--accent` `#f5b301`. Oat and Fog use their existing theme variants; if only this skill is available, use the Paper/Ink reference or map to the host's values. Choose readable foreground roles, not raw accent for text. Check contrast in the actual theme.
- Body/controls use `--fs-body` 13 px or `--fs-subhead` 14 px, titles `--fs-title` 16 px. Import no remote fonts; existing local host fonts or the kit's system fallbacks are valid. Use a 44 px target for small controls on narrow/touch layouts where practical.

## Interaction vocabulary

| Token | Value | Use |
| --- | --- | --- |
| `--dur-2xs` | 80 ms | Press response |
| `--dur-xs` | 140 ms | Hover, border or chevron |
| `--dur-sm` | 180 ms | Control state and small displacement |
| `--dur-md` | 220 ms | Card/panel/notice |
| `--dur-lg` | 300 ms | Large panel or progress |
| `--dur-xl` | 460 ms | Long displacement; rarely |
| `--dur-scene` | 1150 ms | One-off scene effects, not ordinary UI |

- `--ease-default`: `ease`; `--ease-out`: `cubic-bezier(0.16, 1, 0.3, 1)`; `--ease-bounce`: `cubic-bezier(0.34, 1.2, 0.64, 1)`; `--ease-standard`: `cubic-bezier(0.2, 0, 0, 1)`.
- Press: local resettable scale (kit button active scale is `0.97`), not a ripple or layout jump. In reduced motion the same press does not scale. Hover: color/line change first; any added movement must not be required to find or operate the control.
- Disclosure panels use the shared grid-rows height/opacity transition and unmount only after closing; reduced motion reaches the final state immediately.
- Dialog: dim the backdrop and animate the panel briefly; title, scrollable body and actions are separate. It's usable immediately. Toast follows the actual outcome; keep the live region mounted, let new messages replace old ones and keep the reading timeout separate from animation duration. A guide tip can be static and dismissible without taking focus.
- Reduced motion: keep only useful static state/color and visible focus. Skip decorative transforms, bounce, particles, loops and smooth scrolling; scope CSS with `prefers-reduced-motion`, gate optional JS with the live preference, and clean up timers/frames/listeners. No business state or focus action waits for `animationend`.
- If you need a physical-motion analogy, use “fall → settle → slight rebound” for one meaningful action. The library does not include the app's 2.5D renderer, drop ritual, vibration or sound. Don't translate that ritual into a required wait or loop.

## Acceptance

Check keyboard+pointer, meaning of selected/disabled states without animation, small viewports and long labels, explicit close and restored focus. On reduced motion, retest the same action. Confirm the host outside the new scope has not changed. Keep all user-visible strings in the host's existing localization system.
