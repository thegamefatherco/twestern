# @western/types

Types of the game's global objects, such as `Character` and `TaskQueue`. It has no code.

```ts
import type { TheWestWindow } from "@western/types/parent/window.d";

const { Character } = window as unknown as Partial<TheWestWindow>;
```

They are written by hand, so compare them with `fixtures/tw2game.ro_RO.js` before you rely on one.

More: [UI and game types](../../apps/fumadocs/content/docs/developers/packages/ui-and-types.mdx).
