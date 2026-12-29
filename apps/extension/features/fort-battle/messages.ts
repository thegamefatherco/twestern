import { z } from "zod";

import { pageMessageOf } from "../../core/page-message.ts";
import { BATTLE_SIDES } from "./battle.ts";
import { isFortBattleWindow } from "./window-uid.ts";

/** Far more than any fort has; the panel draws every cell. */
const MAX_MAP_SIZE = 200;
/** Far more than any battle has; the panel shows every one, recorded or not. */
const MAX_ROUND = 1000;

/** Far more than a fort takes; the panel shows every player. */
export const MAX_FIGHTERS = 1000;

export const roundNumberSchema = z.number().int().nonnegative().max(MAX_ROUND);

const battleSideSchema = z.enum(BATTLE_SIDES);

/** One player in a battle that has started. */
export const livePlayerSchema = z.object({
  /** Of the shots counted since `countedFromRound`, like the hits and misses. */
  biggestHit: z.number().nullable(),
  /** The cell the player is on, as in `FortMap.cells`. */
  cell: z.number(),
  /** The game's key for the class: "greenhorn", "worker", "duelist"… */
  characterClass: z.string(),
  damage: z.object({ max: z.number(), min: z.number() }),
  damageDealt: z.number(),
  /** 0 when passed out. */
  health: z.number(),
  hits: z.number(),
  id: z.number(),
  isOnline: z.boolean(),
  lastHit: z.number().nullable(),
  /** The bonus from the soldiers nearby; `null` for the other side, which the game hides. */
  leadership: z.number().nullable(),
  level: z.number(),
  maxHealth: z.number(),
  misses: z.number(),
  name: z.string(),
  side: battleSideSchema,
  /** `null` without a town. */
  town: z.string().nullable(),
});

export type LivePlayer = z.infer<typeof livePlayerSchema>;

const shotSchema = z.object({
  /** `null` for a miss; 0 for a hit on someone who had just passed out. */
  damage: z.number().nullable(),
  shooterId: z.number(),
  targetId: z.number(),
});

export const liveBattleSchema = z.object({
  /** The first round whose shots are counted: later than 1 when the window was opened late. */
  countedFromRound: z.number(),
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
  round: roundNumberSchema,
  /** Those of the last round. Empty when the window was opened after it. */
  shots: z.array(shotSchema),
});

export type LiveBattle = z.infer<typeof liveBattleSchema>;

const mapSizeSchema = z.number().int().positive().max(MAX_MAP_SIZE);

export const fortMapSchema = z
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

/** What the player chose to do next in a battle in progress. */
export const ownOrderSchema = z.object({
  fortId: z.number(),
  /** Whether the game lets the player give orders to their side. */
  isLeader: z.boolean(),
  /** The same id as `LivePlayer.id`. */
  playerId: z.number(),
  /** The cell they go to, as in `FortMap.cells`; `null` to stay. */
  target: z.number().int().nonnegative().nullable(),
});

export type OwnOrder = z.infer<typeof ownOrderSchema>;

/** Sent when the player's order may have changed. Never for spectators. */
export const fortBattleOrderMessageSchema = pageMessageOf("fort-battle-order", {
  order: ownOrderSchema,
});

/** Sent now and then while a battle's window is open, so that the background doesn't sleep. */
export const fortBattleAliveMessageSchema = pageMessageOf(
  "fort-battle-alive",
  {}
);

/** The results of a past battle that was opened from the list of them. */
export const fortBattlePastMessageSchema = pageMessageOf("fort-battle-past", {
  /** Only the page can ask the game for the names of the sectors. `null` when that failed. */
  map: fortMapSchema.nullable().catch(null),
  /** JSON text, as the game's server sent it. */
  response: z.string(),
});

/** The results the game shows when a battle ends while its window is open. */
export const fortBattleFinishedMessageSchema = pageMessageOf(
  "fort-battle-finished",
  {
    fortId: z.number(),
    /** JSON text, as the game's server sent it. */
    results: z.string(),
  }
);
