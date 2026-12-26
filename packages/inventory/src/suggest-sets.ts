import { findBestOutfit } from "./best-outfit.ts";
import type { CatalogItem, CatalogSet } from "./catalog.ts";
import type { Rate, Rated } from "./fort-battle.ts";
import { outfitStats, wornSets } from "./outfit.ts";
import type { Outfit, Pool, PoolMaker } from "./outfit.ts";
import type { StatVector } from "./stats.ts";

/** A set that would make an outfit better, and the outfit it makes. */
export interface Suggestion {
  /** The items of the set that the outfit needs and the user doesn't have. */
  missing: CatalogItem[];
  outfit: Outfit;
  /** To read the outfit with: it has the missing items too. */
  pool: Pool;
  rating: number;
  set: CatalogSet;
}

/** The outfit to improve, and how it was found. */
export interface OutfitToImprove {
  /** Finds a better outfit from one that is close. Not needed when `weights` say it all. */
  improve?: (pool: Pool, start: Outfit) => Rated;
  outfit: Outfit;
  pool: Pool;
  rate: Rate;
  /** What each stat is worth for the outfit. */
  weights: StatVector;
}

/** How many of the most promising sets are looked at closely, when `improve` is needed. */
const SHORTLIST_SIZE = 30;
const MAX_SUGGESTIONS = 15;
const MIN_GAIN = 1e-6;

const byRating = (a: Suggestion, b: Suggestion): number => b.rating - a.rating;

const getsBonus = (pool: Pool, outfit: Outfit, set: CatalogSet): boolean =>
  [...wornSets(pool, outfit)].some(
    ([worn, count]) =>
      worn.set === set && worn.stages[count]?.some((value) => value !== 0)
  );

/**
 * The sets that would improve an outfit the most, if the user had them: the best first. Each is
 * tried on its own, so two sets that only help together aren't found.
 */
export const suggestSets = (
  { improve, outfit, pool, rate, weights }: OutfitToImprove,
  sets: readonly CatalogSet[],
  pools: PoolMaker,
  /** The item, when the user doesn't have it but could wear it. */
  missingItemOf: (id: number) => CatalogItem | undefined
): Suggestion[] => {
  const base = rate(outfitStats(pool, outfit));

  const suggestionOf = (
    set: CatalogSet,
    extended: Pool,
    found: Outfit
  ): Suggestion => ({
    missing: found
      .map(({ item }) => item)
      .filter((item) => missingItemOf(item.id) !== undefined),
    outfit: found,
    pool: extended,
    rating: rate(outfitStats(extended, found)),
    set,
  });
  const isHelpful = (suggestion: Suggestion): boolean =>
    suggestion.rating > base + MIN_GAIN &&
    suggestion.missing.length > 0 &&
    getsBonus(suggestion.pool, suggestion.outfit, suggestion.set);

  const tried = sets.flatMap((set): Suggestion[] => {
    const added = [...new Set(set.items)].flatMap(
      (id) => missingItemOf(id) ?? []
    );
    if (added.length === 0) {
      return [];
    }
    const extended = pools.extend(pool, added);
    return [suggestionOf(set, extended, findBestOutfit(extended, weights))];
  });
  const suggestions =
    improve === undefined
      ? tried
      : tried
          .toSorted(byRating)
          .slice(0, SHORTLIST_SIZE)
          .map(({ outfit: start, pool: extended, set }) =>
            suggestionOf(set, extended, improve(extended, start).outfit)
          );
  return suggestions
    .filter(isHelpful)
    .toSorted(byRating)
    .slice(0, MAX_SUGGESTIONS);
};
