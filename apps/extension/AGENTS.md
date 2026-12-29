# Western extension

WXT, React and Manifest V3, for Chrome and Firefox 128+. The full explanation is in `apps/fumadocs/content/docs/developers/extension/`: read `architecture.mdx` before you change how data moves. Paths below start from this folder.

## Commands

```bash
bun run dev          # Chrome with the extension; dev:firefox for Firefox
bun run check-types
bun run test
bun run build        # .output/chrome-mv3; build:firefox for Firefox
bun run screenshots  # retakes the pictures of the player guide, with made-up data
```

`bun run dev` opens a browser that needs a person to log in to the game. Without one, rely on the type check, the tests and both builds, and say that you didn't try it in the game. To see how a tool looks without the game, take its screenshots: `screenshots/take.ts`.

## Data flows one way

```text
page collector → content script → background → storage → panel
 (page.content.ts)  (content.ts)   (background.ts)       (tools)
```

- The panel only reads storage, and writes the user's own choices. The one exception are the Shop tool's commands, which go panel → content script → game page (`core/game-tab.ts`, `core/panel-command.ts`). Don't add others without asking. Any script on the page can forge one, so the page checks them itself, and never pays with nuggets.
- Only the background talks to a server, and only for fort teams (`features/fort-team`). Everything it sends is sealed with the team's code first, and what comes back isn't trusted. Don't send anything else without asking.
- The background checks each page message against `features/messages.ts`. Any script on the page can forge one, so take the world from the sender's address, never from the message.

## What may run where

- **Background** (`features/*/background.ts`): no React and no DOM. In Chrome it is a service worker that can stop at any time, so keep state in storage and use alarms, not timers. The one exception is the connection of a fort team, which keeps it running.
- **Game page** (`features/*/page.ts`): no `browser` or `storage`, only `post()`. It starts before the game's scripts, so read the game's objects in `onGameLoaded`, and expect them to be missing when logged out. Group bursts of signals with `createDelayedSend`. Don't import zod here, or a file that does. The game replaces `String.prototype.replaceAll`, so there use it with regular expressions only.
- **Panel** (`features/*/tool.tsx`): loaded with `lazy()`.
- Check that an API exists (`browser.sidePanel === undefined`) instead of checking which browser it is.

## Storage

- Define items in the feature's `storage.ts`, keyed by the world's host when they belong to a world.
- Let only the background **or** the panel write an item, never both: the queue in `createQueuedUpdater` doesn't reach across pages. Recorded fort battles are the exception: they are in IndexedDB, and `features/fort-battle/battle-store.ts` changes them in transactions.
- Write one world's value with `createServerUpdater`. For other items, use `createQueuedUpdater` whenever the next value depends on the current one.
- Read this tab's world in a tool with `useServerItem`.
- There are no migrations. Make new fields optional, or add one.
- Stay within about 10 MB in total, although `unlimitedStorage` allows more in `local:`. Sounds may use 8 MB of it. Session storage always ends at 10 MB.

## Add a feature

1. Create `features/<name>/` with only the files it needs: `storage.ts`, `background.ts`, `page.ts`, `messages.ts`, `tool.tsx`.
2. Add it to each registry it uses: `features/tools.ts`, `features/background.ts`, `features/page.ts`, `features/settings/sections.ts`.
3. For a new page message, make its schema with `pageMessageOf` and add it to `features/messages.ts` and a case to `routePageMessage`.

Leaving out a registry isn't an error: the feature just doesn't run.

## Add a kind of alert

Change `features/alerts/rules.ts` (type, details and `ALERT_KINDS`), `update-alerts.ts` (condition), `alert-text.ts` (words) and `update-alerts.test.ts`.

Type-checking does **not** notice:

- a kind missing from `ALERT_KINDS`, which then isn't in the menu
- a missing condition in `checkEvent`, for alerts without a value

## Imports

Files that tests or the build config load, such as logic, schemas and background code, use relative paths with the extension: `"../../core/queued-update.ts"`. Screens and entrypoints may use `@/`.
