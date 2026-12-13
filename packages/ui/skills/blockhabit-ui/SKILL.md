---
name: blockhabit-ui
description: Reuse BlockHabit's rounded-block UI, themes, components, or interaction motion when asked for a BlockHabit-style interface or to integrate @blockhabit/ui. Supports React 19 integration and selective CSS/design adaptation in other stacks; not for unrelated UI or behavior-only fixes.
---

# BlockHabit UI

Reuse the existing visual language and interaction behavior without bringing in the BlockHabit app. Answer in the requester's language.

1. Inspect the host's stack, component conventions, theme, and scope of the request. Don't replace an established palette or design system when the request borrows only shape or motion.
2. Choose the smallest applicable path. For a React 19 host that wants the components, use the local `@blockhabit/ui` artifact and named exports. For a different stack or for style-only adoption, use the generated scoped CSS or map the design rules to the host's native components; do not add React just for this. See [integration.md](references/integration.md) for the exact API and installation paths. If a required artifact is unavailable, say so rather than assuming it is published or fetching a substitute.
3. Apply [design-and-motion.md](references/design-and-motion.md) to the surfaces being changed. Keep the black/white hierarchy, rounded blocks, thin separators, and one accent per theme. Host code owns state, real progress, copy and accessible names. No BlockHabit habits, desktop bridge, Canvas, data, fonts or global reset are needed.
4. Verify the actual result: host UI outside the scope is unchanged; light/dark (or explicitly supported themes) and narrow layouts are legible; keyboard and touch can complete the action; Escape closes only the active layer and focus returns; reduced motion keeps the same controls and final state. Report what you did not test. Don't publish, overwrite an installed skill, or change another project without permission.

When the task is a behavior-only fix or does not ask for BlockHabit's design, leave this system out of it.
