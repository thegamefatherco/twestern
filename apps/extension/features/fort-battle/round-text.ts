import { capitalize, formatCompact } from "@western/ui/lib/text";

import type { BattleSide, FortMap } from "./battle.ts";
import { sectorNameAt } from "./map-layout.ts";
import type { Move } from "./replay.ts";
import type { RoundAction, ShotAction } from "./round-actions.ts";

/** For a player the list of names doesn't have. */
const UNKNOWN_NAME = "someone";

/** Who the words are about, to show in the color of their side. */
export interface NamedPlayer {
  name: string;
  side: BattleSide;
}

/** By the player's id. */
export type PlayerNames = ReadonlyMap<number, NamedPlayer>;

/** A piece of a sentence: words, or a player's name. */
export type ActionPart = NamedPlayer | string;

/** "N1 → N2", or "within N1"; `null` when the game has no name for a sector. */
export const placesText = (map: FortMap, { from, to }: Move): string | null => {
  const [start, end] = [sectorNameAt(map, from), sectorNameAt(map, to)];
  if (start === undefined || end === undefined) {
    return null;
  }
  return start === end ? `within ${start}` : `${start} → ${end}`;
};

/** What a player did, after their name. */
const shotParts = (
  { damage, isKnockout }: ShotAction,
  target: ActionPart
): [string, ...ActionPart[]] => {
  if (damage === null) {
    return ["shot at ", target, ", but missed."];
  }
  if (damage === 0) {
    return ["hit ", target, ", but the target was already out."];
  }
  const end = isKnockout ? " and knocked them out." : ".";
  return ["hit ", target, ` for ${formatCompact(damage)}${end}`];
};

/** The same shot, as the target sees it, after the shooter's name. */
const takenText = ({ damage, isKnockout }: ShotAction): string => {
  if (damage === null) {
    return " shoots at you, but misses.";
  }
  if (damage === 0) {
    return " hit you, but you were already out.";
  }
  return ` hit you for ${formatCompact(damage)}${isKnockout ? " and knocked you out." : "."}`;
};

/** An action in words, such as "Ada hit Bo for 80."; about one player, "Hit Bo for 80." */
export const actionParts = (
  action: RoundAction,
  {
    map,
    names,
    playerId,
  }: {
    map: FortMap;
    names: PlayerNames;
    /** Whose list it is for, which leaves out their name; `null` for everyone's. */
    playerId: number | null;
  }
): ActionPart[] => {
  const nameOf = (id: number): ActionPart => names.get(id) ?? UNKNOWN_NAME;
  const say = (
    actorId: number,
    [first, ...others]: [string, ...ActionPart[]]
  ): ActionPart[] =>
    actorId === playerId
      ? [capitalize(first), ...others]
      : [nameOf(actorId), ` ${first}`, ...others];
  switch (action.type) {
    case "move": {
      const places = placesText(map, action.move);
      return say(action.move.playerId, [
        places === null ? "moved." : `moved ${places}.`,
      ]);
    }
    case "shot": {
      return action.targetId === playerId
        ? [nameOf(action.shooterId), takenText(action)]
        : say(action.shooterId, shotParts(action, nameOf(action.targetId)));
    }
    default: {
      // A new kind of action fails type-checking here until it has a case.
      const unhandled: never = action;
      throw new Error(`Unhandled action: ${JSON.stringify(unhandled)}`);
    }
  }
};
