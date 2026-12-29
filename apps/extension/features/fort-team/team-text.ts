import type { FortMap } from "../fort-battle/battle.ts";
import { sectorNameAt } from "../fort-battle/map-layout.ts";
import { placesText } from "../fort-battle/round-text.ts";
import { crowdedCells } from "./team-moves.ts";
import type { TeamMoves } from "./team-moves.ts";
import type { TeamState } from "./team-state.ts";

/** "1 teammate", "4 teammates" */
const teammatesText = (count: number): string =>
  `${count} ${count === 1 ? "teammate" : "teammates"}`;

/** How the team stands, in a few words. */
export const statusText = ({
  problem,
  status,
  teammates,
}: Pick<TeamState, "problem" | "status" | "teammates">): string => {
  switch (status) {
    case "connected": {
      const count = Object.keys(teammates).length;
      return count === 0
        ? "Connected. Nobody else is here yet."
        : `Connected with ${teammatesText(count)}.`;
    }
    case "lost": {
      return problem === "full"
        ? "The team is full. Trying again soon."
        : "Could not reach the team. Trying again.";
    }
    case "connecting":
    case "off": {
      return "Connecting…";
    }
    default: {
      const unhandled: never = status;
      throw new Error(`Unhandled status: ${String(unhandled)}`);
    }
  }
};

const othersText = (count: number): string =>
  count === 1 ? "1 other goes" : `${count} others go`;

/** What the team knows about a player's next move, one line each. */
export const nextMoveTexts = (
  map: FortMap,
  { moves, plans }: TeamMoves,
  playerId: number
): string[] => {
  const move = moves.find((entry) => entry.playerId === playerId);
  const plan = plans.find((entry) => entry.playerId === playerId);
  const others =
    move === undefined ? 0 : (crowdedCells(moves).get(move.to) ?? 1) - 1;
  const placesOf = (from: number | null, to: number): string => {
    const places =
      from === null
        ? null
        : placesText(map, { from, playerId, side: "attack", to });
    // Many small sectors have no name in the game either.
    return places ?? `to ${sectorNameAt(map, to) ?? "a sector without a name"}`;
  };
  return [
    ...(move === undefined
      ? []
      : [
          `Next move: ${placesOf(move.from, move.to)}${
            others === 0 ? "" : `. ${othersText(others)} to the same cell`
          }`,
        ]),
    ...(plan === undefined
      ? []
      : [`Leader's plan: ${placesOf(plan.from, plan.to)}`]),
  ];
};
