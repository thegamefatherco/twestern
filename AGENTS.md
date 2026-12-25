# Western

A browser extension with tools for The West, a browser game by InnoGames. The extension (`apps/extension`) is the product. The web app and API are mostly starter code, and the extension uses neither.

Bun workspaces and Turborepo. Use Bun 1.4.3: older versions fail on `bun install`.

## Where things are

- `apps/extension`: WXT and React, Manifest V3. **Read `apps/extension/AGENTS.md` before you change it.**
- `apps/fumadocs`: documentation site. Pages are in `content/docs`; see `apps/fumadocs/AGENTS.md`.
- `apps/web`: TanStack Start. `apps/server`: Hono and oRPC. Procedures are in `packages/api`, auth in `packages/auth`.
- `packages/proxy`: patches `XMLHttpRequest` and `fetch` in the game's page; holds the list of markets.
- `packages/player`: the player's schema, reader and card. `packages/types`: types of the game's globals, written by hand.
- `packages/ui`: shadcn/ui on Base UI, not Radix. Add components with `npx shadcn@latest add <name> -c packages/ui`.
- `packages/inventory`: empty.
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

There is no CI. Before you call a change done, run `check`, `test` and `check-types` for the workspaces you changed.

**`check-types` fails in the root, and not because of you:**

- `server`: imports modules that the installed oRPC 2.0 beta doesn't have, so the API doesn't start either.
- `web`: needs `VITE_SERVER_URL` in `apps/web/.env`.

Use `bunx turbo run check-types -F <workspace>`. When you fix one of these, remove it here and in `apps/fumadocs/content/docs/developers/web-and-api.mdx`.

## Rules

- **Privacy page.** If you add a permission, store something new, or change what the game sends, update `apps/fumadocs/content/docs/guide/privacy.mdx` in the same change.
- **Documentation.** When behavior changes, update its page in `apps/fumadocs/content/docs`.
- **Markets** are listed once, in `GAME_DOMAINS` in `packages/proxy/src/domains.ts`. Match patterns and blocking rules are made from it. Never start a second list.
- **Checking a game address:** use `gameServerOf(url)`, not your own pattern.
- **Game data is untrusted.** Validate it with zod, and turn its HTML into text: it can hold other players' names.
- **Secrets.** Never commit `.env` or `.har` files, or print what is in them. HAR files hold session cookies.
- **Generated files.** Never edit `src/env.ts`, `routeTree.gen.ts`, `.wxt`, `.output` or `dist`. After changing an `.env.schema`, run `bun run env:generate`.
- **Environment.** Import `ENV`; don't read `process.env`.
- **Dependencies** that several workspaces share have their version in `workspaces.catalog` in the root `package.json`. Refer to them as `"catalog:"`.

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
