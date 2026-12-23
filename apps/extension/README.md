# Western extension

Tools for The West in a side panel next to the game. Each tool can also open in a full tab. Today: the player card, and a Settings tool that blocks Faro, the game's telemetry.

- `bun run dev` starts a browser with the extension; `bun run build` writes `.output/`.
- Markets are listed once, in `packages/proxy/src/domains.ts`.

## Layout

```
entrypoints/   thin WXT entrypoints: they only run what the registries list
  background.ts      validates page messages, routes them, sets up features
  content.ts         relays page messages (the page world can't reach extension APIs)
  page.content.ts    runs the page collectors in the game's own world
  sidepanel/         <ToolShell mode="panel" />
  tools/             <ToolShell mode="tab" />  (tools.html?server=<host>#<tool>)
core/          feature-agnostic helpers: queued storage updates, game-call dispatch, side panel
shell/         tool menu, "Open in tab", the current game server (useGameServer), navigation
features/      one folder per feature, plus one registry per runtime:
  tools.ts           UI: the tool menu (lazy components)
  background.ts      background: setups, game-call handlers, the page message router
  page.ts            game page: collectors that post messages
  messages.ts        the page message schema, built from each feature's schema
  settings/sections.ts  blocks on the Settings tool
```

The registries are split by runtime: the background never imports React, and the page world never imports extension APIs.

## Adding a feature

1. Create `features/<name>/`. Use only the files the feature needs:
   - `tool.tsx` for a screen; read the server with `useGameServer()` and storage with `useStorageItem()`.
   - `storage.ts` for its `storage.defineItem(...)` items; write through `createQueuedUpdater()`.
   - `background.ts` exporting a `BackgroundFeature` with `setup` and/or `onGameCall`.
   - `page.ts` exporting a `PageCollector`, when it reads the game page itself.
   - `messages.ts` with a zod schema, when that collector posts a new kind of message.
2. Add one line to each registry it uses: `features/tools.ts`, `features/background.ts`, `features/page.ts`, `features/settings/sections.ts`.
3. For a new message type, add its schema to `features/messages.ts`. Type-checking then fails until `routePageMessage` in `features/background.ts` has a case for it.

To use the game's requests, add an `onGameCall` handler. Bodies aren't stored anywhere by default.
