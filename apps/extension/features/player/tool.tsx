import { PlayerCard } from "@western/player/player-card";

import { useStorageItem } from "@/core/use-storage-item";
import { useGameServer } from "@/shell/game-server";

import { playersItem } from "./storage.ts";

export const PlayerTool = () => {
  const server = useGameServer();
  const players = useStorageItem(playersItem);
  // Nothing to show yet: an empty state here would flash before the player.
  if (players === undefined) {
    return null;
  }
  const player = server === null ? null : (players[server] ?? null);
  return (
    <div className="p-3">
      <PlayerCard player={player} />
    </div>
  );
};
