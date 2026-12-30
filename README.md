# Western

Tools for [The West](https://www.the-west.net) in a side panel next to the game. Western is a browser extension for Chrome and Firefox:

- **Player**: your character at a glance
- **Tasks**: your task queue, with end times and each job's motivation
- **Fort battle**: both sides of a battle on a map, with replays, and your team's next moves
- **Items**: the best outfit for the stats you want or for a fort battle, with set bonuses
- **Shop**: buys many of one item from the Union Pacific shop
- **Alerts**: notifications about your queue, fort battles, cash, health, energy, motivation and level
- **Settings**: a switch that blocks the game's telemetry

Western is an independent project, not made by InnoGames. It never plays for you, and your data stays in your browser unless you share your moves with a fort team. It does change some of the game's requests: see [Privacy and permissions](apps/fumadocs/content/docs/guide/privacy.mdx).

## Use it

There is no store version yet. Download the [latest release](https://github.com/thegamefatherco/twestern/releases/latest) for Chrome or Firefox, then [load it in your browser](apps/fumadocs/content/docs/guide/install.mdx).

## Develop it

You need [Bun](https://bun.sh) 1.4.3 and Node.js 24.

```bash
git clone https://github.com/thegamefatherco/twestern.git
cd twestern
bun install
bunx lefthook install
cd apps/extension
bun run dev
```

This opens a browser with the extension loaded. Log in to the game and open a world.

The web app and API need environment variables first: see [Setup](apps/fumadocs/content/docs/developers/setup.mdx).

## What is in here

| Folder | What it is |
| --- | --- |
| `apps/extension` | The browser extension: the product |
| `apps/fumadocs` | The documentation site |
| `apps/web` | Web app, still mostly starter code |
| `apps/server` | API, still mostly starter code, with the relay for fort teams |
| `apps/tui` | `western-relay`, for those who run their own relay |
| `packages/proxy` | Captures the game's requests; lists the supported markets |
| `packages/player` | Reads, validates and shows a player |
| `packages/relay` | The messages between the extension and the relay |
| `packages/relay-server` | The relay for fort teams |
| `packages/types` | Types of the game's global objects |
| `packages/ui` | Shared shadcn/ui components |
| `packages/api` | oRPC procedures |
| `packages/auth` | Better Auth setup |
| `packages/config` | Shared TypeScript config |
| `packages/inventory` | Reads the game's items and finds the best outfit |
| `fixtures` | Game data to look things up in; no code imports it |

## Commands

Run these from the root:

| Command               | What it does                                  |
| --------------------- | --------------------------------------------- |
| `bun run dev`         | Starts all apps, except the relay's TUI       |
| `bun run dev:tui`     | Starts the relay's TUI                        |
| `bun run build`       | Builds everything; needs the web app's `.env` |
| `bun run test`        | Runs all tests                                |
| `bun run check-types` | Checks types, except in the docs site         |
| `bun run check`       | Checks formatting and lint rules              |
| `bun run fix`         | Fixes what it can of both                     |

## Documentation

- [Player guide](https://thegamefatherco.github.io/twestern/docs/guide)
- [Run your own relay](https://thegamefatherco.github.io/twestern/docs/developers/self-hosting)
- [Developer docs](https://thegamefatherco.github.io/twestern/docs/developers)

Their pages are in `apps/fumadocs/content/docs`. To see your changes, run `bun run dev` in `apps/fumadocs` and open `http://localhost:4000/twestern`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

This project's own code is under the [MIT license](LICENSE). It doesn't cover the game's data and script in `fixtures`, which belong to InnoGames, or the third-party skills in `.agents/skills`.
