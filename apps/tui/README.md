# western-relay

A relay for fort teams that anyone can run: a TUI to set it up and watch it, or plain text on a server. It is released as one file for each system and as a Docker image.

```bash
bun run dev          # the TUI
bun run test
bun run check-types
bun run build        # dist/western-relay, for this computer
bun run smoke        # tries that file, or an image with --image
```

| Folder | What is in it |
| --- | --- |
| `src/config` | The command line: options, defaults and help |
| `src/setup` | The questions |
| `src/relay` | The server, the tunnel and the check of the address |
| `src/dashboard` | What the relay does right now |
| `src/components/ui` | Components from [termcn](https://www.termcn.dev) (MIT), changed to work with OpenTUI's types and layout |
| `scripts` | The build and the smoke test |

- `src/index.ts` loads the TUI only when there is a terminal.
- The version is the one in `apps/extension/package.json`: both are released together, and the release's tag sets it.
- Nothing about connections may be written or shown, except totals.
- Adding a component with `npx shadcn@latest add @termcn/opentui/<name>` can bring back `ink` and overwrite our changes. Check the diff.

How to use it: [Run your own relay](../fumadocs/content/docs/developers/self-hosting.mdx).
