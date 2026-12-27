import { expect, test } from "bun:test";

import type { FortMap } from "./battle.ts";
import {
  cellHeatOf,
  glowOf,
  heatOf,
  hottestCell,
  placedShotsOf,
} from "./heat.ts";
import type { HeatOptions } from "./heat.ts";
import type { LivePlayer } from "./messages.ts";
import type { BattleReplay, FighterState, ReplayRound } from "./replay.ts";
import { LIVE_PLAYER } from "./sample.ts";

const fighter = (id: number, side: LivePlayer["side"]) => ({
  ...LIVE_PLAYER,
  id,
  side,
});

const state = (cell: number, health = 900): FighterState => [
  cell,
  health,
  0,
  0,
  0,
  null,
  null,
  null,
  true,
];

const round = (
  number: number,
  states: (FighterState | null)[],
  shots: ReplayRound["shots"] = []
): ReplayRound => ({
  countedFromRound: 1,
  flagRounds: 0,
  round: number,
  shots,
  states,
});

/** An attacker, whose turn is first, and a defender. */
const replayWith = (
  rounds: BattleReplay["rounds"]
): Pick<BattleReplay, "fighters" | "rounds"> => ({
  fighters: [fighter(1, "attack"), fighter(2, "defense")],
  rounds,
});

/** Five cells wide and four high: sector "a" on the left, "b" on the right. */
const WIDTH = 5;
const HEIGHT = 4;
const MAP: FortMap = {
  cells: Array.from({ length: WIDTH * HEIGHT }, (_, cell) =>
    cell % WIDTH < 2 ? "a" : "b"
  ),
  height: HEIGHT,
  labels: { a: "N1", b: "S1" },
  width: WIDTH,
};

/** The totals as pairs of a cell and its value, without the empty ones. */
const filled = (totals: readonly number[]): [number, number][] =>
  [...totals.entries()].filter(([, total]) => total !== 0);

const totalsWith = (entries: Readonly<Record<number, number>>): number[] =>
  MAP.cells.map((_, cell) => entries[cell] ?? 0);

test("places each shot where both were at that moment", () => {
  const replay = replayWith([
    round(0, [state(0), state(9)]),
    round(
      1,
      [state(1), state(8)],
      [
        [0, 1, 80],
        [1, 0, 50],
      ]
    ),
  ]);
  expect(placedShotsOf(replay)).toEqual([
    [],
    [
      // The defender hasn't had their turn yet.
      {
        damage: 80,
        shooter: { cell: 0, side: "attack" },
        target: { cell: 9, side: "defense" },
      },
      // By then the attacker has moved; the defender shoots before they move.
      {
        damage: 50,
        shooter: { cell: 9, side: "defense" },
        target: { cell: 1, side: "attack" },
      },
    ],
  ]);
});

test("takes the cells after the round when the one before is missing", () => {
  const replay = replayWith([
    round(0, [state(0), state(9)]),
    round(2, [state(1), state(8)], [[0, 1, 80]]),
  ]);
  expect(placedShotsOf(replay)[1]).toEqual([
    {
      damage: 80,
      shooter: { cell: 1, side: "attack" },
      target: { cell: 8, side: "defense" },
    },
  ]);
});

test("counts whoever passed out, and leaves out players without a place", () => {
  const replay = replayWith([
    round(0, [state(0), state(9)]),
    round(1, [state(0), state(9, 0)], [[0, 1, 900]]),
    round(3, [state(0), null], [[0, 1, 10]]),
  ]);
  const [, knockout, unknown] = placedShotsOf(replay);
  expect(knockout?.[0]?.target.cell).toBe(9);
  expect(unknown).toEqual([]);
});

/** The attacker at 0 hits the one at 9 twice and misses once; the defender hits back once. */
const SHOTS = placedShotsOf(
  replayWith([
    round(0, [state(0), state(9)]),
    round(1, [state(0), state(9)], [[0, 1, 80]]),
    round(
      2,
      [state(0), state(9)],
      [
        [0, 1, null],
        [1, 0, 50],
      ]
    ),
    round(3, [state(0), state(9)], [[0, 1, 20]]),
  ])
);
const heat = (
  options: Partial<HeatOptions>,
  index = SHOTS.length - 1
): [number, number][] =>
  filled(
    heatOf(
      MAP,
      { index, shots: SHOTS },
      { measure: "taken", range: "battle", side: null, ...options }
    )
  );

test("adds up the damage where it landed, the shots, or where they came from", () => {
  expect(heat({ measure: "taken" })).toEqual([
    [0, 50],
    [9, 100],
  ]);
  expect(heat({ measure: "targeted" })).toEqual([
    [0, 1],
    [9, 3],
  ]);
  expect(heat({ measure: "dealt" })).toEqual([
    [0, 100],
    [9, 50],
  ]);
});

test("counts only the rounds in the range", () => {
  expect(heat({ range: "round" }, 2)).toEqual([[0, 50]]);
  expect(heat({ range: "until" }, 2)).toEqual([
    [0, 50],
    [9, 80],
  ]);
  expect(heat({ range: "battle" }, 0)).toEqual([
    [0, 50],
    [9, 100],
  ]);
});

test("counts only the cells where the picked side stood", () => {
  expect(heat({ side: "defense" })).toEqual([[9, 100]]);
  expect(heat({ measure: "dealt", side: "defense" })).toEqual([[9, 50]]);
});

test("ignores cells that aren't on the grid", () => {
  const shots = placedShotsOf(
    replayWith([round(1, [state(0), state(999)], [[0, 1, 80]])])
  );
  const totals = heatOf(
    MAP,
    { index: 0, shots },
    { measure: "taken", range: "battle", side: null }
  );
  expect(totals).toHaveLength(MAP.cells.length);
  expect(filled(totals)).toEqual([]);
});

test("spreads the heat evenly around the hottest place", () => {
  const glow = glowOf(MAP, totalsWith({ 7: 40 }));
  expect(glow[7]).toBe(1);
  const [left, right, above, below] = [6, 8, 2, 12].map((cell) => glow[cell]);
  expect(left).toBeGreaterThan(0);
  expect(left).toBeLessThan(1);
  expect([right, above, below]).toEqual([left, left, left]);
});

test("adds up what several cells spread to the same place", () => {
  const glow = glowOf(MAP, totalsWith({ 12: 40, 2: 40, 6: 40, 8: 40 }));
  expect(glow[7]).toBe(1);
  expect(glow[6]).toBeLessThan(1);
});

test("doesn't go on at the other edge of the map", () => {
  // The last cell of the first row, and the first one of the second.
  const glow = glowOf(MAP, totalsWith({ 4: 40 }));
  expect(glow[5]).toBe(0);
  expect(glow[9]).toBeGreaterThan(0);
});

test("has no glow and no hottest cell without shots", () => {
  const totals = totalsWith({});
  expect(filled(glowOf(MAP, totals))).toEqual([]);
  expect(hottestCell(totals)).toBeUndefined();
});

test("tells the exact numbers of a cell and its sector", () => {
  const totals = totalsWith({ 0: 50, 1: 5, 9: 100 });
  expect(hottestCell(totals)).toBe(9);
  expect(cellHeatOf(MAP, totals, 0)).toEqual({
    cell: 0,
    sectorTotal: 55,
    total: 50,
  });
  expect(cellHeatOf(MAP, totals, 6)).toEqual({
    cell: 6,
    sectorTotal: 55,
    total: 0,
  });
});
