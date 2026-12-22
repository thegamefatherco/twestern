import { z } from "zod";

const gaugeSchema = z.object({ current: z.number(), max: z.number() });

/** The current player, as last seen in the game. */
export const playerSnapshotSchema = z.object({
  bonds: z.number(),
  cash: z.number(),
  /** The game's key for the class: "greenhorn", "worker", "duelist"… */
  characterClass: z.string(),
  deposit: z.number(),
  duelLevel: z.number(),
  energy: gaugeSchema,
  /** Progress within the level; `null` at the level cap. */
  experience: gaugeSchema.nullable(),
  health: gaugeSchema,
  id: z.number(),
  level: z.number(),
  name: z.string(),
  nuggets: z.number(),
  position: z.object({ x: z.number(), y: z.number() }),
  /** `null` without a town. */
  townId: z.number().nullable(),
  veteranPoints: z.number(),
  world: z.string(),
});

export type PlayerSnapshot = z.infer<typeof playerSnapshotSchema>;
