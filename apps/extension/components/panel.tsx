import { PlayerCard } from "@western/player/player-card";

import { useActiveServer } from "@/hooks/use-active-server";
import { useStorageItem } from "@/hooks/use-storage-item";
import { playersItem } from "@/lib/storage-items";

import { FaroSwitch } from "./faro-switch";

export const Panel = () => {
  const server = useActiveServer();
  const players = useStorageItem(playersItem);
  // Nothing to show yet: an empty state here would flash before the player.
  if (players === undefined) {
    return null;
  }
  const player = server === null ? null : (players[server] ?? null);
  return (
    <main className="flex flex-col gap-4 p-3">
      <h1 className="sr-only">Western</h1>
      <PlayerCard player={player} />
      <FaroSwitch />
    </main>
  );
};
