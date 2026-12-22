import { z } from "zod";

/** One request the game made to `/game.php`, with the session token removed. */
export const gameCallSchema = z.object({
  action: z.string().optional(),
  ajax: z.string().optional(),
  method: z.string(),
  mode: z.string().optional(),
  /** The form-encoded request body, when there was one that could be read. */
  request: z.string().optional(),
  /** The response body: JSON text. */
  response: z.string(),
  status: z.number(),
  window: z.string(),
});

export type GameCall = z.infer<typeof gameCallSchema>;
