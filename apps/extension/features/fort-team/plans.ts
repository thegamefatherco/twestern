import { MAX_PLANS } from "./member-state.ts";
import type { Plan } from "./member-state.ts";
import type { StoredPlans } from "./storage.ts";

/** Which stage of which battle plans are about. */
export type PlansOf = Pick<StoredPlans, "hasStarted" | "uid">;

const isAbout = (
  stored: StoredPlans | null | undefined,
  { hasStarted, uid }: PlansOf
): stored is StoredPlans =>
  stored?.uid === uid && stored.hasStarted === hasStarted;

/** The plans for one stage of a battle; those for another don't count. */
export const plansFor = (
  stored: StoredPlans | null | undefined,
  about: PlansOf
): readonly Plan[] => (isAbout(stored, about) ? stored.plans : []);

/** The leader's plans after one for a player was made, or taken back with `null`. */
export const withPlan = (
  stored: StoredPlans | undefined,
  about: PlansOf,
  { at, cell, playerId }: Omit<Plan, "cell"> & { cell: number | null }
): StoredPlans => {
  const others = plansFor(stored, about).filter(
    (plan) => plan.playerId !== playerId
  );
  return {
    hasStarted: about.hasStarted,
    plans:
      cell === null
        ? others
        : [...others, { at, cell, playerId }].slice(-MAX_PLANS),
    uid: about.uid,
  };
};

const keyOf = ({ at, playerId }: Plan): string => `${playerId}@${at}`;

/**
 * The keys of the plans that are done, because the player got there or passed out. They have to be
 * remembered: a plan would come back once the player goes on.
 */
export const finishedPlans = (
  plans: readonly Plan[],
  /** As of the latest round. */
  players: readonly { cell: number; health: number; id: number }[],
  /** From the rounds before. */
  finished: readonly string[]
): string[] => {
  const byId = new Map(players.map((player) => [player.id, player]));
  return plans
    .filter((plan) => {
      const player = byId.get(plan.playerId);
      return (
        finished.includes(keyOf(plan)) ||
        player?.cell === plan.cell ||
        (player !== undefined && player.health <= 0)
      );
    })
    .map(keyOf);
};

/** Those that are still to be done. */
export const openPlans = (
  plans: readonly Plan[],
  finished: readonly string[]
): Plan[] => plans.filter((plan) => !finished.includes(keyOf(plan)));
