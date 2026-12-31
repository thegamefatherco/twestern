# Contributing to Western

Bug reports, ideas and pull requests are welcome. For anything larger than a fix, open an issue first, so we can agree on the approach before you spend time on it.

## Set up

1. Install [Bun](https://bun.sh) 1.4.3 and Node.js 24. With [mise](https://mise.jdx.dev), `mise install` gets both.
2. Fork and clone the repository.
3. In its root, run:

   ```bash
   bun install
   bunx lefthook install
   ```

   The second command turns on the hook that formats your files on each commit.

4. Run `bun run dev` in `apps/extension`.

[Setup](apps/fumadocs/content/docs/developers/setup.mdx) covers the web app and API too.

## Find your way

| You want to | Read |
| --- | --- |
| Understand how the extension works | [Architecture](apps/fumadocs/content/docs/developers/extension/architecture.mdx) |
| Add a tool or setting | [Add a feature](apps/fumadocs/content/docs/developers/extension/adding-a-feature.mdx) |
| Add a kind of alert | [Tasks and alerts](apps/fumadocs/content/docs/developers/extension/tasks-and-alerts.mdx) |
| Store something | [Storage](apps/fumadocs/content/docs/developers/extension/storage.mdx) |
| Capture or change the game's requests | [Proxy](apps/fumadocs/content/docs/developers/packages/proxy.mdx) |
| Write documentation | [This site](apps/fumadocs/content/docs/developers/docs-site.mdx) |

## Make your change

- **Keep logic apart from browser APIs**, in plain functions, and test those. Tests sit next to the code as `*.test.ts`.
- **Try it in the game.** If you touched panels, sounds, notifications or permissions, try it in both Chrome and Firefox: they [differ](apps/fumadocs/content/docs/developers/extension/browsers.mdx).
- **Update the documentation** in the same pull request when behavior changes, and [its screenshots](apps/fumadocs/content/docs/developers/docs-site.mdx#screenshots) when a tool looks different.
- **Update [Privacy and permissions](apps/fumadocs/content/docs/guide/privacy.mdx)** if you add a permission, store something new, or change what the game sends. Users rely on that page to be complete.

## Before you push

CI checks every pull request, but it is faster to run the checks yourself first. In the last one, name the workspace you changed:

```bash
bun run check
bun run test
bunx turbo run check-types -F extension
```

`bun run check-types` checks every workspace at once. The web app needs `VITE_SERVER_URL` for it: see [Setup](apps/fumadocs/content/docs/developers/setup.mdx#run-the-web-app-and-api).

If you changed the docs site, also run this in `apps/fumadocs`:

```bash
bun run types:check && bun run build && bun run check:links
```

## Commits and pull requests

Commits follow [Conventional Commits](https://www.conventionalcommits.org):

```text
feat(extension): add alerts and tasks features
```

Use the workspace as the scope when the change is in only one. Keep a pull request to one topic, and say what changed, why, and how you tested it.

[CodeRabbit](https://coderabbit.ai) reviews pull requests to `main` by itself. Answer its comments like anyone else's: it can be wrong.

Don't change the version in `package.json`. [A release](apps/fumadocs/content/docs/developers/extension/browsers.mdx#releases) does that.

## Never commit

- **`.har` files**, which hold the session cookies of whoever recorded them. Git ignores them; don't force them in or attach them to an issue.
- **`.env` files** or other secrets.
- **Generated files**, such as `src/env.ts`, `routeTree.gen.ts`, `.wxt` and `.output`.

## License

By contributing, you agree that your work is released under the [MIT license](LICENSE). Only add code or data that you have the right to share.
