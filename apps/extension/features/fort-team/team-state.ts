import type { RelayProblem } from "@western/relay/protocol";

import type { OwnOrder } from "../fort-battle/messages.ts";
import type { MemberState } from "./member-state.ts";

/** How a team stands on one world, as the panel shows it. */
export interface TeamState {
  /** Which of the user's plans were already followed: see `plans.ts`. */
  finished: readonly string[];
  /** The player's latest order in a battle that runs, also without a team. */
  order: OwnOrder | null;
  /** What the user sends to the others. */
  own: MemberState | null;
  /** Why the relay ended the connection; `null` when it didn't. */
  problem: RelayProblem | null;
  /** "off" without a team, or without a battle for it. "lost" until the next try. */
  status: "connected" | "connecting" | "lost" | "off";
  /** By the relay's id for their connection; `null` for those who haven't sent anything. */
  teammates: Record<string, MemberState | null>;
  /** The battle's window. */
  uid: string | null;
}

export type TeamChange =
  | { order: OwnOrder; type: "order" }
  | { type: "connecting"; uid: string }
  | { type: "connected" }
  | { problem: RelayProblem | null; type: "lost" }
  | { type: "off" }
  | { finished: readonly string[]; type: "finished" }
  | { own: MemberState; type: "own" }
  | { member: string; state: MemberState | null; type: "teammate" }
  | { member: string; type: "left" };

export const NO_TEAM: TeamState = {
  finished: [],
  order: null,
  own: null,
  problem: null,
  status: "off",
  teammates: {},
  uid: null,
};

/** Works out the next state of a team. */
export const updateTeam = (state: TeamState, change: TeamChange): TeamState => {
  switch (change.type) {
    case "order": {
      return { ...state, order: change.order };
    }
    case "connecting": {
      return {
        ...state,
        own: null,
        status: "connecting",
        teammates: {},
        uid: change.uid,
      };
    }
    case "connected": {
      return { ...state, problem: null, status: "connected" };
    }
    case "lost": {
      // Nobody knows any more whether their moves are still the same.
      return {
        ...state,
        problem: change.problem,
        status: "lost",
        teammates: {},
      };
    }
    case "off": {
      // The battle's window can be open again in a moment.
      return { ...NO_TEAM, finished: state.finished, order: state.order };
    }
    case "finished": {
      return { ...state, finished: change.finished };
    }
    case "own": {
      return { ...state, own: change.own };
    }
    case "teammate": {
      return {
        ...state,
        teammates: { ...state.teammates, [change.member]: change.state },
      };
    }
    case "left": {
      const { [change.member]: _, ...teammates } = state.teammates;
      return { ...state, teammates };
    }
    default: {
      // A new change fails type-checking here until it has a case.
      const unhandled: never = change;
      throw new Error(`Unhandled change: ${JSON.stringify(unhandled)}`);
    }
  }
};
