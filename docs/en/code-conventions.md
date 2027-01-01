# DinoWiki code conventions

[Русский перевод](../ru/code-conventions.md)

[01 Purpose and scope](#s01) · [02 Engineering principles](#s02) · [03 Monorepo](#s03) · [04 Feature boundaries](#s04) · [05 Files and names](#s05) · [06 Imports and exports](#s06) · [07 TypeScript](#s07) · [08 Functions and errors](#s08) · [09 React components](#s09) · [10 State and hooks](#s10) · [11 Next.js](#s11) · [12 Data and caching](#s12) · [13 Contracts and validation](#s13) · [14 Backend](#s14) · [15 Styling and design system](#s15) · [16 Accessibility](#s16) · [17 Motion and performance](#s17) · [18 Tests](#s18) · [19 Quality checks](#s19) · [20 Git and commits](#s20) · [21 Exceptions and debt](#s21) · [22 Review checklist](#s22)

<a id="s01"></a>
## 01. Purpose and scope

**01.01 MUST** This English edition governs DinoWiki. Keep the Russian translation in sync in the same change. Developers, agents and contributors follow these rules for new and touched code, including tests and generated UI adopted as source. Resolve a mismatch against English and fix the translation.

**01.02 MUST** MUST is required. MUST NOT forbids an action. SHOULD allows a justified exception. MAY permits a choice. IDs are stable across languages. Examples illustrate target APIs. Section 19 distinguishes active checks from migration targets. Read the [migration plan](../code-conventions-migration.md) before assuming a tool is installed.

<a id="s02"></a>
## 02. Engineering principles

**02.01 SHOULD** Start with the simplest solution for the approved scenario. Reuse code when meaning, invariants and reasons to change coincide. Keep independent models separate even if fields match. Justify new dependencies, wrappers and layers with a concrete need. Avoid speculative directories and abstractions.

**02.02 MUST** Preserve scientific facts, uncertainty, public contracts, appearance and interactions unless explicitly changed by the approved specification. Separate moves, mechanical formatting, import sorting and semantic changes into reviewable commits.

<a id="s03"></a>
## 03. Monorepo

**03.01 MUST** Web owns rendering, API owns server IO and scientific projections, contracts owns shared public models. Import workspace packages by public name. Declare dependencies in each consumer. Keep contracts independent of the apps, React, Next.js, Express and environment globals. Use TypeScript for new application code. Justified JS tooling and configuration are allowed.

**03.02 MUST NOT** Do not import a sibling application's source. A documented integration test may read published data from another workspace without importing implementation code.

<a id="s04"></a>
## 04. Feature boundaries

**04.01 MUST** Use feature-based organisation without mandatory FSD layers. App owns routes, Shell, navigation and composition. Catalog owns search, filtering and pagination. Genus owns the genus page and scientific sections. Independent theme and language switchers may be features. Keep small operations with their owner.

**04.02 MUST NOT** Features cannot import each other or app. Shared cannot depend on either. This includes types, re-exports, dynamic imports, CSS and indirect coupling through context or stores. Compose in app. Move genuinely reusable code to shared, never just to bypass a rule. Obvious infrastructure can have one consumer.

**04.03 MUST** Expose one feature index.ts. Add server.ts or client.ts only for independent environment APIs. App uses these entries only. Use direct imports internally. Keep shared/components/ui domain-free, common scientific components in separate groups, general hooks free of JSX and feature logic. Compose shared providers in app. Keep infrastructure independent of UI.

```ts
// Avoid (inside genus)
import type { CatalogState } from '@/features/catalog';
// Prefer (inside app)
import { Catalog } from '@/features/catalog';
import { Genus } from '@/features/genus';
```

<a id="s05"></a>
## 05. Files and names

**05.01 SHOULD** Use kebab-case files and directories except framework conventions. PascalCase components and named types, camelCase functions and variables. Use semantic suffixes Props, Options, Params, Query, Request, Response, Result, State, Action, Config, Summary and Detail. Avoid I/T prefixes and redundant Type, Interface or Object suffixes.

**05.02 MUST** Colocate types, constants, schemas, functions and tests. Lift to feature or shared only as usage requires. Use lib/ for helpers, transforms and calculations. Avoid parallel utils/, helpers/, functions/ and misc/. Use types/ only for related models. No global type registry or one-type-per-file rule.

<a id="s06"></a>
## 06. Imports and exports

**06.01 MUST** Use explicit named exports. Default only where required by a tool or framework. No export *, shared/index.ts, intermediate barrels, test-only exports or unjustified third-party re-exports. Keep symbols private by default. Use import type and export type for purely type declarations, inline type for mixed imports.

**06.02 SHOULD** Group built-ins (node:, bun:), external dependencies, @dinowiki/*, @/ cross-module paths and relative local paths in order. Sort automatically within groups, keeping types close. Review deep paths without arbitrary limits. Preserve directives and side-effect execution order. Justify dynamic loading. Runtime cycles are prohibited. Review type cycles separately. The first import block in apps/web/src/app/[locale]/layout.tsx has a single sorting exception to keep globals.css between next/navigation and ../providers. Review the full source sequence and scripts/check-imports.mjs whenever the block or sorter changes. New bare or CSS imports require review before sorting. For Shell, Catalog and GenusImage, scripts/import-order.mjs pins the complete source sequence of each reviewed CSS Module consumer and requires a default styles binding. Review every change to these blocks or the sorter against the production cascade and index fixtures. No other module imports of CSS are approved.

```ts
// Avoid
import { type PaleoLanguage } from '@dinowiki/contracts';
// Prefer
import type { PaleoLanguage } from '@dinowiki/contracts';
import { useState, type ReactNode } from 'react';
```

<a id="s07"></a>
## 07. TypeScript

**07.01 MUST** Each workspace owns a tsconfig and typecheck. Inherit strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes, noImplicitReturns, noImplicitOverride, noFallthroughCasesInSwitch, verbatimModuleSyntax, forceConsistentCasingInFileNames, skipLibCheck and noUncheckedSideEffectImports enabled and allowJs disabled from tsconfig.base.json. Keep environment types and file selection local. ESLint owns unused bindings, prefix intentional unused parameters with _. Defer noPropertyAccessFromIndexSignature, new project references and config packages.

**07.02 MUST** Use `interface` for manually defined object models without a schema, including props, DTOs, options and state. For a Zod schema, use `type Model = z.infer<typeof schema>` directly, including for object schemas. Use `type` for unions, intersections, literals, tuples, functions, mapped types, conditional types and other derived types. Extend interfaces only when semantically appropriate. No artificial intersections or empty interfaces. Declaration merging and augmentation only for justified integrations. Inline simple local shapes, name public, reused and complex ones. Model independent union branches as interfaces where useful.

**07.03 MUST** Use null for explicit absence, undefined for missing internal values and ? for meaningful key absence. Combine optional and nullable only for three distinct states. JSON never transports undefined. Unknown scientific values normally have required nullable fields. Preserve empty, missing and null collections, one-sided ranges, zero and false. Put fallback labels in views. Use ?? by default, logical OR only if every falsy value needs fallback. Guard optional chains with real guarantees. Avoid filter(Boolean) if it loses valid values.

**07.04 SHOULD** Prefer const, use let for reassignment, never var. Use readonly or Readonly only for contractual immutability. Prefer readonly arrays, ReadonlyMap and ReadonlySet as read-only inputs. Local owned mutation is fine. Copy only as deeply as needed before changing external data. Keep DeepReadonly and freezeSnapshot specific to Open Paleo. No global deep freeze or Immer.

**07.05 MUST** Narrow unknown with typeof, instanceof, in or null checks. Guards must be correct in both branches. Assertion functions enforce runtime invariants. Use never for exhaustive closed cases. Avoid any, unjustified as, double assertions and non-null assertions. No ts-ignore or ts-nocheck. Explain ts-expect-error. A type assertion cannot validate input.

**07.06 SHOULD** Use literal unions for closed static sets. For enumeration derive from as const, for validation use Zod. Own enum and const enum are prohibited by default. External enums, Zod and JSON Schema are allowed. Keep scientific dictionaries extensible. Use satisfies with Record for complete maps, Partial for sparse maps. Array membership alone proves neither uniqueness nor completeness.

```ts
// Avoid
const display = measurement || '—';
// Prefer
const display = measurement ?? '—';
```

<a id="s08"></a>
## 08. Functions and errors

**08.01 SHOULD** Name functions with verbs. Prefer declarations and short arrow callbacks. Use positional arguments when obvious, options for ambiguous sets, no boolean modes. Keep calculations pure and separate IO. Use guard clauses, no mechanical parameter limit. Explicit stable public signatures, infer internal results. Return undefined explicitly on meaningful lookup misses. Preserve infrastructure errors.

**08.02 SHOULD** Use generics only for real relationships. Semantic names without T prefixes, simple T, K, V allowed. Minimal constraints. Prefer standard Pick, Omit, Partial, Awaited and ReturnType for internal projections. Reserve overloads for meaningfully different calls. Name colocated regex by intent even in schemas. Simple inline patterns are allowed in test locators. Explain and test complex patterns.

**08.03 MUST** Prefer async/await. Run independent work concurrently with bounds and partial failure handling, dependent work sequentially. Avoid async forEach. Await within catch/finally boundaries when required. Throw Error, preserve cause when wrapping, catch unknown. Handle rejection even when discarding a result with void. Log once at the responsible boundary without secrets, private payloads or client stack disclosures. No global Result framework.

```ts
// Avoid
if (!/^\d+$/.test(raw)) throw new Error('Invalid page');
// Prefer
const digitsOnlyPattern = /^\d+$/;
if (!digitsOnlyPattern.test(raw)) throw new Error('Invalid page');
```

<a id="s09"></a>
## 09. React components

**09.01 MUST** Use named function declarations, inferred return types by default, no React.FC. Give props a private ComponentNameProps interface. A pure projection or discriminated union may use a named type. Props properties are not readonly and avoid Readonly<Props>. Read-only input collections are allowed. Never mutate props.

**09.02 SHOULD** One main component per file. Small related private components at module level and a cohesive compound UI may coexist. Review responsibility around 100 lines without a hard limit. Order directives, imports, types, constants, helpers, private and public components while keeping related logic close.

**09.03 MUST NOT** No nested component definitions, JSX IIFEs or standalone JSX-producing helpers, including module-level render functions. Allow simple map callbacks, render props, small JSX variables, children and named ReactNode slots. Extract complex rows. Keep DOM semantics and focus. Use stable IDs as keys, index only for truly static lists and key resets only for deliberate changes of identity.

**09.04 SHOULD** Pass objects, fields or projections according to responsibility. Use literal variant, mode or size instead of boolean modes. Keep independent disabled, readOnly, open and checked. Separate incompatible props with a discriminant and never where helpful. Prefer semantic onX events and handleX handlers over exposing setters. Simple inline handlers are fine.

**09.05 MUST** Use early returns for exclusive whole views, simple conditions in JSX and named values for complex decisions. No nested ternaries. Check numbers explicitly so zero cannot leak into markup. Review depth without an arbitrary cap.

```tsx
// Avoid
const renderGrid = () => items.length && <Grid items={items} />;
// Prefer
interface CatalogGridProps {
  items: readonly GenusSummary[];
}

export function CatalogGrid({ items }: CatalogGridProps) {
  if (items.length === 0) return <EmptyCatalog />;
  return <Grid items={items} />;
}
```

<a id="s10"></a>
## 10. State and hooks

**10.01 SHOULD** Keep state with the closest owner. Start with useState, useReducer for complex related transitions. Derive values, do not mirror query data. Applied catalog parameters belong to the URL, drafts may differ. Use stable IDs, functional updates when based on prior state and refs for nonvisual data. Avoid render-time updates except explicitly justified cases. Prefer composition before scoped Context. No Redux or Zustand now.

**10.02 MUST** Never mutate state or Query cache. Extract a use-prefixed hook for independent React logic, not length. Prefer named options and an object for multiple related results. Keep pure helpers separate. Handle user actions in events and synchronise external systems in effects with complete dependencies. Separate unrelated effects. Clean up resources, handle reruns, cancellation, stale results and errors. Justify imperative DOM access and flushSync.

<a id="s11"></a>
## 11. Next.js

**11.01 MUST** Default to Server Components. Place use client at the smallest required runtime boundary, inspect transitive imports and keep private modules server-only. Use client-only selectively and use server for server functions. Compose server children or named slots from the server parent. Pass minimal serializable DTOs. Scope providers without forcing the layout client-side.

**11.02 SHOULD** Place Suspense around independent waiting regions with stable fallback geometry. Account for SSR and hydration when accessing browser APIs. Justify suppressHydrationWarning. Defer heavy or rare modules when useful.

<a id="s12"></a>
## 12. Data and caching

**12.01 MUST** Use TanStack Query for interactive server data. Preserve SSR, prefetch and hydration with the same keys including locale and applied parameters. Isolate server QueryClient per request and reuse the browser client. Server-only data may bypass Query.

**12.02 MUST** Distinguish first load, refresh with stale data, error with retained results, empty results, missing genus and incomplete science. Keep concurrent states possible. Avoid a universal AsyncContent without shared semantics. Preserve web-foundation retries for network and HTTP failures and the user's ability to retry.

<a id="s13"></a>
## 13. Contracts and validation

**13.01 MUST** Shared public schemas for the four web responses and Paleo errors, runtime values and inferred types live together by domain in @dinowiki/contracts, exported explicitly via index.ts. Keep local schemas with their owner. Use Zod 4 for complex new runtime inputs, safeParse for expected failures and parse for invariants. Follow §07.02 for schema inference. Do not duplicate schema fields in an interface or wrap an inferred type in an empty interface. Separate input and output types for transforms. Do not validate every internal type.

**13.02 MUST** Target HTTP client: infer the result from the supplied schema. Validate every consumed response once before Query. Never repeat at render, cache read or hydration. Reject malformed success as PaleoContractError without automatic retry. Preserve status on malformed HTTP errors and localize safe messages. Do not surface raw schema errors. Measure browser tree shaking for constants independently of schemas and SSR cost.

```ts
// Avoid
const language = raw as PaleoLanguage;
// Prefer
export const paleoLanguages = ['en', 'ru'] as const;
export const paleoLanguageSchema = z.enum(paleoLanguages);
export type PaleoLanguage = z.infer<typeof paleoLanguageSchema>;
const language = paleoLanguageSchema.parse(raw);
```

<a id="s14"></a>
## 14. Backend

**14.01 MUST** Separate HTTP parsing, application logic and IO without mandatory controller, service or repository layers. Check decimal pagination syntax before conversion, reject arrays, exponent notation, whitespace and signs where the API requires digits. Keep frontend normalization separate. Omit absent optional keys when undefined would violate the model. Preserve extra compatible fields and open vocabulary groups according to the contract.

**14.02 MUST** Map outgoing DTOs explicitly, check types and raw responses independently, validate at runtime selectively. Review affected handlers, consumers, examples and tests. Retain Ajv for the official snapshot and existing localization JSON Schemas. Never modify the source snapshot in place or invent scientific values. Cite changes and preserve uncertainty and field-level language fallback.

<a id="s15"></a>
## 15. Styling and design system

**15.01 SHOULD** Use Tailwind v4 first, colocated CSS Modules for complex local styles. Keep global imports, tokens, document defaults, typography, accessibility and truly shared effects in globals.css or shared styles. Global kebab-case, module camelCase. Keep specificity low, use @apply selectively and justify !important for integrations. No cross-feature selectors or shared selectors reaching into domain markup.

**15.02 SHOULD** Write complete detectable utility strings. Use plain strings for static classes, cn for conditions and className merging, CVA for meaningful variant sets. Preserve caller classes. Prefer existing utilities and semantic tokens across themes. Allow arbitrary values for unique constraints and CSS variables or inline styles for dynamic values. No class count limit. Review complex selectors and repeated values. Keep scientific colour meanings separate from UI status.

**15.03 MUST** Review shadcn/ui as owned code. Preserve customizations during updates, synchronize components.json aliases, avoid unnecessary Radix wrappers. Preserve native props, events, ref, data-slot and state attributes. Check asChild composition for valid HTML, no nested controls. Maintain the development-only design system page in both locales without Storybook. When adding or substantially changing a shared web UI component, update its live example, purpose, affected states and JSX on the design system page in the same change. Review them against the implementation in both locales and themes.

**15.04 SHOULD** Use mobile-first CSS, Grid, Flexbox, container queries and fluid sizes. Use JS when behaviour changes. Match Shell CSS and JS at 1024 CSS px. Account for safe areas, logical directions, keyboard and dynamic viewport. Keep local Onest and real Literata italics. Wrap scientific names without truncation. Limit necessary horizontal scrolling to the individual visualization or table.

```tsx
// Avoid
<Input {...props} className="catalog-search-input" />
// Prefer (destructure className first)
<Input {...props} className={cn('catalog-search-input', className)} />
```

<a id="s16"></a>
## 16. Accessibility

**16.01 MUST** Meet WCAG 2.2 AA. Check both locales and themes, 320 CSS px, text at 200%, text spacing and forced colours. Contrast at least 4.5:1 for normal text and 3:1 for large text and necessary control indicators. Preserve meaning without colour. Provide informative text alternatives and access to complex scientific visualizations. Hide decorative icons from assistive technology.

**16.02 MUST** Use semantic buttons for actions and links for navigation. Preserve landmarks, heading order, skip links, localized names, visible unobscured focus and focus restoration. No positive tabIndex or hover-only actions. Support keyboard, pointer and touch. Associate labels and errors with fields. A placeholder cannot replace a label. Use ARIA only when needed. Announce loading and errors without announcing every search keystroke. Combine manual review with applicable browser and axe checks.

<a id="s17"></a>
## 17. Motion and performance

**17.01 SHOULD** Explain interactions and relationships through motion without delaying reading or input. Prefer CSS for simple transitions, View Transition API for page transitions and theme reveal, GSAP for justified complex sequences. Reuse instant/press/quick/short/medium/long (0/80/120/180/240/320 ms), linear/standard/enter/exit. Preserve approved special timings. Specify properties, prefer transform and opacity, limit will-change and avoid competing writers.

**17.02 MUST** Handle interruption, repeated actions and unmount. Never depend on an animation or a guessed timeout for an essential action. With reduced motion or disabled animation, keep final states, information, focus and feedback available immediately. Prefer motion-safe opt-in over blanket overrides. Test both paths.

**17.03 SHOULD** Rely on React Compiler. Inline handlers, arrays and objects are fine. Justify memo, useMemo, useCallback and virtualization. Check state ownership, update scope and algorithms before optimizing. Keep frequent animation frames outside React state where possible. Separate hypothesis, confirmed bottleneck and measured improvement with reproducible data or constraints. No arbitrary budgets or sacrifices to accessibility and scientific accuracy.

<a id="s18"></a>
## 18. Tests

**18.01 MUST** Test observed behaviour at the smallest sufficient level. Link significant scenarios to automated or justified manual checks. Reproduce reliable regressions before fixing. No arbitrary coverage percentage. Colocate .test.ts(x) and optional .integration.test.ts, keep E2E .spec.ts under apps/web/e2e. Target bun:test after type isolation, React Testing Library and user-event for components, Playwright for real browser flows.

**18.02 SHOULD** Name tests in English. Arrange → Act → Assert, one scenario with meaningful assertions, group and parameterize when useful. Prefer roles, names and labels to classes, test IDs or internals. Keep snapshots small and purposeful. Test outcomes and interruptions rather than frame counts. Apply lint, formatting and typecheck to tests.

**18.03 MUST** Keep tests deterministic and independent. Prefer cheap real logic, mock difficult boundaries. Await work without arbitrary sleeps or external network. Restore spies, timers and globals, close servers and clean temporary files. Use satisfies for fixtures and unknown for invalid payloads. Keep synthetic data separate from real snapshot checks. Verify raw status, fields, privacy, missing values, zero, fallback and locale-specific caches independently of shared schemas.

```ts
// Avoid
const responseBody = (await response.json()) as GenusDetail;
// Prefer
const raw: unknown = await response.json();
expectPublic(raw);
const detail = genusDetailSchema.parse(raw);
```

<a id="s19"></a>
## 19. Quality checks

**19.01 MUST** Run from root. bun run check:static covers lint (ESLint flat config, projectService), format:check, workspace typecheck, lint:styles and lint:architecture. bun run check adds tests and localization. CI also checks messages, build and strict OpenSpec. Check commands must leave tracked files unchanged. Use bun run format intentionally. Never reformat unrelated files. Reject skipped and pending tests in mandatory suites. Require at least one passing test in each configured Playwright project on full runs. Local filters limit the scope of a targeted run.

**19.02 MUST** For technical JavaScript in root configurations and scripts, use named function declarations and named pattern constants. ESLint checks these files with Node globals, recommended JavaScript rules and import sorting. Inline callbacks remain allowed. ESLint checks syntax, types and hooks. Only loose comparisons against null are allowed. Keep unused suppressions as errors. Web type-only imports and floating test Promises currently warn. Keep ignoreVoid enabled. Review new warnings and verify rejection handling separately for discarded Promises. No blanket zero-warning gate. Keep strict-boolean-expressions experimental. Pilot new rules against real code before escalation. Custom rules require demonstrated gaps and positive and negative tests.

**19.03 SHOULD** Prettier uses printWidth 100, semicolons, single quotes except double JSX, two spaces, ES5 trailing commas, always arrow parentheses and LF. It sorts Tailwind classes in className, cn, cva and @apply using apps/web/src/app/globals.css. Run bun run sort:imports for the side-effect check, ESLint layout fixes including simple-import-sort and final formatting. Use only `bun run sort:imports` for automatic import sorting. Do not sort imports with direct `eslint --fix`, which can bypass the AST guard for CSS and side-effect import order. Pre-commit checks the layout and changed sources in the Git index before lint-staged. It does not sort imports. Repeat the command with no further diff. CI runs lint and format:check through bun run check. Formatting covers apps, packages, scripts, root *.config.mjs, .prettierrc.json, package.json, tsconfig.base.json and .github/workflows. Exclude generated files, lock and scientific snapshot. Stylelint checks CSS correctness with Tailwind exceptions.

**19.04 MUST** Dependency-cruiser checks resolved imports including types, literal dynamic paths, public entries and runtime cycles. Use literal paths for production web import() calls. Check transitive client imports for Node built-ins with and without the node: prefix. Follow local CSS @import paths and reject boundary violations and cycles. Review selector scope, environment semantics and shared stores manually. Never treat passing fixtures as evidence that an uncreated feature has migrated. Verify both route-to-feature paths in the real graph, the exact named exports, provider dependencies and transitive client imports.

<a id="s20"></a>
## 20. Git and commits

**20.01 MUST** Write English Conventional Commits. Scope is optional. Husky pre-commit uses lint-staged to format staged files and check applicable ESLint and Stylelint rules. Check the staged diff. commit-msg uses commitlint conventional. Review language and meaning manually. Pre-push remains disabled. Reassess if a fast check adds protection beyond pre-commit and CI. No Commitizen, changelog automation or version automation.

```text
fix: preserve zero
fix(api): preserve zero
docs: document component conventions
```

<a id="s21"></a>
## 21. Exceptions and debt

**21.01 MUST** Explain the exact rule, narrow scope, reason, retained guarantees and review trigger. Prefer a single explained disable-next-line to blanket suppression. Record long-lived issues in [technical debt](technical-debt.md). Never weaken checks, erase tests or fabricate values to pass CI. Reassess standards, approval, docs and tooling together when requirements change.

<a id="s22"></a>
## 22. Review checklist

**22.01 MUST** Before editing, read AGENTS.md, workspace instructions, this standard and the applicable specs. Confirm scope and approval. Before handoff, inspect the diff, compare behaviour against baseline, run applicable checks and report changes, evidence, skipped checks with reasons and residual risks. For web run bun run build and verify affected scenarios in a browser. For specifications run openspec validate --all --strict. Archive verified changes only.
