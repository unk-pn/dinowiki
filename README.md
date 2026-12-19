# DinoWiki

An open-source, interactive encyclopedia of dinosaurs and the prehistoric world.

DinoWiki aims to make paleontology more accessible, visual, and engaging through a modern interface and interconnected scientific data.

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
- Zod

## Local Development

From the repository root, install dependencies, create your local environment file, and start both apps.

```sh
bun install --frozen-lockfile
cp .env.example .env
bun run dev
```

Open `http://localhost:3000` and click **Health check** to verify the API connection. Change `WEB_PORT` or `API_PORT` in `.env` to use different ports and restart `bun run dev`.

Values prefixed with `NEXT_PUBLIC_` are available in the browser. Keep secrets in variables without that prefix and read them only in server code.

## Data Sources

DinoWiki plans to use [Open Paleo](https://open-paleo.org/) as a primary source of paleontological data, complemented by scientific publications and properly attributed visual materials.

## Project Status

DinoWiki is currently in early development.

## Contributing

DinoWiki is an open-source project. Feedback, suggestions, scientific corrections, and contributions are welcome.

## License

See the [LICENSE](./LICENSE) file for details.
