# Documentation site

The player guide and developer docs of Western, built with [Fumadocs](https://fumadocs.dev) on Astro.

```bash
bun run dev          # http://localhost:4000/twestern
bun run types:check
bun run build        # static files in dist/
bun run check:links  # after a build
```

It is published at https://thegamefatherco.github.io/twestern/ when a change reaches `main`.

Pages are in `content/docs`. To add or change one, see [This site](content/docs/developers/docs-site.mdx).
