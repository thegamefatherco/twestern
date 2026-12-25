# @western/proxy

Runs in the game's page. It gives the extension a copy of the game's requests, and holds the list of supported markets. It isn't a server: requests still go straight to the game.

| Import | What it gives |
| --- | --- |
| `@western/proxy/domains` | The markets, match patterns and `gameServerOf()` |
| `@western/proxy/proxy` | `initializeProxy()`, `onCapture()` and `setBodyRewriter()` |
| `@western/proxy/game-call` | Turns a capture into a `GameCall`, without the session token |
| `@western/proxy/game-call-schema` | `gameCallSchema` and the `GameCall` type |
| `@western/proxy/chat-vars` | `withoutScriptVars()`, which edits the game's chat requests |

```bash
bun run test
bun run check-types
```

If you change what is rewritten, update [Privacy and permissions](../../apps/fumadocs/content/docs/guide/privacy.mdx) too.

More: [Proxy](../../apps/fumadocs/content/docs/developers/packages/proxy.mdx).
