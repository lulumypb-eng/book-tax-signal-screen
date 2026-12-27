# Book–Tax Signal Screen

Ranks U.S. public companies for review risk from SEC data, with plain-language reasons and a private in-browser check of your own figures.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/book-tax-signal-screen/` — the app (frontend only, no database)
- `src/lib/screen.ts` — data types and required wording; `src/lib/byo-engine.js` — scoring ported verbatim from v1
- `public/data/` — ranks and readable model taken from the author's v1 repository (lulumypb-eng/book-tax-signal-screen)

## Architecture decisions

- Entered figures never leave the browser (product requirement): no server scoring, analytics on inputs, or storage.
- Accuracy figures come from out-of-sample tests and must be re-tested on each data update.

## Product

Company lookup, check your own numbers, highest ranked by size band, accuracy/method/limits. Requirements: `attached_assets/` PRD.

## User preferences

- After any update, push the commits to GitHub `lulumypb-eng/book-tax-signal-screen`, branch `replit-redesign`. `main` serves the live version 1 page: do not push to it or force-push without the user's approval. Keep `attached_assets/` out of the public repo.

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
