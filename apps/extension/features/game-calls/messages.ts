import { gameCallSchema } from "@western/proxy/game-call-schema";

import { pageMessageOf } from "../../core/page-message.ts";

/** One request the game made, captured in the page. */
export const gameCallMessageSchema = pageMessageOf("game-call", {
  call: gameCallSchema,
});
