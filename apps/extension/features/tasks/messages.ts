import { z } from "zod";

import { pageMessageOf } from "../../core/page-message.ts";

/** One task in the character's queue. */
export const gameTaskSchema = z.object({
  /** Real time, in milliseconds. */
  endsAt: z.number(),
  iconUrl: z.url({ protocol: /^https$/u }),
  /** Only on jobs: the tasks that use up motivation. */
  job: z
    .object({
      /** Seconds. */
      duration: z.number(),
      id: z.number(),
      name: z.string(),
      /** The character's skill points for the job. */
      skillPoints: z.number(),
    })
    .optional(),
  queueId: z.number(),
  /** Real time, in milliseconds: when the work itself starts, after any travel. */
  startsAt: z.number(),
  /** Plain text, in the game's language. */
  title: z.string(),
  /** Seconds; 0 when the character is already there. */
  travelTime: z.number(),
  type: z.string(),
});

export type GameTask = z.infer<typeof gameTaskSchema>;

/** The whole task queue, read from the game's own objects. */
export const tasksMessageSchema = pageMessageOf("tasks", {
  tasks: z.array(gameTaskSchema),
});
