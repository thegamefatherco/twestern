import type {
  FortBattleCharacter,
  FortBattleGameInfo,
} from "@western/types/parent/window.d";

import type { OwnOrder } from "./messages.ts";

/**
 * Where the player is on their way to, or null for a spectator. An order stays until the player
 * gets there, over several rounds if someone is in the way.
 */
export const readOwnOrder = ({
  characters,
  fortId,
  isLeader,
  ownPlayerId,
}: {
  characters: readonly FortBattleCharacter[];
  fortId: number;
  isLeader: boolean;
  /** `undefined` until the game knows it. */
  ownPlayerId: FortBattleGameInfo["playerid"] | undefined;
}): OwnOrder | null => {
  const own = characters.find(({ playerid }) => playerid === ownPlayerId);
  if (own === undefined) {
    return null;
  }
  const { destinycell, health, position, westPlayerId } = own;
  return {
    fortId,
    isLeader,
    playerId: westPlayerId,
    // The same condition as for the arrow in the game.
    target: health > 0 && destinycell !== position ? destinycell : null,
  };
};
