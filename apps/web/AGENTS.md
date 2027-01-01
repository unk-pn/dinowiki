<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## UI reuse and review

- Before adding or changing a control, look for its behavior in
  `src/shared/components/ui`, `src/shared/components/paleo` and existing features.
  Check relevant usage in `src/app/[locale]/dev/design-system/examples.tsx`.
- When two features need the same interaction, consider sharing the control
  and its styles. Keep feature state and data handling local. For example,
  `SearchField` restores focus, while the catalog owns URL updates and the
  evolution tree owns keyboard selection. Respect feature import boundaries.
- During diff review, check for rebuilt controls, duplicate styles and complex
  inline handlers. Give multi-step handlers names and keep simple callbacks
  inline. Verify affected keyboard and focus behavior and follow
  [§15.03](../../docs/en/code-conventions.md#s15) for live examples.
