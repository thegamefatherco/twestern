import type { Catalog } from "@western/inventory/catalog";
import { GAME_DOMAINS } from "@western/proxy/domains";

/** The items of one market. */
export interface StoredCatalog {
  /**
   * A `Catalog` as text. Chrome counts the memory a value takes in session storage, and as an
   * object the many small lists of a catalog take more than the 10 MB there are.
   */
  json: string;
  /** When it was read, to drop the oldest. */
  savedAt: number;
}

export type StoredCatalogs = Readonly<Record<string, StoredCatalog>>;

/** Each takes over 2 MB, and in some browsers twice that. */
const MAX_CATALOGS = 2;

/** The market of a world: all its worlds have the same items, in the same language. */
export const marketOf = (server: string): string =>
  GAME_DOMAINS.find((domain) => server.endsWith(`.${domain}`)) ?? server;

/** Adds a market's items, and drops those that weren't opened for the longest time. */
export const addCatalog = (
  catalogs: StoredCatalogs,
  market: string,
  catalog: Catalog,
  now: number
): Record<string, StoredCatalog> =>
  Object.fromEntries(
    Object.entries({
      ...catalogs,
      [market]: { json: JSON.stringify(catalog), savedAt: now },
    })
      .toSorted(([, a], [, b]) => b.savedAt - a.savedAt)
      .slice(0, MAX_CATALOGS)
  );

/** The items as they were stored: the background has already checked them. */
export const readStoredCatalog = ({ json }: StoredCatalog): Catalog =>
  JSON.parse(json) as Catalog;
