import { expect, test } from "bun:test";

import { focusOf } from "./map-focus.ts";
import { occupiedCells } from "./map-layout.ts";
import type { OccupiedCell } from "./map-layout.ts";
import type { LivePlayer } from "./messages.ts";
import type { RoundAction } from "./round-actions.ts";
import { LIVE_PLAYER } from "./sample.ts";

const player = (id: number, health = 900): LivePlayer => ({
  ...LIVE_PLAYER,
  cell: id,
  health,
  id,
  side: id % 2 === 0 ? "defense" : "attack",
});
const shot = (shooterId: number, targetId: number): RoundAction => ({
  damage: 80,
  isKnockout: false,
  shooterId,
  targetId,
  type: "shot",
});
const move = (playerId: number) => ({
  from: 0,
  playerId,
  side: "attack" as const,
  to: playerId,
});

const MAP = { cells: [..."aaaaaaaa"] };
/** Player 4 passed out. */
const EVERYONE = [player(1), player(2), player(3), player(4, 0), player(5)];
const OCCUPIED = occupiedCells(
  MAP,
  EVERYONE.filter(({ health }) => health > 0),
  null
);
const NOTHING = {
  action: null,
  actions: [shot(1, 2), shot(3, 4), shot(4, 1), shot(5, 2)],
  everyone: EVERYONE,
  map: MAP,
  moves: [move(1), move(3)],
  occupied: OCCUPIED,
  ownId: null,
  shown: undefined,
  trackedId: null,
};

const idsOf = (entries: readonly OccupiedCell[]): number[] =>
  entries.map(({ players: [first] }) => first.id);
const inShort = (focus: ReturnType<typeof focusOf<LivePlayer>>) => ({
  involved: idsOf(focus.involved),
  large: idsOf(focus.large),
  moves: focus.moves.map(({ playerId }) => playerId),
  shots: focus.shots.map(({ shooter, target }) => [shooter.id, target.id]),
});

test("nothing stands out by itself", () => {
  expect(inShort(focusOf(NOTHING))).toEqual({
    involved: [],
    large: [],
    moves: [],
    shots: [],
  });
});

test("a player who is pointed at only brings their move", () => {
  const [shown] = OCCUPIED;
  expect(inShort(focusOf({ ...NOTHING, shown }))).toEqual({
    involved: [],
    large: [1],
    moves: [1],
    shots: [],
  });
});

test("a shot shows both players, also one who passed out from it", () => {
  const action = shot(3, 4);
  expect(inShort(focusOf({ ...NOTHING, action, trackedId: 1 }))).toEqual({
    involved: [],
    large: [4, 3],
    moves: [],
    shots: [[3, 4]],
  });
});

test("a tracked player brings all their shots and whoever is in them", () => {
  expect(inShort(focusOf({ ...NOTHING, trackedId: 1 }))).toEqual({
    involved: [4, 2],
    large: [1],
    moves: [1],
    shots: [
      [1, 2],
      [4, 1],
    ],
  });
});

test("another player who is pointed at joins the tracked one", () => {
  const [, shown] = OCCUPIED;
  expect(inShort(focusOf({ ...NOTHING, shown, trackedId: 1 }))).toMatchObject({
    involved: [4],
    large: [1, 2],
  });
  expect(
    inShort(focusOf({ ...NOTHING, shown: OCCUPIED[0], trackedId: 1 })).large
  ).toEqual([1]);
});
