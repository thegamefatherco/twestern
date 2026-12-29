import { expect, test } from "bun:test";

import type { BattleReading } from "../fort-battle/read-calls.ts";
import { changeOf } from "./read-window.ts";

const LIMITS = { attack: 50, defense: 42 };
const WAITING: BattleReading = {
  fort: { x: 1, y: 2 },
  limits: LIMITS,
  ownSide: "defense",
  ownTarget: null,
  players: [],
  startsAt: 5,
  type: "waiting",
  uid: "fortbattle-12",
};

test("the window of a battle the player joined gives its start and side", () => {
  expect(changeOf(WAITING)).toEqual({
    battles: [{ fortId: 12, name: null, side: "defense", startsAt: 5 }],
    type: "seen",
  });
});

test("a battle the player didn't join is gone", () => {
  const gone = { fortId: 12, type: "gone" } as const;
  expect(changeOf({ type: "none", uid: "fortbattle-12" })).toEqual(gone);
  expect(
    changeOf({
      limits: LIMITS,
      startsAt: 5,
      towns: { attack: 1, defense: 1 },
      type: "open",
      uid: "fortbattle-12",
    })
  ).toEqual(gone);
});

test("maneuvers and other answers say nothing", () => {
  expect(changeOf({ ...WAITING, uid: "fortbattle-m12" })).toBeNull();
  expect(changeOf({ type: "none", uid: "fortbattle-m12" })).toBeNull();
  expect(changeOf({ type: "started", uid: "fortbattle-12" })).toBeNull();
  expect(changeOf({ type: "results-list" })).toBeNull();
});
