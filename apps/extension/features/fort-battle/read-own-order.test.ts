import { expect, test } from "bun:test";

import { readOwnOrder } from "./read-own-order.ts";
import { GAME_CHARACTER } from "./sample.ts";

const OTHER = { ...GAME_CHARACTER, destinycell: 40, playerid: 8 };
const SOURCE = {
  characters: [OTHER, { ...GAME_CHARACTER, destinycell: 20 }],
  fortId: 12,
  isLeader: true,
  ownPlayerId: GAME_CHARACTER.playerid,
};

test("reads the player's own order, by the id they have outside of the battle", () => {
  expect(readOwnOrder(SOURCE)).toEqual({
    fortId: 12,
    isLeader: true,
    playerId: GAME_CHARACTER.westPlayerId,
    target: 20,
  });
});

test("there is no target for someone who stays or passed out", () => {
  const down = { ...GAME_CHARACTER, destinycell: 20, health: -5 };
  for (const character of [GAME_CHARACTER, down]) {
    expect(
      readOwnOrder({ ...SOURCE, characters: [character] })?.target
    ).toBeNull();
  }
});

test("a spectator has no orders", () => {
  expect(readOwnOrder({ ...SOURCE, ownPlayerId: 4095 })).toBeNull();
  expect(readOwnOrder({ ...SOURCE, ownPlayerId: undefined })).toBeNull();
});
