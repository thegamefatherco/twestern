import { expect, test } from "bun:test";

import { MEMBER } from "./sample.ts";
import { NO_TEAM, updateTeam } from "./team-state.ts";
import type { TeamChange, TeamState } from "./team-state.ts";

const ORDER = { fortId: 12, isLeader: false, playerId: 1, target: 20 };

const run = (...changes: TeamChange[]): TeamState => {
  let state = NO_TEAM;
  for (const change of changes) {
    state = updateTeam(state, change);
  }
  return state;
};
const CONNECTED: TeamChange[] = [
  { type: "connecting", uid: "fortbattle-12" },
  { type: "connected" },
  { own: MEMBER, type: "own" },
  { member: "a", state: null, type: "teammate" },
  { member: "a", state: MEMBER, type: "teammate" },
  { member: "b", state: null, type: "teammate" },
];

test("follows who is there and what they said last", () => {
  expect(run(...CONNECTED)).toMatchObject({
    status: "connected",
    teammates: { a: MEMBER, b: null },
  });
  expect(run(...CONNECTED, { member: "a", type: "left" }).teammates).toEqual({
    b: null,
  });
});

test("nobody's moves are left once the connection is lost", () => {
  expect(run(...CONNECTED, { problem: "full", type: "lost" })).toMatchObject({
    problem: "full",
    status: "lost",
    teammates: {},
  });
});

test("connecting again forgets what was sent, so that it is sent again", () => {
  const state = run(...CONNECTED, {
    type: "connecting",
    uid: "fortbattle-12",
  });
  expect(state.own).toBeNull();
});

test("leaving keeps the player's own order for the next team", () => {
  expect(
    run({ order: ORDER, type: "order" }, ...CONNECTED, { type: "off" })
  ).toEqual({ ...NO_TEAM, order: ORDER });
});
