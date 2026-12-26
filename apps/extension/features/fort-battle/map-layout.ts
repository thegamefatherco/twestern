import type { BattleSide, FortMap } from "./battle.ts";
import type { Move } from "./replay.ts";

/** A player with a place on the fort's grid, before or during a battle. */
export interface MapPlayer {
  /** `null` without a position. */
  cell: number | null;
  characterClass: string;
  health: number;
  id: number;
  /** Only known during a battle. */
  isOnline?: boolean;
  maxHealth: number;
  name: string;
  side: BattleSide;
}

/** Everyone in one cell. Players can share one until the battle starts. */
export interface OccupiedCell<T extends MapPlayer = MapPlayer> {
  cell: number;
  /** At least one; the user comes first. */
  players: [T, ...T[]];
}

/** Where a sector's name goes, in cells from the top left. */
export interface SectorLabel {
  /** How many cells next to each other the name has for itself. */
  room: number;
  text: string;
  x: number;
  y: number;
}

/** A row of cells in the same sector. */
interface Run {
  length: number;
  x: number;
  y: number;
}

export const pointOf = (
  { width }: Pick<FortMap, "width">,
  cell: number
): { x: number; y: number } => ({
  x: cell % width,
  y: Math.floor(cell / width),
});

/** The lines around every cell as an SVG path, with each cell `size` wide. */
export const gridLines = (
  { height, width }: Pick<FortMap, "height" | "width">,
  size: number
): string => {
  const lines: string[] = [];
  for (let x = 1; x < width; x += 1) {
    lines.push(`M${x * size} 0v${height * size}`);
  }
  for (let y = 1; y < height; y += 1) {
    lines.push(`M0 ${y * size}h${width * size}`);
  }
  return lines.join("");
};

/** The name of the sector a cell is in; undefined when it has none. */
export const sectorNameAt = (
  { cells, labels }: Pick<FortMap, "cells" | "labels">,
  cell: number | null
): string | undefined => labels[cells[cell ?? -1] ?? ""];

/** Lines from the middle of the old cell to the middle of the new one, as an SVG path. */
export const moveLines = (
  map: FortMap,
  moves: readonly Move[],
  size: number
): string =>
  moves
    // Only what is on the grid can be drawn.
    .filter(
      ({ from, to }) =>
        map.cells[from] !== undefined && map.cells[to] !== undefined
    )
    .map(({ from, to }) => {
      const [start, end] = [pointOf(map, from), pointOf(map, to)];
      const middle = size / 2;
      return `M${start.x * size + middle} ${start.y * size + middle}L${end.x * size + middle} ${end.y * size + middle}`;
    })
    .join("");

/** The lines between sectors as an SVG path, with each cell `size` wide. */
export const sectorBorders = (map: FortMap, size: number): string => {
  const { cells, width } = map;
  const lines: string[] = [];
  for (const [cell, sector] of cells.entries()) {
    const { x, y } = pointOf(map, cell);
    if (x > 0 && cells[cell - 1] !== sector) {
      lines.push(`M${x * size} ${y * size}v${size}`);
    }
    if (y > 0 && cells[cell - width] !== sector) {
      lines.push(`M${x * size} ${y * size}h${size}`);
    }
  }
  return lines.join("");
};

const runsBySector = (map: FortMap): Map<string, Run[]> => {
  const runs = new Map<string, Run[]>();
  for (const [cell, sector] of map.cells.entries()) {
    const { x, y } = pointOf(map, cell);
    const ofSector = runs.get(sector) ?? [];
    const last = ofSector.at(-1);
    if (last?.y === y && last.x + last.length === x) {
      last.length += 1;
    } else {
      ofSector.push({ length: 1, x, y });
    }
    runs.set(sector, ofSector);
  }
  return runs;
};

/** The widest row of a sector; of several, the one closest to its middle. */
const widestRun = (runs: readonly Run[]): Run | undefined => {
  const middle = ((runs.at(0)?.y ?? 0) + (runs.at(-1)?.y ?? 0)) / 2;
  return runs.toSorted(
    (a, b) =>
      b.length - a.length || Math.abs(a.y - middle) - Math.abs(b.y - middle)
  )[0];
};

/** Where the names of the sectors go. Those without a name are left out. */
export const sectorLabels = (map: FortMap): SectorLabel[] =>
  [...runsBySector(map)].flatMap(([sector, runs]) => {
    const text = map.labels[sector];
    const run = widestRun(runs);
    return text === undefined || run === undefined
      ? []
      : [
          {
            room: run.length,
            text,
            x: run.x + run.length / 2,
            y: run.y + 0.5,
          },
        ];
  });

/** The cells with players on them, row by row. Players without a place on the grid are left out. */
export const occupiedCells = <T extends MapPlayer>(
  { cells }: Pick<FortMap, "cells">,
  players: readonly T[],
  ownId: number | null
): OccupiedCell<T>[] => {
  const byCell = new Map<number, OccupiedCell<T>>();
  for (const player of players) {
    const { cell } = player;
    if (cell === null || cells[cell] === undefined) {
      continue;
    }
    const occupied = byCell.get(cell);
    if (occupied === undefined) {
      byCell.set(cell, { cell, players: [player] });
    } else if (player.id === ownId) {
      occupied.players.unshift(player);
    } else {
      occupied.players.push(player);
    }
  }
  return [...byCell.values()].toSorted((a, b) => a.cell - b.cell);
};

/** The cell a player is in; undefined for one who isn't on the grid any more. */
export const cellOfPlayer = <T extends MapPlayer>(
  occupied: readonly OccupiedCell<T>[],
  playerId: number | null
): OccupiedCell<T> | undefined =>
  occupied.find(({ players }) => players.some(({ id }) => id === playerId));

/** The next occupied cell, or the previous one, starting over at the end. */
export const stepFrom = <T extends MapPlayer>(
  occupied: readonly OccupiedCell<T>[],
  current: OccupiedCell<T> | undefined,
  step: -1 | 1
): OccupiedCell<T> | undefined => {
  if (current === undefined) {
    return occupied.at(step === 1 ? 0 : -1);
  }
  const index = occupied.indexOf(current) + step;
  return occupied.at(index % occupied.length);
};
