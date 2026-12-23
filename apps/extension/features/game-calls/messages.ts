import { gameCallSchema } from "@western/proxy/game-call-schema";
import { z } from "zod";

import { PAGE_SOURCE } from "../../core/page-source.ts";

/** One request the game made, captured in the page. */
export const gameCallMessageSchema = z.object({
  call: gameCallSchema,
  source: z.literal(PAGE_SOURCE),
  type: z.literal("game-call"),
});
