import { z } from "zod";

/** Far more than a side has players. */
export const MAX_PLANS = 150;

const cellSchema = z.number().int().nonnegative();

const planSchema = z.object({
  /** When the leader made it: real time, in milliseconds. */
  at: z.number(),
  /** Where the player should go; before the battle, where they should start. */
  cell: cellSchema,
  playerId: z.number(),
});

/** Where a leader wants a player to go. */
export type Plan = z.infer<typeof planSchema>;

/**
 * All that one member of a team tells the others. It comes from another player's extension, so
 * nothing in it has to be true: see `team-moves.ts` for what is shown.
 */
export const memberStateSchema = z.object({
  /** When it was sent: real time, in milliseconds. */
  at: z.number(),
  /** Whether the battle runs for them. Before it, targets and plans mean something else. */
  hasStarted: z.boolean(),
  isLeader: z.boolean(),
  /** Empty for those who don't lead. */
  plans: z.array(planSchema).max(MAX_PLANS),
  playerId: z.number(),
  /** The cell they start on; `null` until picked, and once the battle runs. */
  start: cellSchema.nullable(),
  /** The cell they go to next; `null` to stay. */
  target: cellSchema.nullable(),
  version: z.literal(1),
});

export type MemberState = z.infer<typeof memberStateSchema>;
