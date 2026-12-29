import type { GameCall } from "@western/proxy/game-call-schema";
import { z } from "zod";

import { numeric, parseJson } from "../../core/game-json.ts";
import { BATTLE_OUTCOMES } from "./battle.ts";
import type {
  BattleResults,
  BattleSide,
  MapPoint,
  PlayerLimits,
  ResultPlayer,
  WaitingPlayer,
} from "./battle.ts";
import { battleWindowUid } from "./window-uid.ts";

const MS_PER_SECOND = 1000;

const pointSchema = z.object({ x: numeric, y: numeric });

const waitingPlayerSchema = z.object({
  class: z.string(),
  coords: pointSchema,
  currhealth: numeric,
  /** The cell the player starts on; negative until picked. */
  idx: numeric,
  level: numeric,
  maxhealth: numeric,
  name: z.string(),
  player_id: numeric,
  privilege: numeric,
  townname: z.string().nullish(),
  weapon_damage: z.object({ max: numeric, min: numeric }),
});

const rulesSchema = z.object({ maxAtt: numeric, maxDef: numeric });

const battlePageSchema = z.discriminatedUnion("stage", [
  z.object({
    fortCoords: pointSchema,
    isDefender: z.boolean(),
    playerlist: z.array(waitingPlayerSchema),
    rules: rulesSchema,
    /** The cell the player goes to first; negative until picked. The others' is a secret. */
    selfTarget: numeric.optional(),
    stage: z.literal("waiting"),
    /** Seconds until the battle. */
    startTime: numeric,
  }),
  z.object({
    attackingTowns: z.array(z.unknown()),
    defendingTowns: z.array(z.unknown()),
    rules: rulesSchema,
    stage: z.literal("open"),
    startTime: numeric,
  }),
]);

const stageSchema = z.object({
  inProgress: z.boolean().optional(),
  isWarDeclared: z.boolean(),
  joined: z.boolean().optional(),
});

const playerUpdateSchema = z.object({
  /** The player themself; only after moving, like `selfpos`. */
  playerId: numeric.optional(),
  playerlist: z.array(waitingPlayerSchema),
  rules: rulesSchema,
  selfpos: numeric.optional(),
  selftarget: numeric.optional(),
});

const resultPlayerSchema = z.object({
  dodgecount: numeric,
  finishedhp: numeric,
  hitcount: numeric,
  misscount: numeric,
  name: z.string(),
  onlinecount: numeric,
  starthp: numeric,
  takendamage: numeric,
  totalcauseddamage: numeric,
  townname: z.string().nullish(),
  westid: numeric,
});

const resultListsSchema = z.object({
  attackerlist: z.array(resultPlayerSchema),
  defenderlist: z.array(resultPlayerSchema),
});

const outcomeSchema = z.enum(BATTLE_OUTCOMES).nullable().catch(null);

const pastBattleSchema = z.object({
  stats: z.object({
    battle_outcome: outcomeSchema,
    fort_id: numeric,
    /** Checked on its own: a schema here would drop what the log's reader needs. */
    result: z.unknown(),
    /** Seconds. */
    result_date: numeric,
  }),
});

const finishedBattleSchema = resultListsSchema.extend({
  outcome: outcomeSchema,
});

/** What an answer from the game says about a fort battle. */
export type BattleReading =
  | {
      fort: MapPoint;
      limits: PlayerLimits;
      ownSide: BattleSide;
      /** The cell the player goes to first; `null` until picked. */
      ownTarget: number | null;
      players: WaitingPlayer[];
      /** Real time, in milliseconds. */
      startsAt: number;
      type: "waiting";
      uid: string;
    }
  | {
      limits: PlayerLimits;
      startsAt: number;
      towns: Record<BattleSide, number>;
      type: "open";
      uid: string;
    }
  | { type: "started"; uid: string }
  | { type: "none"; uid: string }
  | {
      limits: PlayerLimits;
      /** Left out when the answer doesn't say. */
      ownTarget?: number | null;
      players: WaitingPlayer[];
      type: "players";
      uid: string;
    }
  /** The list of past battles, which replaces the results of one. */
  | { type: "results-list" };

/** The game's number for a cell; negative when none is picked. */
const toCell = (index: number): number | null => (index >= 0 ? index : null);

const toWaitingPlayer = (
  player: z.infer<typeof waitingPlayerSchema>
): WaitingPlayer => ({
  cell: toCell(player.idx),
  characterClass: player.class,
  coords: player.coords,
  damage: player.weapon_damage,
  health: player.currhealth,
  id: player.player_id,
  level: player.level,
  maxHealth: player.maxhealth,
  name: player.name,
  rank: player.privilege,
  town: player.townname || null,
});

const toResultPlayer =
  (side: BattleSide) =>
  (player: z.infer<typeof resultPlayerSchema>): ResultPlayer => ({
    damageDealt: player.totalcauseddamage,
    damageTaken: player.takendamage,
    dodges: player.dodgecount,
    endHealth: Math.max(0, player.finishedhp),
    hits: player.hitcount,
    id: player.westid,
    misses: player.misscount,
    name: player.name,
    roundsOnline: player.onlinecount,
    side,
    startHealth: player.starthp,
    town: player.townname || null,
  });

