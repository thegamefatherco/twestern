import { useCallback, useMemo } from "react";

import { createServerUpdater } from "@/core/queued-update";
import { useGameServer } from "@/shell/game-server";
import { useServerItem } from "@/shell/use-server-item";

import type { BattleSide, FortMap } from "../fort-battle/battle.ts";
import type { MapPlayer } from "../fort-battle/map-layout.ts";
import type { MemberState } from "./member-state.ts";
import { withPlan } from "./plans.ts";
import { RELAY_URL } from "./relay-url.ts";
import { teamPlansItem, teamsItem } from "./storage.ts";
import { teamMovesOf } from "./team-moves.ts";
import type { TeamMoves } from "./team-moves.ts";
import type { TeamState } from "./team-state.ts";

const updatePlans = createServerUpdater(teamPlansItem, "the leader's plans");

/** What the map and the details show of the user's team. */
export interface TeamOnMap extends TeamMoves {
  /** Plans a player's move, or takes it back with `null`; `null` for those who don't lead. */
  plan: ((playerId: number, cell: number | null) => void) | null;
  /** The players on the user's side: moves can only be planned for them. */
  plannable: ReadonlySet<number>;
  side: BattleSide;
}

const NO_MEMBERS: readonly MemberState[] = [];

const membersOf = (team: TeamState | null | undefined) =>
  team?.status === "connected"
    ? [team.own, ...Object.values(team.teammates)].filter(
        (member) => member !== null
      )
    : NO_MEMBERS;

/** What everyone in the team said, the user too. Empty while there is no connection. */
export const useTeamMembers = (): readonly MemberState[] => {
  const team = useServerItem(teamsItem);
  return useMemo(() => membersOf(team), [team]);
};

/** The team's next moves; `undefined` without a team or a map, or while they don't fit it. */
export const useTeamOnMap = ({
  hasStarted,
  isShown,
  map,
  players,
  side,
}: {
  hasStarted: boolean;
  /** Not for a round of the past: the moves are about the next one. */
  isShown: boolean;
  map: FortMap | null;
  /** Keep the same array between renders. */
  players: readonly (MapPlayer & { rank?: number })[];
  side: BattleSide | null;
}): TeamOnMap | undefined => {
  const server = useGameServer();
  const team = useServerItem(teamsItem);
  const members = useTeamMembers();
  const uid = team?.uid ?? null;
  const canPlan =
    team?.status === "connected" &&
    team.own?.isLeader === true &&
    team.own.hasStarted === hasStarted;

  const plan = useCallback(
    (playerId: number, cell: number | null): void => {
      if (server !== null && uid !== null) {
        const at = Date.now();
        void updatePlans(server, (stored) =>
          withPlan(stored, { hasStarted, uid }, { at, cell, playerId })
        );
      }
    },
    [hasStarted, server, uid]
  );
  const shown = useMemo(() => {
    if (map === null || side === null) {
      return null;
    }
    const ofSide = players.filter((player) => player.side === side);
    return {
      ...teamMovesOf(map, ofSide, members, hasStarted),
      plannable: new Set(ofSide.map(({ id }) => id)),
      side,
    };
  }, [hasStarted, map, members, players, side]);
  return useMemo(
    () =>
      RELAY_URL === null ||
      !isShown ||
      shown === null ||
      team?.status !== "connected"
        ? undefined
        : { ...shown, plan: canPlan ? plan : null },
    [canPlan, isShown, plan, shown, team?.status]
  );
};
