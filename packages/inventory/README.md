# @western/inventory

Reads the game's items and sets, and finds the best outfit for some stats or for a fort battle. Used by the extension.

| Import | What it gives |
| --- | --- |
| `@western/inventory/find-outfit` | `findOutfit()`, the whole search |
| `@western/inventory/catalog` | The types of items, sets, gear and the character |
| `@western/inventory/catalog-schema` | The same as zod schemas |
| `@western/inventory/read-catalog`, `read-gear` | Copy them out of the game |
| `@western/inventory/fort-battle` | The fort battle formulas and roles |

```bash
bun run test
bun run check-types
```

More, including how the search works: [Inventory](../../apps/fumadocs/content/docs/developers/packages/inventory.mdx).
