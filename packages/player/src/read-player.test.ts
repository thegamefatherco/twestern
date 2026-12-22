import { expect, test } from "bun:test";

import { readPlayer } from "./read-player.ts";
import type { ReadableCharacter } from "./read-player.ts";
import { SAMPLE_PLAYER } from "./sample.ts";
import { playerSnapshotSchema } from "./snapshot-schema.ts";

const character: ReadableCharacter = {
  charClass: "worker",
  deposit: 900,
  duelLevel: 12,
  energy: 40,
  experience: 1500,
  getMaxExperience: () => 2000,
  getMinExperience: () => 1000,
  health: 80,
  homeTown: { town_id: 7, x: 1, y: 2 },
  level: 20,
  maxEnergy: 100,
  maxHealth: 160,
  money: 55,
  name: "Test",
  nuggets: 3,
  playerId: 99,
  position: { x: 10, y: 20 },
  upb: 4,
  veteranPoints: 5,
};

test("reads the player, with experience counted within the level", () => {
  const player = readPlayer(character, "Hawaii");
  expect(player).toMatchObject({
    bonds: 4,
    cash: 55,
    experience: { current: 500, max: 1000 },
    health: { current: 80, max: 160 },
    id: 99,
    townId: 7,
    world: "Hawaii",
  });
  expect(playerSnapshotSchema.safeParse(player).success).toBe(true);
});

test("has no experience range at the level cap", () => {
  const capped = { ...character, getMaxExperience: () => 1000 };
  expect(readPlayer(capped, "")?.experience).toBeNull();
});

test("gives null before the game has set the player up", () => {
  expect(readPlayer({ ...character, playerId: 0 }, "")).toBeNull();
});

test("copes with numeric strings, unset values and no town", () => {
  const player = readPlayer(
    {
      ...character,
      homeTown: { town_id: 0, x: 0, y: 0 },
      money: "120" as unknown as number,
      nuggets: null as unknown as number,
    },
    ""
  );
  expect(player).toMatchObject({ cash: 120, nuggets: 0, townId: null });
});

test("the sample player is a valid snapshot", () => {
  expect(playerSnapshotSchema.safeParse(SAMPLE_PLAYER).success).toBe(true);
});
