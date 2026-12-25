# @western/player

Reads, validates and shows a player. Used by the extension and the web app.

| Import | What it gives |
| --- | --- |
| `@western/player/snapshot-schema` | `playerSnapshotSchema` and the `PlayerSnapshot` type |
| `@western/player/read-player` | `readPlayer()`, which copies a player out of the game |
| `@western/player/player-card` | `PlayerCard` |
| `@western/player/sample` | `SAMPLE_PLAYER`, a made-up player |

```bash
bun run test
bun run check-types
```

More, including the game's quirks: [Player](../../apps/fumadocs/content/docs/developers/packages/player.mdx).
