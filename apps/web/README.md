# DinoWiki Web

Follow the [engineering conventions](../../docs/en/code-conventions.md) and [root checks](../../README.md#contributing).

From the repository root, install dependencies, copy the example environment file, and start Next.js and Express.

```sh
bun install --frozen-lockfile
cp .env.example .env
bun run dev
```

Open [the English preview](http://localhost:3000/en) or [the Russian preview](http://localhost:3000/ru). The root URL selects a language from the saved locale or the browser preference, with English as the fallback. The page shows the Therizinosaurus record from Express. Use the language links, the Sun/Moon button and **Refresh data** to check both server rendering and browser requests.

## Environment

`NEXT_PUBLIC_API_URL` supplies the public Express origin for server prefetch and browser requests. Set it before building Next.js, since Next.js embeds the value in the browser bundle. The local example uses `http://127.0.0.1:5000`. Set `WEB_ORIGIN` to the exact origin used in the browser, including its port, for Express CORS. Keep secrets in server-only variables.

## Frontend conventions

- Locale routes live under `src/app/[locale]`. Edit interface messages in `src/i18n/messages/en.json` and `ru.json`. Scientific text and vocabulary come from Express with the same `lang`.
- shadcn/ui uses the workspace's `components.json`, Tailwind CSS v4 tokens in `src/app/globals.css`, and components under `src/shared/components/ui`. Light and dark tokens follow the class managed by next-themes. The initial theme follows the system until the first manual toggle. The Sun/Moon button switches to the indicated theme and next-themes remembers that choice.
- `src/shared/lib/paleo-api.ts` validates successful JSON once with the matching schema from `@dinowiki/contracts` before returning data to Query or the document proxy. `PaleoContractError` distinguishes malformed JSON (`json`) from a schema mismatch (`schema`). Neither triggers an automatic retry. `PaleoHttpError` retains the status even for unreadable bodies. Only a valid error envelope with HTTP 404 and `not_found` identifies a missing genus. Render localized messages without server or validator details.
- Use `paleoQueries` for the public genera list, genus detail, metadata and vocabulary requests. Each factory uses a locale-specific key, includes its request parameters and forwards the query's cancellation signal.
- For a server-rendered query, use a fresh server QueryClient, prefetch with the same options used by the client, and pass the dehydrated state through `HydrationBoundary`. The preview demonstrates this pattern. The browser reuses one QueryClient. Data stays fresh for 15 minutes and inactive browser entries stay cached for one hour. The server makes one attempt. The browser retries network errors and HTTP 5xx once.

Run `bun run check` and `bun run build` from the repository root. See the [public API contract](../../packages/contracts/README.md).

## Design system

Run `bun run dev` from the repository root and open [English](http://localhost:3000/en/dev/design-system) or [Russian](http://localhost:3000/ru/dev/design-system). Use the language links and Sun/Moon button, then try the field, tooltip and modal with keyboard and touch. Use **Load again** under Motion to replay the Skeleton demo. Both addresses return HTTP 404 in production. The compact header keeps theme and language settings. Use the contents links to jump to Components, try the live examples, then expand and copy their JSX. Update each shared UI example together with its component and review both locales and themes (conventions §15.03).

Local variable fonts are unmodified Latin and Cyrillic WOFF2 subsets from @fontsource-variable/onest 5.3.2 and @fontsource-variable/literata 5.3.1 (weight axis). See the adjacent OFL licenses in src/app/fonts.

## Migration regression tests

Run from the repository root with the locked Bun version. After
`bun install --frozen-lockfile`, use the following commands independently.

- `bun run test:unit` runs colocated `.test.ts` files in apps and packages.
- `bun run test:components` runs `.test.tsx` files in a separate Bun process.
  Set up the DOM before loading React DOM and restore globals on cleanup.
  Both suites run in `bun run check`. A bare `bun test` also discovers
  Playwright files and is unsuitable for this workspace.
- Install the locked Chromium shell and WebKit once with
  `apps/web/node_modules/.bin/playwright install --only-shell chromium webkit`.
  On Linux include `--with-deps` during setup.
  Run `bun run build:e2e` and then `bun run test:e2e`. Rebuild after
  changing application sources or public environment variables. CI runs
  the equivalent build with explicit environment values. Leave localhost
  ports 3219 and 5219 free. The local API fixture uses the checked-in
  snapshot and fails only server prefetch for the exact query Aardonyx.
  The browser fetch then recovers. No dev server is reused.
- Browser tests live in `apps/web/e2e/*.spec.ts`. Import test from
  `./browser` for traffic and page error checks. Filter with
  `bun run test:e2e geometry.spec.ts`. Only the Shell focus suite runs in
  WebKit. Run it independently with `bun run test:e2e --project=webkit-shell`.
  The default run requires a passing test in every configured project.
  Local file, title (`-g`) and project filters only require the selected
  tests. CI always requires every configured project. Keep the configured
  reporter for verification. A skipped test (including fixme) fails the
  browser run, and the Bun suites reject skip and todo.
  Two workers are the default.
  Compare concurrency with
  `--workers=1` and `--workers=2` on separate runs. Do not start
  simultaneous suites on the same ports. Traces for failed tests are in
  `apps/web/coverage/e2e`.
- For review, set `GITHUB_SHA=$(git rev-parse HEAD)` and
  `DINO_BASELINES="$HOME/Downloads/DinoWiki-G/$(git rev-parse HEAD)"`
  in the environment of the geometry run. Choose a new directory when
  comparing uncommitted changes. Each viewport and theme produces a PNG
  and a JSON file with CSS pixel rectangles. Compare matching browser,
  platform, locale, font and viewport conditions. The 1 CSS pixel
  tolerance applies within the delayed image test. Baseline screenshots
  are reviewed manually. Never refresh a reference to hide a failure.

Axe checks navigation names and ARIA attributes. All selected rules are
blocking. The language button's accessible name must include both its visible
label and localized purpose in the desktop header and mobile drawer.

## Feature boundaries

The catalog and genus routes compose their respective features through
`@/features/catalog` and `@/features/genus`. Keep route metadata, server data loading,
hydration and the shell in app. The features cannot import one another, even for types.
Use direct local imports within a feature. Shared scientific components belong in
`src/shared/components/paleo` when both areas need them.

Run `bun run lint:architecture` from the repository root. Review the entry contracts
in `scripts/architecture-web.mjs` and their fixtures when changing public exports.
Keep client directives on the interactive implementations. Use literal paths in production `import()` calls.
The check follows local CSS imports and rejects cycles. Review selector scope and
context values separately.
