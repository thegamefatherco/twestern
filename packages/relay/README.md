# @western/relay

What the extension and the server say to each other so that a fort team can share its moves. The server passes sealed boxes between the members of a room. It can't open them, and keeps them only in memory.

| Import | What it gives |
| --- | --- |
| `@western/relay/protocol` | The messages in both directions, as zod schemas, and `parseMessage()` |
| `@western/relay/address` | `parseRelayUrl()`, which checks the address of a relay |
| `@western/relay/limits` | How large, how many and how often |

```bash
bun run test
bun run check-types
```

The server's side is in [`packages/relay-server`](../relay-server/README.md), the extension's in `apps/extension/features/fort-team`.

If a message says more than it does now, update [Privacy and permissions](../../apps/fumadocs/content/docs/guide/privacy.mdx) too.

More: [Web app and API](../../apps/fumadocs/content/docs/developers/web-and-api.mdx#the-relay).
