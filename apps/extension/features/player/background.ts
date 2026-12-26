import type { PlayerSnapshot } from "@western/player/snapshot-schema";

import { createServerUpdater } from "../../core/queued-update.ts";
import { playersItem } from "./storage.ts";

const updatePlayer = createServerUpdater(playersItem, "the players");

/** Keeps the player of a game server. Runs in the background. */
export const savePlayer = async (
  server: string,
  player: PlayerSnapshot
): Promise<void> => {
  await updatePlayer(server, () => player);
};
