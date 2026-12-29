import { describe, expect, test } from "bun:test";

import { WAITING_PLAYER, LIVE_PLAYER } from "../fort-battle/sample.ts";
import type { BattleWindow } from "../fort-battle/state.ts";
import { isSameState, ownStateOf, teamBattleOf } from "./own-state.ts";
import { MEMBER } from "./sample.ts";
import type { StoredPlans } from "./storage.ts";

const SERVER = "ro16.the-west.ro";
const CODE = "7Q2M-K0XD-94TB-HW1E";
const UID = "fortbattle-12";
const LEADER = { ...WAITING_PLAYER, rank: 4 };

const waitingWith = (player: typeof WAITING_PLAYER): BattleWindow => ({
  uid: UID,
  view: {
    fort: { x: 1, y: 2 },
    limits: { attack: 50, defense: 42 },
    ownSide: "defense",
    ownTarget: 20,
    players: [player],
    stage: "waiting",
    startsAt: 5,
  },
});
const liveOn = (ownSide: "attack" | null): BattleWindow => ({
  uid: UID,
  view: {
    battle: {
      countedFromRound: 1,
      flagRounds: 0,
      fortId: 12,
      maxFlagRounds: 5,
      nextRoundAt: 1000,
      ownSide,
      players: [LIVE_PLAYER],
      round: 1,
      shots: [],
    },
    stage: "live",
  },
});
const LIVE = liveOn("attack");
const ORDER = { fortId: 12, isLeader: true, playerId: 1, target: 20 };
const PLANS: StoredPlans = {
  hasStarted: true,
  plans: [{ at: 1, cell: 30, playerId: 2 }],
  uid: UID,
};

const SOURCE = { finished: [], now: 7, order: null, ownId: 1, stored: null };

describe("teamBattleOf", () => {
  test("is the battle in front, on the player's side", () => {
    const battle = { code: CODE, server: SERVER, uid: UID };
    expect(teamBattleOf(SERVER, CODE, waitingWith(LEADER))).toEqual({
      ...battle,
      side: "defense",
    });
    expect(teamBattleOf(SERVER, CODE, LIVE)).toEqual({
      ...battle,
      side: "attack",
    });
  });

  test("there is none without a code or a battle, or for a spectator", () => {
    expect(teamBattleOf(SERVER, null, LIVE)).toBeNull();
    expect(teamBattleOf(SERVER, CODE, null)).toBeNull();
    expect(teamBattleOf(SERVER, CODE, { uid: UID, view: null })).toBeNull();
    expect(teamBattleOf(SERVER, CODE, liveOn(null))).toBeNull();
  });
});

describe("ownStateOf", () => {
  test("before the battle, tells the start and the first target", () => {
    expect(
      ownStateOf({ ...SOURCE, open: waitingWith(WAITING_PLAYER) })
    ).toEqual({
      ...MEMBER,
      at: 7,
      hasStarted: false,
      start: WAITING_PLAYER.cell,
      target: 20,
    });
  });

  test("during it, tells the order in the game", () => {
    expect(
      ownStateOf({ ...SOURCE, open: LIVE, order: ORDER, stored: PLANS })
    ).toEqual({
      ...MEMBER,
      at: 7,
      isLeader: true,
      plans: [...PLANS.plans],
      target: 20,
    });
  });

  test("waits for the first order of this battle", () => {
    expect(ownStateOf({ ...SOURCE, open: LIVE })).toBeNull();
    const order = { ...ORDER, fortId: 13 };
    expect(ownStateOf({ ...SOURCE, open: LIVE, order })).toBeNull();
  });

  test.each([
    ["another battle", { stored: { ...PLANS, uid: "fortbattle-13" } }],
    ["before the start", { stored: { ...PLANS, hasStarted: false } }],
    ["a time as leader", { order: { ...ORDER, isLeader: false } }],
  ])("plans from %s aren't sent", (_name, change) => {
    const source = { ...SOURCE, open: LIVE, order: ORDER, stored: PLANS };
    expect(ownStateOf({ ...source, ...change })?.plans).toEqual([]);
  });
});

test("only the time isn't worth telling", () => {
  expect(isSameState(MEMBER, { ...MEMBER, at: 9 })).toBe(true);
  expect(isSameState(MEMBER, { ...MEMBER, target: 9 })).toBe(false);
  expect(isSameState(MEMBER, null)).toBe(false);
});
