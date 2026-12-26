import { playerSnapshotSchema } from "@western/player/snapshot-schema";

import { pageMessageOf } from "../../core/page-message.ts";

/** The player card, read from the game's own objects. */
export const playerMessageSchema = pageMessageOf("player", {
  player: playerSnapshotSchema,
});
