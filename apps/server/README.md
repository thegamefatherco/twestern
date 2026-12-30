# API

A Hono server on Bun. It serves the oRPC procedures of [`packages/api`](../../packages/api/README.md) and sign-in from [`packages/auth`](../../packages/auth/README.md). The extension only uses the relay.

```bash
bun run dev          # http://localhost:3000
bun run check-types
bun run build        # dist/, run it with `bun run start`
```

It needs `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` and `CORS_ORIGIN` in `apps/server/.env`. [Setup](../fumadocs/content/docs/developers/setup.mdx) lists the values.

| Path             | Purpose                              |
| ---------------- | ------------------------------------ |
| `/rpc/*`         | Procedures, for the web app          |
| `/api-reference` | The same over HTTP, with a reference |
| `/api/auth/*`    | Better Auth                          |
| `/relay`         | A WebSocket for fort teams           |

The relay comes from [`packages/relay-server`](../../packages/relay-server/README.md). It keeps its rooms in memory, so run only one process. It logs nothing about them.

No database is set up, so accounts are lost when the server restarts.

More: [Web app and API](../fumadocs/content/docs/developers/web-and-api.mdx).
