# API

A Hono server on Bun. It serves the oRPC procedures of [`packages/api`](../../packages/api/README.md) and sign-in from [`packages/auth`](../../packages/auth/README.md). The extension doesn't use it.

**It doesn't start at the moment**: see the [known problem](../fumadocs/content/docs/developers/web-and-api.mdx#known-problem-the-api-doesnt-start).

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

No database is set up, so accounts are lost when the server restarts.

More: [Web app and API](../fumadocs/content/docs/developers/web-and-api.mdx).
