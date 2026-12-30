# @western/relay-server

The server's side of the relay: it passes sealed boxes between the members of a room. It can't open them, keeps them only in memory, and logs nothing.

`@western/relay-server/create-relay` gives `createRelay()`, for a Hono app on Bun. Both [`apps/server`](../../apps/server/README.md) and [`apps/tui`](../../apps/tui/README.md) use it.

```ts
const relay = createRelay({ maxConnections: 500 });
app.get(RELAY_PATH, relay.route);

export default { fetch: app.fetch, websocket: relay.websocket };
```

`relay.totals()` says how many rooms there are, how many members are in them, and how many boxes were passed on. Keep it at totals: who is in a room with whom is the team's own business.

```bash
bun run test
bun run check-types
```

The messages and limits are in [`packages/relay`](../relay/README.md).
