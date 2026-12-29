# Documentation site

This site is built with [Fumadocs](https://fumadocs.dev) on Astro. The APIs and conventions of Fumadocs may differ from your training data, so check its docs for the task at hand:

- Writing pages: https://fumadocs.dev/docs/astro/markdown.md
- Organizing pages and folders: https://fumadocs.dev/docs/astro/page-conventions.md
- Customizing the UI: https://fumadocs.dev/docs/astro/guides/customize-ui.md
- Changing the theme and colors: https://fumadocs.dev/docs/ui/theme.md
- Upgrading Fumadocs: https://fumadocs.dev/docs/astro/upgrade.md
- Other tasks: https://fumadocs.dev/llms.txt lists every docs page.

## Pages

- `content/docs/guide`: for players. No code, no file names, no internals.
- `content/docs/developers`: for contributors.
- Every page needs `title` and `description`, and a line in `pages` in its folder's `meta.json`. Without that line, it isn't in the sidebar.
- The layout shows the title, so start headings at `##`.
- Link with full paths, such as `/docs/guide/alerts#sounds`.
- The site is served under `/twestern`, set in `astro.config.mjs`. Leave it out of links in pages; in components, use `withBase` from `src/lib/shared.ts`.
- `src/components/mdx.tsx` lists the components that pages can use without importing them.
- Pictures: `<Screenshot name="tasks" alt="…" />`. `bun run screenshots` in `apps/extension` makes them; never edit or add one by hand.

## Writing

- Write from the code, not from other docs. Check each number, label, permission and command against its source.
- Quote buttons and messages exactly as the extension shows them.
- Say plainly what the extension can't do, and what it changes. `guide/privacy.mdx` must be complete.
- Use short sentences and plain English: many players aren't native speakers.

## Check

```bash
bun run dev          # http://localhost:4000/twestern
bun run types:check  # the root check-types skips this site
bun run build
bun run check:links  # after the build, which doesn't report broken links
```
