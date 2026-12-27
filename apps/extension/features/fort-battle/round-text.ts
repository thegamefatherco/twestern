import { capitalize, formatCompact } from "@western/ui/lib/text";

import type { FortMap } from "./battle.ts";
import { sectorNameAt } from "./map-layout.ts";
import type { Move } from "./replay.ts";
import type { RoundAction } from "./round-actions.ts";

type ShotAction = Extract<RoundAction, { type: "shot" }>;

/** For a player the list of names doesn't have. */
const UNKNOWN_NAME = "someone";

const moveText = (map: FortMap, { from, to }: Move): string => {
  const [start, end] = [sectorNameAt(map, from), sectorNameAt(map, to)];
  if (start === undefined || end === undefined) {
    return "moved.";
  }
  return start === end ? `moved within ${start}.` : `moved ${start} → ${end}.`;
};

const shotText = (
  { damage, isKnockout }: ShotAction,
  target: string
): string => {
  if (damage === null) {
    return `shot at ${target}, but missed.`;
  }
  if (damage === 0) {
    return `hit ${target}, but the target was already out.`;
  }
  const hit = `hit ${target} for ${formatCompact(damage)}`;
  return isKnockout ? `${hit} and knocked them out.` : `${hit}.`;
};

/** The same shot, as the target sees it. */
const takenText = (
  { damage, isKnockout }: ShotAction,
  shooter: string
): string => {
  if (damage === null) {
    return `${shooter} shoots at you, but misses.`;
  }
  if (damage === 0) {
    return `${shooter} hit you, but you were already out.`;
  }
  return `${shooter} hit you for ${formatCompact(damage)}${isKnockout ? " and knocked you out." : "."}`;
};

/** An action in words, such as "Ada hit Bo for 80."; about one player, "Hit Bo for 80." */
export const actionText = (
  action: RoundAction,
  {
    map,
    names,
    playerId,
  }: {
    map: FortMap;
    /** By the player's id. */
    names: ReadonlyMap<number, string>;
    /** Whose list it is for, which leaves out their name; `null` for everyone's. */
    playerId: number | null;
  }
): string => {
  const nameOf = (id: number): string => names.get(id) ?? UNKNOWN_NAME;
  const say = (actorId: number, text: string): string =>
    actorId === playerId ? capitalize(text) : `${nameOf(actorId)} ${text}`;
  switch (action.type) {
    case "move": {
      return say(action.move.playerId, moveText(map, action.move));
    }
    case "shot": {
      return action.targetId === playerId
        ? takenText(action, nameOf(action.shooterId))
        : say(action.shooterId, shotText(action, nameOf(action.targetId)));
    }
    default: {
      // A new kind of action fails type-checking here until it has a case.
      const unhandled: never = action;
      throw new Error(`Unhandled action: ${JSON.stringify(unhandled)}`);
    }
  }
};
