import type { BattleWindow } from "../fort-battle/state.ts";
import { fortIdOf } from "../fort-battle/window-uid.ts";
import type { TeamBattle } from "./crypto.ts";
import type { MemberState } from "./member-state.ts";
import { finishedPlans, openPlans, plansFor } from "./plans.ts";
import type { StoredPlans } from "./storage.ts";
import { canLead } from "./team-moves.ts";
import type { TeamState } from "./team-state.ts";

/** The battle to share moves in, or null without a team or a battle the player is in. */
export const teamBattleOf = (
  server: string,
  code: string | null,
  open: BattleWindow | null
): TeamBattle | null => {
  if (code === null || open === null) {
    return null;
  }
  const { uid, view } = open;
  const side =
    view?.stage === "waiting"
      ? view.ownSide
      : view?.stage === "live"
        ? view.battle.ownSide
        : null;
  // Spectators have no side: they would only listen in.
  return side === null ? null : { code, server, side, uid };
};

type Known = Omit<MemberState, "at" | "plans" | "version">;

const knownOf = (
  { uid, view }: BattleWindow,
  order: TeamState["order"],
  ownId: number | null
): Known | null => {
  if (view?.stage === "waiting") {
    const own = view.players.find(({ id }) => id === ownId);
    return own === undefined
      ? null
      : {
          hasStarted: false,
          isLeader: canLead(own.rank),
          playerId: own.id,
          start: own.cell,
          target: view.ownTarget,
        };
  }
  // The order can be of an earlier battle until the game sends the first one of this.
  return view?.stage === "live" && order?.fortId === fortIdOf(uid)
    ? {
        hasStarted: true,
        isLeader: order.isLeader,
        playerId: order.playerId,
        start: null,
        target: order.target,
      }
    : null;
};

/** What to tell the team; null until the game has said enough. */
export const ownStateOf = ({
  finished,
  now,
  open,
  order,
  ownId,
  stored,
}: {
  /** The plans that are done. */
  finished: readonly string[];
  now: number;
  open: BattleWindow;
  order: TeamState["order"];
  /** The user's own player; `null` when unknown. */
  ownId: number | null;
  stored: StoredPlans | null;
}): MemberState | null => {
  const known = knownOf(open, order, ownId);
  if (known === null) {
    return null;
  }
  const about = { hasStarted: known.hasStarted, uid: open.uid };
  return {
    ...known,
    at: now,
    plans: known.isLeader ? openPlans(plansFor(stored, about), finished) : [],
    version: 1,
  };
};

/** Which plans are done after the latest round. Before the battle, players can still change. */
export const finishedIn = (
  { uid, view }: BattleWindow,
  stored: StoredPlans | null,
  finished: readonly string[]
): readonly string[] =>
  view?.stage === "live"
    ? finishedPlans(
        plansFor(stored, { hasStarted: true, uid }),
        view.battle.players,
        finished
      )
    : finished;

/** Whether there is nothing new to tell, apart from the time. */
export const isSameState = (
  a: MemberState | null,
  b: MemberState | null
): boolean =>
  JSON.stringify({ ...a, at: 0 }) === JSON.stringify({ ...b, at: 0 });
