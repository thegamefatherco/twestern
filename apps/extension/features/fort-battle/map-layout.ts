import type { BattleSide, FortMap, MapPoint } from "./battle.ts";
import type { Move } from "./replay.ts";
import type { PlayerRole } from "./roles.ts";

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
  /** What they stand out as; left out before the battle. */
  role?: PlayerRole | null;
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
): MapPoint => ({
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

/**
 * Whose each sector is. A sector belongs to the side that has someone in it, and the other side
 * can't enter it until it is empty again. Those left out are neutral: open to both sides.
 */
export const sectorOwners = (
  { cells }: Pick<FortMap, "cells">,
  players: readonly Pick<MapPlayer, "cell" | "health" | "side">[]
): Map<string, BattleSide> => {
  const owners = new Map<string, BattleSide>();
  for (const { cell, health, side } of players) {
    const sector = cell === null ? undefined : cells[cell];
    if (sector !== undefined && health > 0) {
      owners.set(sector, side);
    }
  }
  return owners;
};

/**
 * Strips along the inside of the sectors' edges as one SVG path. They overlap in the corners, so
 * fill it as a whole: a see-through color then stays even.
 */
export const innerBorders = (
  map: FortMap,
  sectors: ReadonlySet<string>,
  { cellSize, thickness }: { cellSize: number; thickness: number }
): string => {
  const { cells, height, width } = map;
  const strips: string[] = [];
  const far = cellSize - thickness;
  for (const [cell, sector] of cells.entries()) {
    if (!sectors.has(sector)) {
      continue;
    }
    const { x, y } = pointOf(map, cell);
    const isInside = (dx: number, dy: number): boolean =>
      x + dx >= 0 &&
      x + dx < width &&
      y + dy >= 0 &&
      y + dy < height &&
      cells[cell + dy * width + dx] === sector;
    const addStrip = (left: number, top: number, w: number, h: number) => {
      strips.push(
        `M${x * cellSize + left} ${y * cellSize + top}h${w}v${h}h${-w}z`
      );
    };
    if (!isInside(0, -1)) {
      addStrip(0, 0, cellSize, thickness);
    }
    if (!isInside(1, 0)) {
      addStrip(far, 0, thickness, cellSize);
    }
    if (!isInside(0, 1)) {
      addStrip(0, far, cellSize, thickness);
    }
    if (!isInside(-1, 0)) {
      addStrip(0, 0, thickness, cellSize);
    }
    // Where the edge turns around another sector's corner, only the diagonal cell is outside.
    for (const dx of [-1, 1]) {
      for (const dy of [-1, 1]) {
        if (isInside(dx, 0) && isInside(0, dy) && !isInside(dx, dy)) {
          addStrip(dx < 0 ? 0 : far, dy < 0 ? 0 : far, thickness, thickness);
        }
      }
    }
  }
  return strips.join("");
};

/** The name of the sector a cell is in; undefined when it has none. */
export const sectorNameAt = (
  { cells, labels }: Pick<FortMap, "cells" | "labels">,
  cell: number | null
): string | undefined => labels[cells[cell ?? -1] ?? ""];

/** How far the sides of an arrow's head go back along it, and away from it, as shares of a cell. */
const HEAD_LENGTH = 0.25;
const HEAD_WIDTH = 0.18;
/** Between the tip and the marker, as a share of a cell. */
const TIP_GAP = 0.1;

/** How far a marker reaches from its middle, in a direction of length 1. */
const reachOf = (
  side: BattleSide,
  markerSize: number,
  { x, y }: MapPoint
): number =>
  // The attackers' markers are squares, the defenders' are circles.
  side === "attack"
    ? markerSize / 2 / Math.max(Math.abs(x), Math.abs(y))
    : markerSize / 2;

/** One decimal is more than anyone can see, and keeps the path short. */
const inPath = (x: number, y: number): string =>
  `${Number(x.toFixed(1))} ${Number(y.toFixed(1))}`;

/** The middle of a cell in the drawing. */
const middleOf = (
  map: Pick<FortMap, "width">,
  cell: number,
  cellSize: number
): MapPoint => {
  const { x, y } = pointOf(map, cell);
  return { x: (x + 0.5) * cellSize, y: (y + 0.5) * cellSize };
};

/** One end of a shot: a player's marker. */
export interface ShotEnd {
  cell: number;
  markerSize: number;
  side: BattleSide;
}

/**
 * Between the edges of the shooter's and the target's marker. Only a point between the two when
 * their markers touch.
 */
export const shotLine = (
  map: Pick<FortMap, "width">,
  shooter: ShotEnd,
  target: ShotEnd,
  cellSize: number
): { end: MapPoint; middle: MapPoint; start: MapPoint } => {
  const from = middleOf(map, shooter.cell, cellSize);
  const to = middleOf(map, target.cell, cellSize);
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  // Whoever shot can have moved to where the target fell.
  if (distance === 0) {
    return { end: to, middle: to, start: to };
  }
  const direction = {
    x: (to.x - from.x) / distance,
    y: (to.y - from.y) / distance,
  };
  const first = reachOf(shooter.side, shooter.markerSize, direction);
  const last = distance - reachOf(target.side, target.markerSize, direction);
  const at = (length: number): MapPoint => ({
    x: from.x + direction.x * length,
    y: from.y + direction.y * length,
  });
  const middle = at((first + last) / 2);
  return first < last
    ? { end: at(last), middle, start: at(first) }
    : { end: middle, middle, start: middle };
};

/** The way through the middles of cells as an SVG path, one line for each run of them. */
export const trailPath = (
  map: Pick<FortMap, "width">,
  runs: readonly (readonly number[])[],
  cellSize: number
): string =>
  runs
    .filter(({ length }) => length > 1)
    .map(
      (run) =>
        `M${run
          .map((cell) => {
            const { x, y } = middleOf(map, cell, cellSize);
            return inPath(x, y);
          })
          .join("L")}`
    )
    .join("");

/** The line of an arrow and its head as SVG paths: a dashed line still has a solid head. */
interface Arrow {
  head: string;
  line: string;
}

/** From the middle of the old cell to the edge of the player's marker in the new one. */
const moveArrow = (
  map: FortMap,
  { from, side, to }: Move,
  { cellSize, markerSize }: { cellSize: number; markerSize: number }
): Arrow => {
  const { x: startX, y: startY } = middleOf(map, from, cellSize);
  const end = middleOf(map, to, cellSize);
  const [dx, dy] = [end.x - startX, end.y - startY];
  const distance = Math.hypot(dx, dy);
  const [x, y] = [dx / distance, dy / distance];
  const length =
    distance - reachOf(side, markerSize, { x, y }) - TIP_GAP * cellSize;
  const [tipX, tipY] = [startX + x * length, startY + y * length];
  const back = HEAD_LENGTH * cellSize;
  const out = HEAD_WIDTH * cellSize;
  const tip = inPath(tipX, tipY);
  const left = inPath(tipX - x * back + y * out, tipY - y * back - x * out);
  const right = inPath(tipX - x * back - y * out, tipY - y * back + x * out);
  return {
    head: `M${left}L${tip}L${right}`,
    line: `M${inPath(startX, startY)}L${tip}`,
  };
};

const arrowsOf = (
  map: FortMap,
  moves: readonly Move[],
  sizes: { cellSize: number; markerSize: number }
): Arrow[] =>
  moves
    // Only what is on the grid can be drawn.
    .filter(
      ({ from, to }) =>
        from !== to &&
        map.cells[from] !== undefined &&
        map.cells[to] !== undefined
    )
    .map((move) => moveArrow(map, move, sizes));

/** An arrow for each move as one SVG path. The tips end at markers as large as `markerSize`. */
export const moveArrows = (
  map: FortMap,
  moves: readonly Move[],
  sizes: { cellSize: number; markerSize: number }
): string =>
  arrowsOf(map, moves, sizes)
    .map(({ head, line }) => line + head)
    .join("");

/** Arrows to where players are about to go, as one path for the lines and one for the heads. */
export const nextMoveArrows = (
  map: FortMap,
  moves: readonly Move[],
  cellSize: number
): Arrow => {
  // Nobody's marker is there yet, so the tips go up to the middle.
  const arrows = arrowsOf(map, moves, { cellSize, markerSize: 0 });
  return {
    head: arrows.map(({ head }) => head).join(""),
    line: arrows.map(({ line }) => line).join(""),
  };
};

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

/** The cell a step away; the same one at the edge of the grid. */
export const cellBeside = (
  { height, width }: Pick<FortMap, "height" | "width">,
  cell: number,
  step: MapPoint
): number => {
  const { x, y } = pointOf({ width }, cell);
  const [nextX, nextY] = [x + step.x, y + step.y];
  return nextX >= 0 && nextX < width && nextY >= 0 && nextY < height
    ? nextY * width + nextX
    : cell;
};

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
