# @western/ui

[shadcn/ui](https://ui.shadcn.com) components on Base UI, with Tailwind CSS. Shared by the extension, the web app and the player card.

```tsx
import { Button } from "@western/ui/components/button";
import { cn } from "@western/ui/lib/utils";
```

To add a component, run this from the root of the repository:

```bash
npx shadcn@latest add dialog -c packages/ui
```

`Gauge`, `Fact`, `EmptyState` and `lib/text.ts` are our own. See [UI and game types](../../apps/fumadocs/content/docs/developers/packages/ui-and-types.mdx).

Colors and other design tokens are in `src/styles/globals.css`.
