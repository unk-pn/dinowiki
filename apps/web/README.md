# DinoWiki Web

From the repository root, install dependencies, copy the example environment file, and start Next.js and Express.

```sh
bun install --frozen-lockfile
cp .env.example .env
bun run dev
```

Open [the English preview](http://localhost:3000/en) or [the Russian preview](http://localhost:3000/ru). The root URL selects a language from the saved locale or the browser preference, with English as the fallback. The page shows the Tyrannosaurus record from Express. Use the language links, the theme selector and **Refresh data** to check both server rendering and browser requests.

## Environment

`NEXT_PUBLIC_API_URL` supplies the public Express origin for server prefetch and browser requests. Set it before building Next.js, since Next.js embeds the value in the browser bundle. The local example uses `http://127.0.0.1:5000`. Set `WEB_ORIGIN` to the exact origin used in the browser, including its port, for Express CORS. Keep secrets in server-only variables.

## Frontend conventions

- Locale routes live under `src/app/[locale]`. Edit interface messages in `src/i18n/messages/en.json` and `ru.json`. Scientific text and vocabulary come from Express with the same `lang`.
- shadcn/ui uses the workspace's `components.json`, Tailwind CSS v4 tokens in `src/app/globals.css`, and components under `src/components/ui`. Light and dark tokens follow the class managed by next-themes. The theme selector reads browser preferences after hydration.
- `src/lib/paleo-api.ts` uses `@dinowiki/contracts` for JSON responses and maps application errors to `PaleoHttpError` with an HTTP status and an API error code when available.
- Use `paleoQueries` for the public genera list, genus detail, metadata and vocabulary requests. Each factory uses a locale-specific key, includes its request parameters and forwards the query's cancellation signal.
- For a server-rendered query, use a fresh server QueryClient, prefetch with the same options used by the client, and pass the dehydrated state through `HydrationBoundary`. The preview demonstrates this pattern. The browser reuses one QueryClient. Data stays fresh for 15 minutes and inactive browser entries stay cached for one hour. The server makes one attempt. The browser retries network errors and HTTP 5xx once.

Run `bun run check` and `bun run build` from the repository root. See the [public API contract](../../packages/contracts/README.md).