const toResults = (
  { attackerlist, defenderlist }: z.infer<typeof resultListsSchema>,
  outcome: BattleResults["outcome"]
): BattleResults => ({
  outcome,
  players: [
    ...attackerlist.map(toResultPlayer("attack")),
    ...defenderlist.map(toResultPlayer("defense")),
  ],
});

const toLimits = (rules: z.infer<typeof rulesSchema>): PlayerLimits => ({
  attack: rules.maxAtt,
  defense: rules.maxDef,
});

/** The fort in a request's body; no answer says which one it is about. */
const requestedFort = (call: GameCall): number | null => {
  const fortId = numeric.safeParse(
    new URLSearchParams(call.request ?? "").get("fort_id")
  );
  return fortId.success ? fortId.data : null;
};

const stageOf = ({
  inProgress,
  isWarDeclared,
  joined,
}: z.infer<typeof stageSchema>): "none" | "open" | "started" | "waiting" => {
  if (!isWarDeclared) {
    return "none";
  }
  if (!joined) {
    return "open";
  }
  return inProgress ? "started" : "waiting";
};

const readBattlePage = (
  body: unknown,
  uid: string,
  now: number
): BattleReading | null => {
  const stages = stageSchema.safeParse(body);
  if (!stages.success) {
    return null;
  }
  const stage = stageOf(stages.data);
  if (stage === "none" || stage === "started") {
    return { type: stage, uid };
  }
  const page = battlePageSchema.parse({ ...(body as object), stage });
  const common = {
    limits: toLimits(page.rules),
    startsAt: now + page.startTime * MS_PER_SECOND,
    uid,
  };
  return page.stage === "waiting"
    ? {
        ...common,
        fort: page.fortCoords,
        ownSide: page.isDefender ? "defense" : "attack",
        ownTarget: toCell(page.selfTarget ?? -1),
        players: page.playerlist.map(toWaitingPlayer),
        type: "waiting",
      }
    : {
        ...common,
        towns: {
          attack: page.attackingTowns.length,
          defense: page.defendingTowns.length,
        },
        type: "open",
      };
};

const readPlayerUpdate = (body: unknown, uid: string): BattleReading | null => {
  const update = playerUpdateSchema.safeParse(body);
  if (!update.success) {
    return null;
  }
  const { playerId, playerlist, rules, selfpos, selftarget } = update.data;
  return {
    limits: toLimits(rules),
    ...(selftarget === undefined ? {} : { ownTarget: toCell(selftarget) }),
    players: playerlist.map((player) =>
      toWaitingPlayer(
        // The list still has the player's position from before this very request.
        player.player_id === playerId && selfpos !== undefined
          ? { ...player, idx: selfpos }
          : player
      )
    ),
    type: "players",
    uid,
  };
};

/** The results of one battle come in a message of their own, with the map: see page.ts. */
const readResultsPage = (call: GameCall): BattleReading | null =>
  call.mode === "get_battle" ? null : { type: "results-list" };

/**
 * What a captured answer says about a fort battle, or null for all others. Throws when an answer
 * that should have a battle doesn't have the shape it had when this was written.
 */
export const readBattleCall = (
  call: GameCall,
  now: number
): BattleReading | null => {
  if (call.window === "fort_battleresultpage") {
    return readResultsPage(call);
  }
  const fortId = call.window === "fort_battlepage" ? requestedFort(call) : null;
  if (fortId === null) {
    return null;
  }
  if (call.mode === "index" || call.mode === "maneuver") {
    const uid = battleWindowUid(fortId, call.mode === "maneuver");
    return readBattlePage(parseJson(call.response), uid, now);
  }
  if (call.action === "updatechars" || call.action === "updatePrivileges") {
    return readPlayerUpdate(
      parseJson(call.response),
      battleWindowUid(fortId, false)
    );
  }
  return null;
};

/** The results of a battle, and what they were read from: that may have a log of it too. */
export interface ReadResults {
  /** As the game sent it, for `readPastBattle`. */
  result: unknown;
  results: BattleResults;
}

/** The results the game's server sends when a battle ends. Throws when they can't be read. */
export const readFinishedBattle = (json: string): ReadResults => {
  const result = parseJson(json);
  const battle = finishedBattleSchema.parse(result);
  return { result, results: toResults(battle, battle.outcome) };
};

/** The answer for a battle from the cemetery's list. Throws when it can't be read. */
export const readPastResults = (
  json: string
): ReadResults & { endedAt: number; fortId: number } => {
  const { stats } = pastBattleSchema.parse(parseJson(json));
  const lists = resultListsSchema.parse(stats.result);
  return {
    endedAt: stats.result_date * MS_PER_SECOND,
    fortId: stats.fort_id,
    result: stats.result,
    results: toResults(lists, stats.battle_outcome),
  };
};
