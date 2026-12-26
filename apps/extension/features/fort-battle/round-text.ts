import { formatCompact } from "@western/ui/lib/text";

import type { FortMap } from "./battle.ts";
import { sectorNameAt } from "./map-layout.ts";
import type { BattleRound, Move } from "./replay.ts";

const moveText = (map: FortMap, { from, to }: Move): string => {
  const [start, end] = [sectorNameAt(map, from), sectorNameAt(map, to)];
  if (start === undefined || end === undefined) {
    return "Moved.";
  }
  return start === end
    ? `Moved within ${start}.`
    : `Moved from ${start} to ${end}.`;
};

const shotText = (damage: number | null, target: string): string => {
  if (damage === null) {
    return `Missed ${target}.`;
  }
  return damage === 0
    ? `Hit ${target}, who was already out.`
    : `Hit ${target} for ${formatCompact(damage)}.`;
};

/** What a player did in a round, such as "Moved from N1 to N2. Hit Bo for 80."; empty for nothing. */
export const roundText = (
  map: FortMap,
  { players, shots }: Pick<BattleRound, "players" | "shots">,
  moves: readonly Move[],
  playerId: number
): string => {
  const move = moves.find((entry) => entry.playerId === playerId);
  const shot = shots.find(({ shooterId }) => shooterId === playerId);
  const target = players.find(({ id }) => id === shot?.targetId);
  return [
    ...(move === undefined ? [] : [moveText(map, move)]),
    ...(shot === undefined || target === undefined
      ? []
      : [shotText(shot.damage, target.name)]),
  ].join(" ");
};
