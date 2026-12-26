/**
 * Reads a saved battle. Players pass these files on, so nothing in one is trusted. Load this with
 * `import()`: the rest of the panel gets by without zod.
 */
import { z } from "zod";

import { BATTLE_SIDES } from "./battle.ts";
import {
  MAX_FIGHTERS,
  fortMapSchema,
  livePlayerSchema,
  roundNumberSchema,
} from "./messages.ts";
import {
  READABLE_VERSIONS,
  REPLAY_FORMAT,
  REPLAY_VERSION,
} from "./replay-file.ts";
import type { ReplayFile } from "./replay-file.ts";

const BYTES_PER_MB = 1024 * 1024;
/** Many times the size of the longest battle between full sides. */
const MAX_MB = 20;
const MAX_BYTES = MAX_MB * BYTES_PER_MB;
export type ReplayFileResult = { file: ReplayFile } | { problem: string };

const NOT_A_REPLAY = "That file isn't a saved battle.";
const NEWER_VERSION =
  "That battle was saved with a newer version of Western. Update Western, then open it again.";

const fighterSchema = livePlayerSchema.pick({
  characterClass: true,
  damage: true,
  id: true,
  level: true,
  maxHealth: true,
  name: true,
  side: true,
  town: true,
});

/** In the order of `FighterState`. */
const stateSchema = z.tuple([
  z.number().int().nonnegative(),
  z.number(),
  z.number(),
  z.number(),
  z.number(),
  z.number().nullable(),
  z.number().nullable(),
  z.number().nullable(),
  z.boolean(),
]);

const placeSchema = z.number().int().nonnegative();

const roundSchema = z.object({
  at: z.number().optional(),
  countedFromRound: z.number(),
  flagRounds: z.number().nullable(),
  round: roundNumberSchema,
  shots: z.array(z.tuple([placeSchema, placeSchema, z.number().nullable()])),
  states: z.array(stateSchema.nullable()),
});

const replaySchema = z
  .object({
    fighters: z.array(fighterSchema).max(MAX_FIGHTERS),
    firstRound: roundNumberSchema.optional(),
    fortId: z.number(),
    isFinished: z.boolean().optional(),
    maxFlagRounds: z.number().nullable(),
    ownSide: z.enum(BATTLE_SIDES).nullable(),
    rounds: z.tuple([roundSchema], roundSchema),
  })
  .refine(
    ({ fighters }) =>
      new Set(fighters.map(({ id }) => id)).size === fighters.length
  )
  // Each round once, the oldest first.
  .refine(({ rounds }) =>
    rounds.every(
      ({ round }, index) =>
        index === 0 || round > (rounds[index - 1]?.round ?? 0)
    )
  )
  .refine(({ fighters, rounds }) =>
    rounds.every(
      ({ shots, states }) =>
        states.length <= fighters.length &&
        shots.every(
          ([shooter, target]) =>
            shooter < fighters.length && target < fighters.length
        )
    )
  );

const versionSchema = z.object({
  format: z.literal(REPLAY_FORMAT),
  version: z.number(),
});

const fileSchema = z.object({
  format: z.literal(REPLAY_FORMAT),
  map: fortMapSchema,
  replay: replaySchema,
  savedAt: z.number(),
  server: z.string(),
  version: z.literal(READABLE_VERSIONS),
});

const parseText = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

/** The battle in a file's text, or why it can't be shown. */
export const parseReplay = (text: string): ReplayFileResult => {
  const content = parseText(text);
  const { data: header } = versionSchema.safeParse(content);
  if (header !== undefined && header.version > REPLAY_VERSION) {
    return { problem: NEWER_VERSION };
  }
  const { data: file } = fileSchema.safeParse(content);
  return file === undefined ? { problem: NOT_A_REPLAY } : { file };
};

export const readReplayFile = async (file: File): Promise<ReplayFileResult> =>
  file.size > MAX_BYTES
    ? { problem: NOT_A_REPLAY }
    : parseReplay(await file.text());
