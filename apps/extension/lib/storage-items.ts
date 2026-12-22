import type { PlayerSnapshot } from "@western/player/snapshot-schema";

/** The last player seen on each game server, by host. */
export const playersItem = storage.defineItem<Record<string, PlayerSnapshot>>(
  "local:players",
  { fallback: {} }
);

export const blockFaroItem = storage.defineItem<boolean>("local:block-faro", {
  fallback: true,
});
