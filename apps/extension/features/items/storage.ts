import type { Build, Gear } from "@western/inventory/catalog";

import type { StoredCatalog } from "./catalogs.ts";
import type { FinderChoices } from "./choices.ts";

/** The character without equipment, and what it owns and wears. */
export interface StoredGear {
  build: Build;
  gear: Gear;
}

/** The gear last seen on each game server, by host. */
export const gearItem = storage.defineItem<Record<string, StoredGear>>(
  "local:gear",
  { fallback: {} }
);

/**
 * The items of each market, by its domain. In memory only: they take over 2 MB, which the sounds
 * don't leave free on the disk, and the game sends them again each time it is opened.
 */
export const itemCatalogsItem = storage.defineItem<
  Record<string, StoredCatalog>
>("session:item-catalogs", { fallback: {} });

/** What the user is looking for on each game server, by host. Only the panel writes it. */
export const finderChoicesItem = storage.defineItem<
  Record<string, FinderChoices>
>("local:item-finder", { fallback: {} });
