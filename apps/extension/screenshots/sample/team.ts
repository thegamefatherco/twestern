import { battleWindowUid } from "../../features/fort-battle/window-uid.ts";
import type { MemberState } from "../../features/fort-team/member-state.ts";
import type { TeamState } from "../../features/fort-team/team-state.ts";
import { NEXT_MOVES } from "./battle.ts";
import { FORT_ID, NOW, PLAYER_ID } from "./world.ts";

/** A made-up team. Nobody can meet with this code: it isn't one that Western makes. */
export const TEAM_CODE = "DEMO-DEMO-DEMO-DEMO";

const MOVING = 9;
const PLANNED = 3;

const memberOf = (playerId: number, target: number | null): MemberState => ({
  at: NOW,
  hasStarted: true,
  isLeader: false,
  plans: [],
  playerId,
  start: null,
  target,
  version: 1,
});

const others = NEXT_MOVES.filter(({ playerId }) => playerId !== PLAYER_ID);

export const TEAM: TeamState = {
  finished: [],
  order: null,
  own: {
    ...memberOf(PLAYER_ID, null),
    isLeader: true,
    plans: others
      .slice(MOVING, MOVING + PLANNED)
      .map(({ cell, playerId }) => ({ at: NOW, cell, playerId })),
  },
  problem: null,
  status: "connected",
  teammates: Object.fromEntries(
    others
      .slice(0, MOVING)
      .map(({ cell, playerId }) => [
        `member-${playerId}`,
        memberOf(playerId, cell),
      ])
  ),
  uid: battleWindowUid(FORT_ID, false),
};
