import { expect, test } from "bun:test";

import type { Move } from "./replay.ts";
import { roundText } from "./round-text.ts";
import { LIVE_PLAYER } from "./sample.ts";

const MAP = {
  cells: [..."aabc"],
  height: 1,
  labels: { a: "N1", b: "N2" },
  width: 4,
};
const PLAYERS = [
  { ...LIVE_PLAYER, id: 1, name: "Ada" },
  { ...LIVE_PLAYER, id: 2, name: "Bo" },
];

const textOf = (move: Partial<Move> | null, damage?: number | null): string =>
  roundText(
    MAP,
    {
      players: PLAYERS,
      shots:
        damage === undefined ? [] : [{ damage, shooterId: 1, targetId: 2 }],
    },
    move === null
      ? []
      : [{ from: 0, playerId: 1, side: "attack", to: 2, ...move }],
    1
  );

test("says where a player went and whom they shot", () => {
  expect(textOf({}, 1240)).toBe("Moved from N1 to N2. Hit Bo for 1.24k.");
  expect(textOf({ to: 1 }, null)).toBe("Moved within N1. Missed Bo.");
  expect(textOf({ to: 3 })).toBe("Moved.");
  expect(textOf(null, 0)).toBe("Hit Bo, who was already out.");
});

test("says nothing about a player who did nothing", () => {
  expect(textOf(null)).toBe("");
  expect(textOf({ playerId: 2 })).toBe("");
});
