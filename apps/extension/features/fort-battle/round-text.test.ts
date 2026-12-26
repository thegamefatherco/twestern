import { expect, test } from "bun:test";

import type { Move } from "./replay.ts";
import { actionText } from "./round-text.ts";

const MAP = {
  cells: [..."aabc"],
  height: 1,
  labels: { a: "N1", b: "N2" },
  width: 4,
};
const NAMES = new Map([
  [1, "Ada"],
  [2, "dudu"],
]);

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
  expect(moveText(1)).toBe("Moved from N1 to N2.");
  expect(moveText(1, { to: 1 })).toBe("Moved within N1.");
  expect(moveText(1, { to: 3 })).toBe("Moved.");
});

test("says whom a player shot", () => {
  expect(shotText(1, 1240)).toBe("Hit dudu for 1.24k.");
  expect(shotText(1, 250, true)).toBe("Hit dudu for 250 and knocked them out.");
  expect(shotText(1, null)).toBe("Missed dudu.");
  expect(shotText(1, 0)).toBe("Hit dudu, who was already out.");
});

test("says who shot at a player", () => {
  expect(shotText(2, 80)).toBe("Hit by Ada for 80.");
  expect(shotText(2, 250, true)).toBe("Knocked out by Ada for 250.");
  expect(shotText(2, null)).toBe("Missed by Ada.");
  expect(shotText(2, 0)).toBe("Hit by Ada, but already out.");
});

test("says who did it in everyone's list, with names as they are written", () => {
  expect(shotText(null, 80)).toBe("Ada hit dudu for 80.");
  expect(moveText(null, { playerId: 2 })).toBe("dudu moved from N1 to N2.");
  expect(moveText(null, { playerId: 3 })).toBe("someone moved from N1 to N2.");
});
