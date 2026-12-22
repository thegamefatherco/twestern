# Western extension

A side panel for The West: shows the current player and blocks Faro, the game's telemetry.

- `bun run dev` starts a browser with the extension; `bun run build` writes `.output/`.
- `entrypoints/page.content.ts` runs in the game page: it reads copies of the game's requests (`@western/proxy`) and the player (`@western/player`).
- `entrypoints/content.ts` relays that to `entrypoints/background.ts`, which validates it.
- To use a game request in a feature, add a handler in `lib/game-call-handlers.ts`.
- Markets are listed once, in `packages/proxy/src/domains.ts`.
