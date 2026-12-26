import { z } from "zod";

import { pageMessageOf } from "../../core/page-message.ts";
import { BATTLE_SIDES } from "./battle.ts";
import { isFortBattleWindow } from "./window-uid.ts";

/** Far more than any fort has; the panel draws every cell. */
const MAX_MAP_SIZE = 200;

const battleSideSchema = z.enum(BATTLE_SIDES);

/** One player in a battle that has started. */
export const livePlayerSchema = z.object({
  /** The cell the player is on, as in `FortMap.cells`. */
  cell: z.number(),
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

const mapSizeSchema = z.number().int().positive().max(MAX_MAP_SIZE);

const fortMapSchema = z
  .object({
    cells: z.array(z.string()),
    height: mapSizeSchema,
    labels: z.record(z.string(), z.string()),
    width: mapSizeSchema,
  })
  .refine(({ cells, height, width }) => cells.length === width * height);

/** The grid of a fort whose battle window is open. */
export const fortBattleMapMessageSchema = pageMessageOf("fort-battle-map", {
  fortId: z.number(),
  map: fortMapSchema,
});

/** Every fort battle window open in the game, in the order they were opened. */
export const fortBattleWindowsMessageSchema = pageMessageOf(
  "fort-battle-windows",
  {
    windows: z.array(z.string().refine(isFortBattleWindow)),
  }
);

/** A battle in progress, read from the game's own objects. */
export const fortBattleLiveMessageSchema = pageMessageOf("fort-battle-live", {
  battle: liveBattleSchema,
});

/** The results the game shows when a battle ends while its window is open. */
export const fortBattleFinishedMessageSchema = pageMessageOf(
  "fort-battle-finished",
  {
    /** JSON text, as the game's server sent it. */
    results: z.string(),
  }
);
