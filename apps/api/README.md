# api

Follow the [engineering conventions](../../docs/en/code-conventions.md) and [root checks](../../README.md#contributing).

See the [public DinoWiki API contracts](../../packages/contracts/README.md) for Paleo endpoints, language selection, and response examples.

The router decodes request parameters before searching. Public genus and section projections live in [public.ts](paleo/public.ts) and [public-sections.ts](paleo/public-sections.ts). Keep source records and editorial diagnostics inside the API. Check new dataset fields against the shared contracts and raw HTTP tests before exposing them.

To install dependencies:

```bash
bun install
```

To run:

```bash
bun run index.ts
```

This project was created using `bun init` in bun v1.3.9. [Bun](https://bun.com) is a fast all-in-one JavaScript runtime.
