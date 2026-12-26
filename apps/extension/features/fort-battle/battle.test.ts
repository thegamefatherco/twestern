import { expect, test } from "bun:test";

import { distanceTo, playersBySide } from "./battle.ts";
import { LIVE_PLAYER } from "./sample.ts";

const at = (x: number, y: number) => ({ coords: { x, y } });

test("measures the distance to the fort like the game does", () => {
  const fort = { x: 100, y: 200 };
  expect(distanceTo(fort, at(100, 200))).toBe("at");
  expect(distanceTo(fort, at(600, 200))).toBe("near");
  expect(distanceTo(fort, at(100, 701))).toBe("away");
});

test("splits the players by side, attackers first, and keeps an empty side", () => {
  const attacker = { ...LIVE_PLAYER, side: "attack" as const };
  expect(playersBySide([attacker])).toEqual([
    { players: [attacker], side: "attack" },
    { players: [], side: "defense" },
  ]);
});
