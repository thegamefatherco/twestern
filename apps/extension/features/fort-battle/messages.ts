import { z } from "zod";

import { PAGE_SOURCE } from "../../core/page-source.ts";
import { isFortBattleWindow } from "./window-uid.ts";

export const battleSideSchema = z.enum(["attack", "defense"]);

export type BattleSide = z.infer<typeof battleSideSchema>;

/** One player in a battle that has started. */
export const livePlayerSchema = z.object({
  /** The game's key for the class: "greenhorn", "worker", "duelist"… */
  characterClass: z.string(),
  damage: z.object({ max: z.number(), min: z.number() }),
  damageDealt: z.number(),
  /** 0 when passed out. */
  health: z.number(),
  id: z.number(),
  isOnline: z.boolean(),
  level: z.number(),
  maxHealth: z.number(),
  name: z.string(),
  side: battleSideSchema,
  /** `null` without a town. */
  town: z.string().nullable(),
});

export type LivePlayer = z.infer<typeof livePlayerSchema>;

export const liveBattleSchema = z.object({
  /** How many rounds in a row the attackers have held the flag. */
  flagRounds: z.number(),
  fortId: z.number(),
  /** The attackers win once they hold the flag this long; `null` when the game doesn't say. */
  maxFlagRounds: z.number().nullable(),
  /** Real time, in milliseconds. */
  nextRoundAt: z.number(),
  /** `null` for spectators. */
  ownSide: battleSideSchema.nullable(),
  players: z.array(livePlayerSchema),
  /** 0 before the first round. */
  round: z.number(),
});

export type LiveBattle = z.infer<typeof liveBattleSchema>;

/** Every fort battle window open in the game, in the order they were opened. */
export const fortBattleWindowsMessageSchema = z.object({
  source: z.literal(PAGE_SOURCE),
  type: z.literal("fort-battle-windows"),
  windows: z.array(z.string().refine(isFortBattleWindow)),
});

/** A battle in progress, read from the game's own objects. */
export const fortBattleLiveMessageSchema = z.object({
  battle: liveBattleSchema,
  source: z.literal(PAGE_SOURCE),
  type: z.literal("fort-battle-live"),
});

/** The results the game shows when a battle ends while its window is open. */
export const fortBattleFinishedMessageSchema = z.object({
  /** JSON text, as the game's server sent it. */
  results: z.string(),
  source: z.literal(PAGE_SOURCE),
  type: z.literal("fort-battle-finished"),
});
