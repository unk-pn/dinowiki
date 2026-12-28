<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/brand/logo-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="apps/web/public/brand/logo-light.svg">
    <img src="apps/web/public/brand/logo-light.svg" alt="" width="128" height="128">
  </picture>
</p>

<h1 align="center">DinoWiki</h1>

<p align="center"><strong>Interactive Scientific Atlas</strong></p>

<p align="center">An open-source, interactive encyclopedia of dinosaurs and the prehistoric world.</p>

<p align="center">DinoWiki aims to make paleontology more accessible, visual, and engaging through a modern interface and interconnected scientific data.</p>

## Vision

Exploring prehistoric life should be intuitive, whether you're a curious beginner or a passionate dinosaur enthusiast.

DinoWiki is designed to bring together scientific knowledge, visual reconstructions, geological history, and evolutionary relationships in a single place.

## Planned Features

- **Encyclopedia** — explore dinosaurs, their characteristics, habitats, and history.
- **Geological Timeline** — discover geological periods and the organisms that lived during them.
- **Evolutionary Tree** — interactively explore evolutionary relationships.
- **Paleogeography** — discover what Earth looked like millions of years ago.
- **Global Search** — easily navigate interconnected paleontological data.

## Tech Stack

- TypeScript
- Bun
- Next.js
- Express
- shadcn/ui
- next-intl
- next-themes
- TanStack Query

## Local Development

From the repository root, install dependencies, create your local environment file, and start both apps.

```sh
bun install --frozen-lockfile
cp .env.example .env
bun run dev
```

Open `http://localhost:3000/en` or `http://localhost:3000/ru` to check the Therizinosaurus preview, language routing and theme switching. Change `WEB_PORT` or `API_PORT` in `.env` to use different ports and restart `bun run dev`. See the [web workspace guide](apps/web/README.md) for environment settings and conventions.

Values prefixed with `NEXT_PUBLIC_` are available in the browser. Keep secrets in variables without that prefix and read them only in server code.

## Data Sources

DinoWiki plans to use [Open Paleo](https://open-paleo.org/) as a primary source of paleontological data, complemented by scientific publications and properly attributed visual materials.

## Project Status

DinoWiki is currently in early development.

## Contributing

Read the [English code conventions](docs/en/code-conventions.md) or
[Russian translation](docs/ru/code-conventions.md). English governs.
See the [migration plan](docs/code-conventions-migration.md) for work in progress.

Use Node 24 (CI) and the Bun version in package.json. Run commands from the root.

| Command | Scope |
| --- | --- |
| `bun install --frozen-lockfile` | Install pinned dependencies and prepare Husky |
| `bun run check:static` | ESLint, current Prettier, workspace types, CSS and graph including boundary fixtures |
| `bun run check` | Static checks, tests and localization |
| `bun run build` | Production web build |
| `openspec validate --all --strict` | Specifications and changes |
| `bun run lint:architecture` | Resolved dependency edges and runtime cycles |
| `bun run lint:styles` | Web CSS correctness |
| `bun run sort:imports` | Check side effects, sort imports and finish with Prettier. Review new bare or CSS imports first. |
| `bun run format`, `bun run format:check` | Write or check Prettier formatting at width 100, including Tailwind class order. |

The pre-commit hook formats staged files and checks relevant code and CSS.
Check the staged diff. Use English Conventional Commits such as
`fix(api): preserve zero`. The commit-msg hook checks syntax. CI repeats
the full checks independently of local hooks. Pre-push remains deferred.

DinoWiki is an open-source project. Feedback, suggestions, scientific corrections, and contributions are welcome.

## License

See the [LICENSE](./LICENSE) file for details.
