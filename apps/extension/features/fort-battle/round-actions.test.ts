import { expect, test } from "bun:test";

import type { Move } from "./replay.ts";
import { actionsAbout, actionsOf, playerIdsOf } from "./round-actions.ts";
import type { RoundAction } from "./round-actions.ts";
import { LIVE_PLAYER } from "./sample.ts";
import type { Shot } from "./shot-stats.ts";

const player = (id: number, health = 900) => ({ ...LIVE_PLAYER, health, id });
const move = (playerId: number): Move => ({
  from: 0,
  playerId,
  side: "attack",
  to: 1,
});
const shot = (
  shooterId: number,
  targetId: number,
  damage: number | null = 80
): Shot => ({ damage, shooterId, targetId });

/** "1>2" for a shot, with "!" when it knocked someone out, and "1" for a move. */
const inShort = (actions: readonly RoundAction[]): string[] =>
  actions.map((action) =>
    action.type === "move"
      ? String(action.move.playerId)
      : `${action.shooterId}>${action.targetId}${action.isKnockout ? "!" : ""}`
  );

test("goes from player to player, who shoot before they move", () => {
  const actions = actionsOf(
    {
      players: [1, 2, 3, 4, 5].map((id) => player(id)),
      shots: [shot(2, 4), shot(4, 2)],
    },
    [1, 2, 3, 5].map(move)
  );
  expect(inShort(actions)).toEqual(["1", "2>4", "2", "3", "4>2", "5"]);
});

test("keeps the recorded order of the shots when the players are in another", () => {
  const actions = actionsOf(
    { players: [player(1), player(2)], shots: [shot(2, 1), shot(1, 2)] },
    [move(1)]
  );
  expect(inShort(actions)).toEqual(["2>1", "1>2", "1"]);
});

test("only the shot that took the last health is a knockout", () => {
  const actions = actionsOf(
    {
      players: [player(1), player(2), player(3), player(4, 0), player(5)],
      shots: [shot(1, 4), shot(2, 4), shot(3, 4, 0), shot(5, 4, null)],
    },
    []
  );
  expect(inShort(actions)).toEqual(["1>4", "2>4!", "3>4", "5>4"]);
});

test("leaves out shots of players nobody knows", () => {
  const actions = actionsOf(
    { players: [player(1)], shots: [shot(1, 9), shot(9, 1)] },
    []
  );
  expect(actions).toEqual([]);
});

test("a player's list also has the shots at them", () => {
  const actions = actionsOf(
    {
      players: [player(1), player(2), player(3)],
      shots: [shot(1, 2), shot(2, 1), shot(3, 1)],
    },
    [move(2), move(3)]
  );
  expect(inShort(actionsAbout(actions, 2))).toEqual(["1>2", "2>1", "2"]);
  expect(actions.map(playerIdsOf)).toEqual([[1, 2], [2, 1], [2], [3, 1], [3]]);
});
