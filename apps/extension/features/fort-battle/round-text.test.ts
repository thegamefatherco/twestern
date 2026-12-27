import { expect, test } from "bun:test";

import type { Move } from "./replay.ts";
import { actionParts } from "./round-text.ts";
import type { PlayerNames } from "./round-text.ts";

const MAP = {
  cells: [..."aabc"],
  height: 1,
  labels: { a: "N1", b: "N2" },
  width: 4,
};
const NAMES: PlayerNames = new Map([
  [1, { name: "Ada", side: "attack" }],
  [2, { name: "dudu", side: "defense" }],
]);

const actionText = (...args: Parameters<typeof actionParts>): string =>
  actionParts(...args)
    .map((part) => (typeof part === "string" ? part : part.name))
    .join("");

const moveText = (playerId: number | null, move: Partial<Move> = {}): string =>
  actionText(
    {
      move: { from: 0, playerId: 1, side: "attack", to: 2, ...move },
      type: "move",
    },
    { map: MAP, names: NAMES, playerId }
  );

const shotText = (
  playerId: number | null,
  damage: number | null,
  isKnockout = false
): string =>
  actionText(
    { damage, isKnockout, shooterId: 1, targetId: 2, type: "shot" },
    { map: MAP, names: NAMES, playerId }
  );

test("says where a player went", () => {
  expect(moveText(1)).toBe("Moved N1 → N2.");
  expect(moveText(1, { to: 1 })).toBe("Moved within N1.");
  expect(moveText(1, { to: 3 })).toBe("Moved.");
});

test("says whom a player shot", () => {
  expect(shotText(1, 1240)).toBe("Hit dudu for 1.24k.");
  expect(shotText(1, 250, true)).toBe("Hit dudu for 250 and knocked them out.");
  expect(shotText(1, null)).toBe("Shot at dudu, but missed.");
  expect(shotText(1, 0)).toBe("Hit dudu, but the target was already out.");
});

test("says who shot at a player", () => {
  expect(shotText(2, 80)).toBe("Ada hit you for 80.");
  expect(shotText(2, 250, true)).toBe(
    "Ada hit you for 250 and knocked you out."
  );
  expect(shotText(2, null)).toBe("Ada shoots at you, but misses.");
  expect(shotText(2, 0)).toBe("Ada hit you, but you were already out.");
});

test("says who did it in everyone's list, with names as they are written", () => {
  expect(shotText(null, 80)).toBe("Ada hit dudu for 80.");
  expect(moveText(null, { playerId: 2 })).toBe("dudu moved N1 → N2.");
  expect(moveText(null, { playerId: 3 })).toBe("someone moved N1 → N2.");
});

test("keeps the players apart from the words, to color them by side", () => {
  const shot = {
    damage: 80,
    isKnockout: false,
    shooterId: 1,
    targetId: 2,
    type: "shot",
  } as const;
  expect(actionParts(shot, { map: MAP, names: NAMES, playerId: null })).toEqual(
    [
      { name: "Ada", side: "attack" },
      " hit ",
      { name: "dudu", side: "defense" },
      " for 80.",
    ]
  );
});
