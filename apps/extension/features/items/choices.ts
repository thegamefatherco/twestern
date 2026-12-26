import type { ItemSource, OutfitGoal } from "@western/inventory/find-outfit";
import type { FortRole, FortSide } from "@western/inventory/fort-battle";
import type { Stat } from "@western/inventory/stats";

/** A stat to look for, and how much it counts next to the others. */
export interface WeightedStat {
  stat: Stat;
  weight: number;
}

/** What the user is looking for. Both goals are kept, so switching between them loses nothing. */
export interface FinderChoices {
  goal: OutfitGoal["type"];
  role: FortRole;
  side: FortSide;
  source: ItemSource;
  /** In the order they were added. */
  stats: WeightedStat[];
}

export const DEFAULT_CHOICES: FinderChoices = {
  goal: "stats",
  role: "damage",
  side: "attack",
  source: "mine",
  stats: [],
};

export const DEFAULT_WEIGHT = 1;
export const MIN_WEIGHT = 0.1;
export const MAX_WEIGHT = 100;

/** The weight typed in a field, or null when it can't be one. */
export const parseWeight = (text: string): number | null => {
  const weight = Number(text);
  return text.trim() !== "" && weight >= MIN_WEIGHT && weight <= MAX_WEIGHT
    ? weight
    : null;
};

export const addStat = (choices: FinderChoices, stat: Stat): FinderChoices =>
  choices.stats.some((entry) => entry.stat === stat)
    ? choices
    : {
        ...choices,
        stats: [...choices.stats, { stat, weight: DEFAULT_WEIGHT }],
      };

export const removeStat = (
  choices: FinderChoices,
  stat: Stat
): FinderChoices => ({
  ...choices,
  stats: choices.stats.filter((entry) => entry.stat !== stat),
});

export const setWeight = (
  choices: FinderChoices,
  stat: Stat,
  weight: number
): FinderChoices => ({
  ...choices,
  stats: choices.stats.map((entry) =>
    entry.stat === stat ? { stat, weight } : entry
  ),
});

/** What to search for, or null until a stat is picked. */
export const goalOf = ({
  goal,
  role,
  side,
  stats,
}: FinderChoices): OutfitGoal | null => {
  switch (goal) {
    case "fort": {
      return { role, side, type: "fort" };
    }
    case "stats": {
      return stats.length === 0
        ? null
        : {
            type: "stats",
            weights: Object.fromEntries(
              stats.map(({ stat, weight }) => [stat, weight])
            ),
          };
    }
    default: {
      const unhandled: never = goal;
      throw new Error(`Unhandled goal: ${JSON.stringify(unhandled)}`);
    }
  }
};
