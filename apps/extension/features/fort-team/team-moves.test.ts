import { describe, expect, test } from "bun:test";

import type { MemberState } from "./member-state.ts";
import { MEMBER } from "./sample.ts";
import {
  NO_TEAM_MOVES,
  crowdedCells,
  teamMovesOf,
  withSharedStarts,
} from "./team-moves.ts";

const MAP = { cells: Array.from({ length: 100 }, () => "a") };
const ADA = { cell: 10, health: 900, id: 1 };
const BEN = { cell: 11, health: 900, id: 2 };
const PLAYERS = [ADA, BEN];
const LEADER: MemberState = {
  ...MEMBER,
  isLeader: true,
  plans: [{ at: 1, cell: 30, playerId: 2 }],
};

const movesOf = (...members: MemberState[]) =>
  teamMovesOf(MAP, PLAYERS, members, true);

describe("moves", () => {
  test("go from where the game has the player to where they said", () => {
    expect(movesOf({ ...MEMBER, target: 20 }).moves).toEqual([
      { from: 10, playerId: 1, to: 20 },
    ]);
  });

  test.each([
    ["someone who stays", { target: null }],
    ["someone who got there", { target: 10 }],
    ["a cell that isn't on the grid", { target: 5000 }],
    ["someone who isn't on the user's side", { playerId: 3, target: 20 }],
    [
      "someone who hasn't seen the start yet",
      { hasStarted: false, target: 20 },
    ],
  ])("leave out %s", (_name, change) => {
    expect(movesOf({ ...MEMBER, ...change })).toEqual(NO_TEAM_MOVES);
  });

  test("leave out whoever passed out or has no place", () => {
    const member = { ...MEMBER, target: 20 };
    for (const change of [{ health: 0 }, { cell: null }]) {
      const players = [{ ...ADA, ...change }];
      expect(teamMovesOf(MAP, players, [member], true).moves).toEqual([]);
    }
  });

  test("the last one counts when somebody plays in two browsers", () => {
    const old = { ...MEMBER, at: 1, target: 20 };
    const recent = { ...MEMBER, at: 2, target: 21 };
    for (const members of [
      [old, recent],
      [recent, old],
    ]) {
      expect(movesOf(...members).moves).toMatchObject([{ to: 21 }]);
    }
  });
});

describe("plans", () => {
  test("are for others, and say whose they are", () => {
    expect(movesOf(LEADER).plans).toEqual([
      { from: 11, leaderId: 1, playerId: 2, to: 30 },
    ]);
  });

  test("don't count from someone who doesn't lead", () => {
    expect(movesOf({ ...LEADER, isLeader: false }).plans).toEqual([]);
  });

  test("before the battle, the game's own ranks decide who leads", () => {
    const waiting = { ...LEADER, hasStarted: false };
    const plansWith = (rank: number) =>
      teamMovesOf(MAP, [{ ...ADA, rank }, BEN], [waiting], false).plans;
    expect(plansWith(2)).toEqual([]);
    expect(plansWith(3)).toHaveLength(1);
  });

  test("still count from a leader who passed out", () => {
    const players = [{ ...ADA, health: 0 }, BEN];
    expect(teamMovesOf(MAP, players, [LEADER], true).plans).toHaveLength(1);
  });

  test("the newest one counts when leaders disagree", () => {
    const other = {
      ...LEADER,
      plans: [{ at: 2, cell: 31, playerId: 2 }],
      playerId: 2,
    };
    expect(movesOf(other, LEADER).plans).toMatchObject([
      { leaderId: 2, to: 31 },
    ]);
  });

  test("go away once the player is there", () => {
    const plans = [{ at: 1, cell: BEN.cell, playerId: 2 }];
    expect(movesOf({ ...LEADER, plans }).plans).toEqual([]);
  });

  test("can be for someone without a start", () => {
    const players = [ADA, { ...BEN, cell: null }];
    expect(teamMovesOf(MAP, players, [LEADER], true).plans).toMatchObject([
      { from: null, to: 30 },
    ]);
  });
});

const to = (cell: number) => ({ from: 1, playerId: 1, to: cell });

test("counts who goes to the same cell", () => {
  expect([...crowdedCells([to(5), to(6), to(5)])]).toEqual([[5, 2]]);
});

test("a start the team knows of replaces the game's older one", () => {
  const start = { ...MEMBER, start: 40 };
  expect(withSharedStarts(PLAYERS, [start])).toEqual([
    { ...ADA, cell: 40 },
    BEN,
  ]);
  expect(withSharedStarts(PLAYERS, [MEMBER])).toEqual(PLAYERS);
});
