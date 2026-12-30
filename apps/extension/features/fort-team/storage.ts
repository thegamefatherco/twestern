import type { Plan } from "./member-state.ts";
import type { TeamState } from "./team-state.ts";

/** The code of the user's team on each world, by host; `null` after leaving. Only the panel writes it. */
export const teamCodesItem = storage.defineItem<Record<string, string | null>>(
  "local:fort-team-codes",
  { fallback: {} }
);

/**
 * The relay the user picked instead of the build's, for all worlds; `null` for the build's own.
 * Only the panel writes it, after `parseRelayUrl`.
 */
export const relayUrlItem = storage.defineItem<string | null>(
  "local:fort-relay-url",
  { fallback: null }
);

/** What the user, as a leader, wants others to do in one battle. */
export interface StoredPlans {
  /** Whether they were made during the battle. Those from before it are about the start. */
  hasStarted: boolean;
  plans: readonly Plan[];
  /** The battle's window. Plans for another one don't count. */
  uid: string;
}

/** By host. Only the panel writes it. */
export const teamPlansItem = storage.defineItem<Record<string, StoredPlans>>(
  "session:fort-plans",
  { fallback: {} }
);

/** The team's moves on each world, by host. Only the background writes it. */
export const teamsItem = storage.defineItem<Record<string, TeamState>>(
  "session:fort-team",
  { fallback: {} }
);
