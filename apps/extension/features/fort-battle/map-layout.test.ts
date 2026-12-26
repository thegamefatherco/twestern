import { expect, test } from "bun:test";

import type { FortMap } from "./battle.ts";
import {
  cellOfPlayer,
  gridLines,
  moveLines,
  occupiedCells,
  sectorBorders,
  sectorLabels,
  sectorNameAt,
  stepFrom,
} from "./map-layout.ts";
import { LIVE_PLAYER } from "./sample.ts";

/** A tower, "t", in the corner of a field, "f". */
const MAP: FortMap = {
  cells: [..."ttf", ..."fff"],
  height: 2,
  labels: { f: "N1", t: "TA" },
  width: 3,
};

test("draws lines between sectors, but not within one or around the grid", () => {
  expect(sectorBorders(MAP, 10)).toBe("M20 0v10M0 10h10M10 10h10");
});

test("puts a sector's name in the middle of its widest row", () => {
  expect(sectorLabels(MAP)).toEqual([
    { room: 2, text: "TA", x: 1, y: 0.5 },
    { room: 3, text: "N1", x: 1.5, y: 1.5 },
  ]);
});

test("prefers the middle row of a sector with equal rows, and skips nameless ones", () => {
  const map = {
    cells: [..."abababab"],
    height: 4,
    labels: { a: "S1" },
    width: 2,
  };
  expect(
    sectorLabels({ ...map, cells: map.cells.slice(0, 6), height: 3 })
  ).toEqual([{ room: 1, text: "S1", x: 0.5, y: 1.5 }]);
});

test("groups players by cell, with the user first", () => {
  const players = [
    { ...LIVE_PLAYER, cell: 4, id: 1 },
    { ...LIVE_PLAYER, cell: 0, id: 2 },
    { ...LIVE_PLAYER, cell: 4, id: 3 },
    { ...LIVE_PLAYER, cell: null, id: 4 },
    { ...LIVE_PLAYER, cell: 6, id: 5 },
  ];
  const occupied = occupiedCells(MAP, players, 3);
  expect(
    occupied.map(({ cell, players: inCell }) => [
      cell,
      inCell.map(({ id }) => id),
    ])
  ).toEqual([
    [0, [2]],
    [4, [3, 1]],
  ]);
  expect(cellOfPlayer(occupied, 1)?.cell).toBe(4);
  expect(cellOfPlayer(occupied, 5)).toBeUndefined();
  expect(cellOfPlayer(occupied, null)).toBeUndefined();
});

test("steps through the players both ways, and starts over at the end", () => {
  const occupied = occupiedCells(
    MAP,
    [0, 2, 5].map((cell) => ({ ...LIVE_PLAYER, cell, id: cell })),
    null
  );
  const [first, second, last] = occupied;
  expect(stepFrom(occupied, undefined, 1)).toBe(first);
  expect(stepFrom(occupied, undefined, -1)).toBe(last);
  expect(stepFrom(occupied, first, 1)).toBe(second);
  expect(stepFrom(occupied, last, 1)).toBe(first);
  expect(stepFrom(occupied, first, -1)).toBe(last);
  expect(stepFrom([], undefined, 1)).toBeUndefined();
});

test("draws the grid between the cells, but not around it", () => {
  expect(gridLines(MAP, 10)).toBe("M10 0v20M20 0v20M0 10h30");
});

test("draws moves from middle to middle, and skips those off the grid", () => {
  const move = { playerId: 1, side: "attack" as const };
  expect(
    moveLines(
      MAP,
      [
        { ...move, from: 0, to: 5 },
        { ...move, from: 0, to: 6 },
      ],
      10
    )
  ).toBe("M5 5L25 15");
});

test("knows the sector of a cell", () => {
  expect(sectorNameAt(MAP, 0)).toBe("TA");
  expect(sectorNameAt(MAP, 5)).toBe("N1");
  expect(sectorNameAt(MAP, 6)).toBeUndefined();
  expect(sectorNameAt(MAP, null)).toBeUndefined();
});
