# DinoWiki

DinoWiki is an open, interactive scientific encyclopedia for exploring
interconnected dinosaur data. It is a TypeScript monorepo that uses Bun.
Run the commands below from the repository root.

## Required engineering conventions

Before editing, read the [normative conventions](docs/en/code-conventions.md),
workspace instructions and applicable specs. Keep the [Russian translation](docs/ru/code-conventions.md)
in sync. Follow the [migration plan](docs/code-conventions-migration.md) for this migration.
Check existing solutions and stay within the approved change.

- App composes features through public entries. Features must never import each
  other, including types. Shared cannot depend on features or app. Respect these
  boundaries in CSS and the complete server/client dependency graph.
- Use `interface` for manually defined object models without a schema.
  For Zod schemas, use `type Model = z.infer<typeof schema>` directly, even
  for object DTOs. Never wrap the inferred type in an empty interface.
  Use `type` for unions, intersections, literals and other derived types.
- Use named function components and private named props. No nested components
  or standalone JSX helpers. Keep simple mapping callbacks and render props.
- Reuse public contracts. Keep private data server-side. Preserve scientific
  uncertainty, public behaviour, accessibility, layout and motion when refactoring.
- Never bypass checks with unsafe assertions, weakened configuration, removed
  tests or unexplained suppressions. Record narrow exceptions and review triggers.
- Use only `bun run sort:imports` for automatic import sorting. Direct
  `eslint --fix` can bypass the AST guard for CSS and side-effect import order.
  Do not use it to sort imports. Pre-commit checks the Git index before lint-staged.
- Use English Conventional Commits, e.g. `fix: preserve zero` or
  `fix(api): preserve zero`. Scope is optional. Separate mechanical formatting
  and import sorting from semantic work in distinct commits.
- Report changes, evidence, skipped checks with reasons and residual risks.
  Distinguish measured improvements from hypotheses and local runs from CI.

## Vercel skills for development and review

The project skills in `.agents/skills/` provide guidance for future work within
the approved scope. DinoWiki's engineering conventions, workspace instructions
and approved specifications take precedence when recommendations conflict.

- Use `vercel-react-best-practices` with React Compiler enabled. Justify manual
  memoization and virtualization under §17.03. Keep public feature entries and
  use direct imports within each feature. Use the existing TanStack Query
  factories for interactive server data, with locale and request parameters in
  keys, request-isolated server caches and matching prefetch and hydration.
  Apply Next.js caching advice against the installed framework docs and preserve
  the Query lifecycle, validation and retry policy.
- Use `vercel-composition-patterns` within feature boundaries. Compose features
  through public entries in app. Keep state with its closest owner and scope
  context to components with a shared responsibility. Preserve named components,
  private props, independent boolean states and valid uses of render props.
  Preserve ref behavior and Server Component boundaries.
- Use `web-design-guidelines` as a review aid alongside the approved design
  system, WCAG 2.2 AA, localized scientific presentation and motion conventions.
- Use `next-dev-loop` for supplemental runtime diagnostics when its prerequisites
  are available. Reuse the running dev server and follow the project's Playwright
  verification workflow. Read the version-matched docs at
  `apps/web/node_modules/next/dist/docs/` as directed by `apps/web/AGENTS.md`.

## Product principles and direction

Refer to the [DinoWiki design vision](docs/en/design-vision.md) when designing
the interface. Implement only the scenarios in the approved change. The design
vision also covers long-term plans.

Interactivity, scientific data visualization, and high-quality animation are
core to the product. For each user scenario, design user actions, visual
feedback, and smooth transitions together with the interface.

- Use motion to communicate interface structure and relationships in scientific
  data. Avoid effects that delay actions or interrupt reading.
- Prefer CSS for simple animations, the View Transition API for page
  transitions, and GSAP for complex animations. Justify any new dependency.
- Consider accessibility and performance, including on mobile devices. Support
  keyboard navigation. Reduce motion under `prefers-reduced-motion: reduce`.
  Preserve all actions, access to information, and clear feedback when
  animations are disabled.
- When designing the design system, define durations, easing curves, transition
  types, rules for microinteractions, and animation limits.

The [evolution tree](openspec/specs/evolution-tree/spec.md) and
[geologic timescale](openspec/specs/geological-periods/spec.md) are implemented.
Future goals include a shared element transition from a catalog card to a
genus page, paleogeographic maps and dinosaur comparisons.

## Project boundaries

- `apps/web` uses Next.js, Tailwind CSS v4, shadcn/ui, next-intl, next-themes,
  and TanStack Query. Follow the [local instructions](apps/web/AGENTS.md) and
  [frontend conventions](apps/web/README.md). Use Server Components by default
  and keep client code within interactive areas. For server data used by
  interactive client features, use TanStack Query and include the locale in the
  query key.
- `apps/api` uses Express. Define shared public request and response types in
  [@dinowiki/contracts](packages/contracts/README.md). When a contract changes,
  review the handlers, consumers, examples, and tests.
- Open Paleo is the source of the scientific data. The snapshot at
  `apps/api/data/raw/open-paleo.json` is immutable. Update it separately by
  following the [release procedure](docs/en/open-paleo-localization.md).
  Store scientific translations in `apps/api/data/locales` and interface
  messages in `apps/web/src/i18n/messages`. Use documented facts. When changing
  a claim, cite the source, explain the change, and preserve the author's level
  of certainty. Follow the [translation guidelines](docs/en/translation-guidelines.md)
  and record disputed claims in the [source issue log](docs/en/open-paleo-source-issues.md).
- Follow DRY, KISS, and YAGNI. Reuse existing solutions. Justify each new
  dependency or architectural layer with a specific need.

## Approval and verification

1. Confirm current behavior against the code, tests, and `openspec/specs/`.
   Treat plans in README files as future work until implementation is verified.
2. For substantial changes to behavior, the public API, scientific data
   processing, design, or architecture, prepare a change in `openspec/changes/`
   following the [OpenSpec rules](openspec/config.yaml). Show the proposal and
   scenarios to the project owner. Wait for explicit approval of the
   specification before implementation. Seek approval again if the requirements
   change substantially.
3. During an interim round of visual revisions, verify the affected scenario.
   For styling-only changes, check the affected area in the browser at the
   relevant viewport size and in the relevant theme. Reuse the running dev
   server and browser session. Group the actions and checks for one scenario
   into a single Playwright run and report the result briefly. If a screenshot
   is needed, capture the affected area when it is enough for review.

   During final verification, run `bun run check` (lint, formatting, types, tests,
   and localization validation). For web changes, run `bun run build` and verify
   the affected scenarios in the browser. For specifications, run
   `openspec validate --all --strict`. Run the applicable full checks earlier if
   a change affects shared behavior, contracts, or the build.
4. After implementation, review the change's diff against the approved scenarios
   in the same session. Check new dependencies across layers, duplicated
   behavior and unnecessary abstractions. Follow affected callers as needed.
   Fix in-scope issues and recheck affected scenarios.
5. Compare the results with the scenarios and report failures and skipped
   checks. When archiving, incorporate verified changes into the main
   specifications.
