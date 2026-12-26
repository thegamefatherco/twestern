# Web app

Built with TanStack Start. Mostly starter code: a home page with the API's status, a sample player card at `/player`, and an example of sign-in with a private dashboard. The extension doesn't use it.

```bash
bun run dev          # http://localhost:3001
bun run check-types
bun run build
```

It needs `VITE_SERVER_URL` in `apps/web/.env`, and [the API](../server/README.md) for its status and sign-in. [Setup](../fumadocs/content/docs/developers/setup.mdx) lists the values.

- `src/routes`: pages. Those in `_auth` need a session.
- `src/utils/orpc.ts`: the typed API client.
- `src/components`: components of this app, with the forms' shared fields in `form.tsx`. Shared ones are in [`packages/ui`](../../packages/ui/README.md).

More: [Web app and API](../fumadocs/content/docs/developers/web-and-api.mdx).
