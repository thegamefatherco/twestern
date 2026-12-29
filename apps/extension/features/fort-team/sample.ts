import type { MemberState } from "./member-state.ts";

/** A made-up teammate for the tests, in a battle that runs. */
export const MEMBER: MemberState = {
  at: 1000,
  hasStarted: true,
  isLeader: false,
  plans: [],
  playerId: 1,
  start: null,
  target: null,
  version: 1,
};
