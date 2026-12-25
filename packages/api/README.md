# @western/api

The API's oRPC procedures, served by [`apps/server`](../../apps/server/README.md) and called by [`apps/web`](../../apps/web/README.md) with full types.

- `src/routers/index.ts`: `appRouter`, with all procedures.
- `src/index.ts`: `publicProcedure`, and `protectedProcedure`, which needs a session.
- `src/context.ts`: what each procedure gets in `context`.

To add one, see [Add a procedure](../../apps/fumadocs/content/docs/developers/web-and-api.mdx#add-a-procedure).
