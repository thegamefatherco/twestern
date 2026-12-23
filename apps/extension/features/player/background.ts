import type { PlayerSnapshot } from "@western/player/snapshot-schema";

import { createQueuedUpdater } from "../../core/queued-update.ts";
import { playersItem } from "./storage.ts";

const updatePlayers = createQueuedUpdater(playersItem, "the players");

/** Keeps the player of a game server. Runs in the background. */
export const savePlayer = async (
  server: string,
  player: PlayerSnapshot
): Promise<void> => {
  await updatePlayers((players) => ({ ...players, [server]: player }));
};
