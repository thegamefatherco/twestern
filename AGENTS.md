# Western

A browser extension with tools for The West, a browser game by InnoGames. The extension (`apps/extension`) is the product. The web app and API are mostly starter code. The extension only uses the API's relay, `/relay`, for fort teams.

Bun workspaces and Turborepo. Use Bun 1.4.3: older versions fail on `bun install`.

## Where things are

- `apps/extension`: WXT and React, Manifest V3. **Read `apps/extension/AGENTS.md` before you change it.**
- `apps/fumadocs`: documentation site. Pages are in `content/docs`; see `apps/fumadocs/AGENTS.md`.
- `apps/web`: TanStack Start. `apps/server`: Hono and oRPC. Procedures are in `packages/api`, auth in `packages/auth`.
- `apps/tui`: `western-relay`, a TUI with which anyone can run their own relay. OpenTUI and React; components from termcn, which we changed.
- `packages/proxy`: patches `XMLHttpRequest` and `fetch` in the game's page; holds the list of markets.
- `packages/player`: the player's schema, reader and card. `packages/types`: types of the game's globals, written by hand.
- `packages/relay`: the messages and limits of the relay, for fort teams. `packages/relay-server`: the relay itself, for `apps/server` and `apps/tui`. The relay must not log, shows at most totals, and never gets anything it could read.
- `packages/ui`: shadcn/ui on Base UI, not Radix. Add components with `npx shadcn@latest add <name> -c packages/ui`. Also our own shared parts: `Gauge`, `Fact`, `EmptyState`, and `lib/text.ts` for numbers and words.
- `packages/inventory`: the game's items and sets, and the search for the best outfit.
- `fixtures`: the game's own script and item data. Large files: search them, don't read them whole.

## Commands

From the root:

```bash
bun run fix          # format and lint, with fixes
bun run check        # the same, without fixes
bun run check-types  # all workspaces except apps/fumadocs
bun run test
```

For one workspace or one file:

```bash
bunx turbo run test -F extension
cd apps/extension && bun test features/alerts/rules.test.ts
cd apps/fumadocs && bun run types:check
```

CI runs `check`, `check-types` and the tests of all workspaces (`.github/workflows/ci.yml`), builds and publishes the docs site (`docs.yml`), and builds the extension (`extension.yml`) and the relay (`relay.yml`). A tag such as `v0.1.0` releases both (`release.yml`) and sets their version: never change it in a `package.json` yourself. Before you call a change done, run `check`, `test` and `check-types` for the workspaces you changed.

`check-types` in the root needs `VITE_SERVER_URL` in `apps/web/.env`, or `web` fails. For one workspace, use `bunx turbo run check-types -F <workspace>`.

## Rules

- **Privacy page.** If you add a permission, store something new, or change what the game sends, update `apps/fumadocs/content/docs/guide/privacy.mdx` in the same change.
- **Documentation.** When behavior changes, update its page in `apps/fumadocs/content/docs`. When a tool looks different, run `bun run screenshots` in `apps/extension`.
- **Markets** are listed once, in `GAME_DOMAINS` in `packages/proxy/src/domains.ts`. Match patterns and blocking rules are made from it. Never start a second list.
- **Checking a game address:** use `gameServerOf(url)`, not your own pattern.
- **Game data is untrusted.** Validate it with zod, and turn its HTML into text: it can hold other players' names.
- **Secrets.** Never commit `.env` or `.har` files, or print what is in them. HAR files hold session cookies.
- **Generated files.** Never edit `src/env.ts`, `routeTree.gen.ts`, `.wxt`, `.output` or `dist`. After changing an `.env.schema`, run `bun run env:generate`.
- **Environment.** Import `ENV`; don't read `process.env`. Only `apps/tui` does, in `src/index.ts`: a standalone file has no `.env.schema` for varlock.
- **Dependencies** that several workspaces share have their version in `workspaces.catalog` in the root `package.json`. Refer to them as `"catalog:"`. Keep all `@orpc/*` packages on the same version.

## Code style

Oxlint and Oxfmt, set up by Ultracite, catch most of it. Beyond that:

- Write logic as pure functions that take the state and the time and return the next state. `apps/extension/features/tasks/state.ts` is the model. Put browser APIs in a thin layer around them.
- Test that logic with `bun:test`, next to the code, as `*.test.ts`.
- End a `switch` over a union with a `never` check, so that a new member fails type-checking.
- Comments say why, not what. Exported things get a short `/** … */`.
- Name booleans `is…`, `has…` or `should…`, and give numbers a named constant.
- Log errors as `console.error("[western] Could not …", error)`. No other `console` calls outside development.
- Text for users is short, in plain English, and says what to do next.

The full generic list is in `.agents/skills/ultracite/references/code-standards.md`.

## Commits

Conventional Commits, with the workspace as scope when a change is in only one: `feat(extension): …`.
