# Western extension

Tools for The West in a side panel next to the game. Each tool can also open in a full tab. Today: the player card, the task queue, the fort battle overview, the item finder, buying from the Union Pacific shop, alerts, and a Settings tool: blocking Faro (the game's telemetry), recording battles, pausing alerts, the relay, and saving or deleting the stored data.

More detail is in the [developer docs](../fumadocs/content/docs/developers/extension/architecture.mdx), and the [player guide](../fumadocs/content/docs/guide/index.mdx) explains each tool.

- `bun run dev` starts a browser with the extension; `bun run build` writes `.output/`.
- Markets are listed once, in `packages/proxy/src/domains.ts`.

## Alerts

Each world has its own list of alerts, sent as browser notifications: the queue is empty, a job's motivation is low, a fort battle the player joined is found or about to start, cash, health or energy crosses a value, or the character levels up. An alert with a value is sent once, and again only after the value has been back on the other side. Cash, health, energy and levels are only known while the world is open in a tab.

An alert can play one of the user's own audio files (1 MB and 30 seconds at most, 8 MB in total) instead of the browser's sound. The files are kept in extension storage and shared by all worlds. Chrome's background can't play audio, so it asks the offscreen page to. In Firefox the background plays it, and the system may add its own notification sound. Their volume, and a pause for all alerts, are in the Settings tool (`alert-settings.tsx`).

To add a kind, add it to `features/alerts/rules.ts`; type-checking then fails until it has a check and a text.

## Fort battle

Shows the fort battle window that is open in the game. The three stages come from different places:

- **Before:** the answers to `fort_battlepage`. The game sends only the player's own side.
- **During:** the game's own signals (`fort_battle_<id>_received_…`), because the battle runs over a WebSocket, which isn't captured. The collector keeps the game's list of characters and reads it once the game has applied a round.
- **After:** the answer to `fort_battleresultpage`, or the signal the game gives when a battle ends. The answer has a log of the whole battle, which `past-battle.ts` turns into a replay. The signal's data is read the same way, if it has a log.

Unless the user turned recording off, each round is added to a recording on their disk (`battle-store.ts`), which goes on after the game is loaded again. The map can play it, and the user can save it as a file (`replay-file.ts`). During a battle, the game never sends a round twice, so rounds that ended while the window was closed are missing. Other players' files can fill them in (`combine-replays.ts`), and so does the game's log once the battle is over.

The stage during a battle was written from the game's script. The log was worked out from one real answer: replaying it gives the same totals and last positions as the results next to it, for all 70 players.

## Fort teams

Shows where teammates are about to go, on the map of a battle that hasn't started or is running. The game only tells the player their own order, so the extensions of a team tell each other, through the relay in `apps/server`. Everything is sealed with the team's code. `features/fort-team/background.ts` keeps the connection, `team-moves.ts` decides what is shown, and `use-team.ts` brings it to the map.

The relay is the one in `VITE_RELAY_URL` (see `.env.schema`), unless the user set another in the Settings tool. Without either, there are no teams. The orders and the leader's flag were written from the game's script. The first target before a battle was checked against real answers.

## Shop

Buys many of one item from the Union Pacific shop. The panel sends an order to one game tab, and `features/shop/page.ts` does it there with the game's own `requestBuy`, one item at a time. `purchase.ts` decides when to stop, and `pacing.ts` has the pauses, which the user can change.

The game only shows the player how a purchase went, so the answer is read from its request. Without a clear answer the order stops, because the item may have been bought. The shape of that answer was written from the game's script.

## Layout

```
entrypoints/   thin WXT entrypoints: they only run what the registries list
  background.ts      validates page messages, routes them, sets up features
  content.ts         relays page messages (the page world can't reach extension APIs)
  page.content.ts    runs the page collectors in the game's own world
  offscreen/         plays the alerts' sounds (Chrome only)
  sidepanel/         <ToolShell mode="panel" />
  tools/             <ToolShell mode="tab" />  (tools.html?server=<host>#<tool>)
core/          feature-agnostic helpers: queued storage updates, page messages, game-call dispatch, side panel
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
   - `tool.tsx` for a screen; read what is stored for this tab's world with `useServerItem()`.
   - `storage.ts` for its `storage.defineItem(...)` items; write through `createServerUpdater()`.
   - `background.ts` exporting a `BackgroundFeature` with `setup` and/or `onGameCall`.
   - `page.ts` exporting a `PageCollector`, when it reads the game page itself; start with `onGameLoaded()`.
   - `messages.ts` with a schema made by `pageMessageOf()`, when that collector posts a new kind of message.
2. Add one line to each registry it uses: `features/tools.ts`, `features/background.ts`, `features/page.ts`, `features/settings/sections.ts`.
3. For a new message type, add its schema to `features/messages.ts`. Type-checking then fails until `routePageMessage` in `features/background.ts` has a case for it.

To use the game's requests, add an `onGameCall` handler. Bodies aren't stored anywhere by default.
