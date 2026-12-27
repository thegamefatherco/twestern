/** Where on the fort's grid the shots of a battle fell, and where they came from. */
import type { BattleSide, FortMap } from "./battle.ts";
import { pointOf } from "./map-layout.ts";
import type { BattleReplay, ReplayRound } from "./replay.ts";

/** What the heatmap adds up, in the order the menu lists them. */
export const HEAT_MEASURES = ["taken", "targeted", "dealt"] as const;

export type HeatMeasure = (typeof HEAT_MEASURES)[number];

/** Which rounds it adds up: the one shown, all until then, or all there are. */
export const HEAT_RANGES = ["round", "until", "battle"] as const;

export type HeatRange = (typeof HEAT_RANGES)[number];

/** What the user picked for the heatmap. */
export interface HeatOptions {
  isOn: boolean;
  measure: HeatMeasure;
  range: HeatRange;
  /** Counts only the cells where this side's players stood; `null` for both sides. */
  side: BattleSide | null;
}

/** Where a player stood when a shot was fired. */
interface Stand {
  cell: number;
  side: BattleSide;
}

export interface PlacedShot {
  /** `null` for a miss. */
  damage: number | null;
  shooter: Stand;
  target: Stand;
}

/** The shots of a battle for each recorded round, and which of the rounds is shown. */
export interface HeatSource {
  /** The place of the round in `shots`. */
  index: number;
  shots: readonly (readonly PlacedShot[])[];
}

const placedShotsIn = (
  fighters: BattleReplay["fighters"],
  before: ReplayRound | undefined,
  after: ReplayRound
): PlacedShot[] => {
  const earlier =
    before !== undefined && before.round + 1 === after.round
      ? before.states
      : undefined;
  const standOf = (place: number, hasMoved: boolean): Stand | undefined => {
    const side = fighters[place]?.side;
    const now = after.states[place]?.[0];
    const cell = hasMoved ? now : (earlier?.[place]?.[0] ?? now);
    return side === undefined || cell === undefined
      ? undefined
      : { cell, side };
  };
  return after.shots.flatMap(([shooter, target, damage]): PlacedShot[] => {
    // One player goes after the other, and each of them shoots before they move.
    const from = standOf(shooter, false);
    const at = standOf(target, target < shooter);
    return from === undefined || at === undefined
      ? []
      : [{ damage, shooter: from, target: at }];
  });
};

/**
 * The shots of each recorded round, with the cells everyone was in at that moment. A round only has
 * the cells after it, so without the round before, those are the best guess.
 */
export const placedShotsOf = ({
  fighters,
  rounds,
}: Pick<BattleReplay, "fighters" | "rounds">): PlacedShot[][] =>
  rounds.map((round, index) =>
    placedShotsIn(fighters, rounds[index - 1], round)
  );

const shotsInRange = (
  { index, shots }: HeatSource,
  range: HeatRange
): readonly (readonly PlacedShot[])[] => {
  switch (range) {
    case "round": {
      return shots.slice(index, index + 1);
    }
    case "until": {
      return shots.slice(0, index + 1);
    }
    case "battle": {
      return shots;
    }
    default: {
      const unhandled: never = range;
      throw new Error(`Unhandled range: ${String(unhandled)}`);
    }
  }
};

/** Whose cell a shot counts for, and for how much. */
const heatOfShot = (
  { damage, shooter, target }: PlacedShot,
  measure: HeatMeasure
): { stand: Stand; value: number } => {
  switch (measure) {
    case "taken": {
      return { stand: target, value: damage ?? 0 };
    }
    case "targeted": {
      return { stand: target, value: 1 };
    }
    case "dealt": {
      return { stand: shooter, value: damage ?? 0 };
    }
    default: {
      const unhandled: never = measure;
      throw new Error(`Unhandled measure: ${String(unhandled)}`);
    }
  }
};

/** The total of every cell, in the order of `FortMap.cells`. */
export const heatOf = (
  { cells }: Pick<FortMap, "cells">,
  source: HeatSource,
  { measure, range, side }: Pick<HeatOptions, "measure" | "range" | "side">
): number[] => {
  const totals = cells.map(() => 0);
  for (const shot of shotsInRange(source, range).flat()) {
    const { stand, value } = heatOfShot(shot, measure);
    const total = totals[stand.cell];
    if (total !== undefined && (side === null || side === stand.side)) {
      totals[stand.cell] = total + value;
    }
  }
  return totals;
};

/** How far a cell's heat spreads, in cells: the standard deviation of a bell curve. */
const SPREAD = 0.8;
/** Farther away, next to nothing is left of it. */
const REACH = 2;

/**
 * The totals spread out over the cells around them, from 0 to 1 for the hottest place. Makes areas
 * stand out, where the totals alone would be scattered dots.
 */
export const glowOf = (
  map: Pick<FortMap, "height" | "width">,
  totals: readonly number[]
): number[] => {
  const { height, width } = map;
  const glow = totals.map(() => 0);
  for (const [cell, total] of totals.entries()) {
    if (total === 0) {
      continue;
    }
    const { x, y } = pointOf(map, cell);
    for (let dy = -REACH; dy <= REACH; dy += 1) {
      for (let dx = -REACH; dx <= REACH; dx += 1) {
        const [toX, toY] = [x + dx, y + dy];
        if (toX >= 0 && toX < width && toY >= 0 && toY < height) {
          const near = toY * width + toX;
          const share = Math.exp(-(dx * dx + dy * dy) / (2 * SPREAD * SPREAD));
          glow[near] = (glow[near] ?? 0) + total * share;
        }
      }
    }
  }
  let highest = 0;
  for (const value of glow) {
    highest = Math.max(highest, value);
  }
  return highest === 0 ? glow : glow.map((value) => value / highest);
};

/** The exact numbers behind the glow at one cell. */
export interface CellHeat {
  cell: number;
  /** Of all cells in the same sector. */
  sectorTotal: number;
  total: number;
}

export const cellHeatOf = (
  { cells }: Pick<FortMap, "cells">,
  totals: readonly number[],
  cell: number
): CellHeat => {
  let sectorTotal = 0;
  for (const [other, total] of totals.entries()) {
    if (cells[other] === cells[cell]) {
      sectorTotal += total;
    }
  }
  return { cell, sectorTotal, total: totals[cell] ?? 0 };
};

/** The cell with the highest total, the first of several; undefined without any heat. */
export const hottestCell = (totals: readonly number[]): number | undefined => {
  let hottest: number | undefined;
  for (const [cell, total] of totals.entries()) {
    if (total > (totals[hottest ?? -1] ?? 0)) {
      hottest = cell;
    }
  }
  return hottest;
};
