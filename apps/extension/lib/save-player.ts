import type { PlayerSnapshot } from "@western/player/snapshot-schema";

import { playersItem } from "./storage-items.ts";

// Writes are chained, so two servers saving at once don't overwrite each other.
let pending: Promise<void> = Promise.resolve();

const write = async (
  previous: Promise<void>,
  server: string,
  player: PlayerSnapshot
): Promise<void> => {
  await previous;
  try {
    const players = await playersItem.getValue();
    await playersItem.setValue({ ...players, [server]: player });
  } catch (error) {
    console.error("[western] Could not save the player", error);
  }
};

/** Keeps the player of a game server. Runs in the background. */
export const savePlayer = async (
  server: string,
  player: PlayerSnapshot
): Promise<void> => {
  pending = write(pending, server, player);
  await pending;
};
