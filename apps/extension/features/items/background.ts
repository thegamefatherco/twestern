import type { Catalog } from "@western/inventory/catalog";

import {
  createQueuedUpdater,
  createServerUpdater,
} from "../../core/queued-update.ts";
import { addCatalog, marketOf } from "./catalogs.ts";
import { gearItem, itemCatalogsItem } from "./storage.ts";
import type { StoredGear } from "./storage.ts";

const updateCatalogs = createQueuedUpdater(itemCatalogsItem, "the items");
const updateGear = createServerUpdater(gearItem, "the gear");

/** Keeps the items of a world's market. */
export const saveItemCatalog = async (
  server: string,
  catalog: Catalog
): Promise<void> => {
  const market = marketOf(server);
  const isSaved = await updateCatalogs((catalogs) =>
    addCatalog(catalogs, market, catalog, Date.now())
  );
  if (!isSaved) {
    // There may be no room for another market's items next to these.
    await updateCatalogs(() => addCatalog({}, market, catalog, Date.now()));
  }
};

/** Keeps what the character of a game server owns and wears. */
export const saveGear = async (
  server: string,
  gear: StoredGear
): Promise<void> => {
  await updateGear(server, () => gear);
};
