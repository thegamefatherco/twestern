import { playerSnapshotSchema } from "@western/player/snapshot-schema";
import { gameCallSchema } from "@western/proxy/game-call-schema";
import { z } from "zod";

import { PAGE_SOURCE } from "./page-source.ts";

/**
 * What entrypoints/page.content.ts posts. Any script on the page can post messages, so the
 * background validates them, and takes the server from the tab rather than from the message.
 */
export const pageMessageSchema = z.discriminatedUnion("type", [
  z.object({
    call: gameCallSchema,
    source: z.literal(PAGE_SOURCE),
    type: z.literal("game-call"),
  }),
  z.object({
    player: playerSnapshotSchema,
    source: z.literal(PAGE_SOURCE),
    type: z.literal("player"),
  }),
]);

export type PageMessage = z.infer<typeof pageMessageSchema>;
