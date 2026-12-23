import { playerSnapshotSchema } from "@western/player/snapshot-schema";
import { z } from "zod";

import { PAGE_SOURCE } from "../../core/page-source.ts";

/** The player card, read from the game's own objects. */
export const playerMessageSchema = z.object({
  player: playerSnapshotSchema,
  source: z.literal(PAGE_SOURCE),
  type: z.literal("player"),
});
