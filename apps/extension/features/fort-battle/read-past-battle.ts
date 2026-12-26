/** Reads the log the game sends with the results of a battle. For the background: it needs zod. */
import { z } from "zod";

import { numeric } from "../../core/game-json.ts";
import { classNameOf } from "./battle.ts";
import type { BattleSide } from "./battle.ts";
import { MAX_FIGHTERS, roundNumberSchema } from "./messages.ts";
import type { PastBattle, PastFighter } from "./past-battle.ts";

/** Many times as long as the log of the longest battle between full sides. */
const MAX_LOG_LENGTH = 1_000_000;
/** The game has nine. */
const MAX_LOG_TYPES = 100;
const ROUND_START = "ROUNDSTART";
const MOVED = "MOVED";

const wholeNumber = numeric.pipe(z.number().int());

const fighterSchema = z.object({
  charclass: numeric,
  charlevel: numeric,
  /** Not `startposidx`: that one is from before the last changes to the positions. */
  firstroundpos: wholeNumber.pipe(z.number().nonnegative()),
  maxhp: numeric,
  name: z.string(),
  starthp: numeric,
  townname: z.string().nullish(),
  weaponmaxdmg: numeric,
  weaponmindmg: numeric,
  westid: numeric,
});

const fightersSchema = z.array(fighterSchema).max(MAX_FIGHTERS);

/** The values of one type in a log. */
const valuesOf = (
  { log, logtypes }: { log: readonly number[]; logtypes: readonly string[] },
  type: string
): number[] =>
  log.filter(
    (_, index) => index % 2 === 1 && logtypes[log[index - 1] ?? -1] === type
  );

const loggedBattleSchema = z
  .object({
    attackerlist: fightersSchema,
    battleid: numeric,
    defenderlist: fightersSchema,
    log: z.array(z.number().int()).max(MAX_LOG_LENGTH),
    logtypes: z.array(z.string()).max(MAX_LOG_TYPES),
    map: z.object({ height: numeric, width: numeric }),
  })
  .refine(({ log }) => log.length % 2 === 0, "The log has half an entry")
  .refine((battle) => {
    const rounds = valuesOf(battle, ROUND_START);
    return (
      rounds.length > 0 &&
      rounds.every(
        (round, index) =>
          roundNumberSchema.safeParse(round).success &&
          round > (rounds[index - 1] ?? 0)
      )
    );
  }, "The rounds in the log aren't in order")
  .refine((battle) => {
    const { attackerlist, defenderlist, map } = battle;
    const cells = [
      ...valuesOf(battle, MOVED),
      ...[...attackerlist, ...defenderlist].map(
        ({ firstroundpos }) => firstroundpos
      ),
    ];
    return cells.every((cell) => cell >= 0 && cell < map.width * map.height);
  }, "Someone isn't on the map");

const toFighter =
  (side: BattleSide) =>
  (player: z.infer<typeof fighterSchema>): PastFighter => ({
    fighter: {
      characterClass: classNameOf(player.charclass),
      damage: { max: player.weaponmaxdmg, min: player.weaponmindmg },
      id: player.westid,
      level: player.charlevel,
      maxHealth: player.maxhp,
      name: player.name,
      side,
      town: player.townname || null,
    },
    startCell: player.firstroundpos,
    startHealth: player.starthp,
  });

/** The battle in the game's `result`. Throws when it has no log, or one that can't be read. */
export const readPastBattle = (
  result: unknown,
  { endedAt, fortId, server }: Pick<PastBattle, "endedAt" | "fortId" | "server">
): PastBattle => {
  const { attackerlist, battleid, defenderlist, log, logtypes } =
    loggedBattleSchema.parse(result);
  return {
    endedAt,
    fighters: [
      ...attackerlist.map(toFighter("attack")),
      ...defenderlist.map(toFighter("defense")),
    ],
    fortId,
    id: `${server}/${battleid}`,
    log,
    logTypes: logtypes,
    server,
  };
};
