/**
 * Reads a file with settings. It can come from someone else, so nothing in it is trusted. Load
 * this with `import()`: the rest of the panel gets by without zod.
 */
import { ITEM_SOURCES } from "@western/inventory/find-outfit";
import { FORT_ROLES, FORT_SIDES } from "@western/inventory/fort-battle";
import { STATS } from "@western/inventory/stats";
import { GAME_PATH, gameServerOf } from "@western/proxy/domains";
import { z } from "zod";

import { MAX_VOLUME } from "../alerts/options.ts";
import { EVENT_ALERTS, MIN_VALUE, VALUE_ALERTS } from "../alerts/rules.ts";
import type { EventAlertKind, ValueAlertKind } from "../alerts/rules.ts";
import { MAX_LIBRARY_LENGTH } from "../alerts/sound-file.ts";
import { BATTLE_SIDES } from "../fort-battle/battle.ts";
import { HEAT_MEASURES, HEAT_RANGES } from "../fort-battle/heat.ts";
import type { LayoutView } from "../fort-battle/storage.ts";
import { parseRelayUrl } from "../fort-team/relay-address.ts";
import { MAX_WEIGHT, MIN_WEIGHT } from "../items/choices.ts";
import type { FinderChoices } from "../items/choices.ts";
import { isPacing } from "../shop/pacing.ts";
import type { Pacing } from "../shop/pacing.ts";
import { BACKUP_FORMAT, BACKUP_VERSION } from "./backup-file.ts";
import type { BackupData } from "./backup-file.ts";

export type BackupResult = { data: Partial<BackupData> } | { problem: string };

/** Twice what all sounds together can take: the rest is small. */
const MAX_BYTES = 2 * MAX_LIBRARY_LENGTH;
const MAX_PERCENT = 100;

const NOT_A_BACKUP = "That file doesn't have settings of Western.";
const NEWER_VERSION =
  "That file was saved with a newer version of Western. Update Western, then load it again.";

/** The names of a record, for a list that isn't kept anywhere else. */
const namesOf = <Name extends string>(record: Record<Name, unknown>): Name[] =>
  Object.keys(record) as Name[];

const isUnique = (values: readonly unknown[]): boolean =>
  new Set(values).size === values.length;

/** A value for each world, by host. */
const perServer = <Schema extends z.ZodType>(schema: Schema) =>
  z.record(
    z
      .string()
      .refine((host) => gameServerOf(`https://${host}${GAME_PATH}`) === host),
    schema
  );

const ruleBase = {
  id: z.string().min(1),
  isOn: z.boolean(),
  soundId: z.string().optional(),
};

const ruleSchema = z.union([
  z.object({
    ...ruleBase,
    kind: z.enum(namesOf<EventAlertKind>(EVENT_ALERTS)),
  }),
  z
    .object({
      ...ruleBase,
      kind: z.enum(namesOf<ValueAlertKind>(VALUE_ALERTS)),
      value: z.number().int().min(MIN_VALUE),
    })
    .refine(({ kind, value }) => value <= VALUE_ALERTS[kind].max),
]);

const soundsSchema = z
  .record(
    z.string().min(1),
    z.object({ dataUrl: z.string().startsWith("data:"), name: z.string() })
  )
  .refine((sounds) => {
    let length = 0;
    for (const { dataUrl } of Object.values(sounds)) {
      length += dataUrl.length;
    }
    return length <= MAX_LIBRARY_LENGTH;
  });

const choicesSchema = z.object({
  goal: z.enum({
    fort: "fort",
    stats: "stats",
  } satisfies Record<FinderChoices["goal"], FinderChoices["goal"]>),
  role: z.enum(FORT_ROLES),
  side: z.enum(FORT_SIDES),
  source: z.enum(ITEM_SOURCES),
  stats: z
    .array(
      z.object({
        stat: z.enum(STATS),
        weight: z.number().min(MIN_WEIGHT).max(MAX_WEIGHT),
      })
    )
    .refine((stats) => isUnique(stats.map(({ stat }) => stat))),
});

const shareSchema = z.number().min(0).max(MAX_PERCENT);

/** Each part can be missing, such as in a file from before it existed. */
const dataSchema: z.ZodType<Partial<BackupData>> = z
  .object({
    alertOptions: z.object({
      isPaused: z.boolean(),
      volume: z.number().min(0).max(MAX_VOLUME),
    }),
    alertRules: perServer(
      z.array(ruleSchema).refine((rules) => isUnique(rules.map(({ id }) => id)))
    ),
    alertSounds: soundsSchema,
    blockFaro: z.boolean(),
    finderChoices: perServer(choicesSchema),
    fortBattleLayout: z.object({
      mapOnlyShare: shareSchema.optional(),
      mapShare: shareSchema,
      view: z.enum({
        both: "both",
        map: "map",
        table: "table",
      } satisfies Record<LayoutView, LayoutView>),
    }),
    fortHeatOptions: z.object({
      isOn: z.boolean(),
      measure: z.enum(HEAT_MEASURES),
      range: z.enum(HEAT_RANGES),
      side: z.enum(BATTLE_SIDES).nullable(),
    }),
    fortMapOptions: z.object({
      hasGrid: z.boolean(),
      hasLabels: z.boolean(),
      hasMoves: z.boolean(),
      hasRoles: z.boolean().optional(),
      hasTeamMoves: z.boolean().optional(),
    }),
    recordBattles: z.boolean(),
    relayUrl: z
      .string()
      .refine((url) => "url" in parseRelayUrl(url))
      .nullable(),
    shopPacing: z.custom<Pacing>(isPacing),
  })
  .partial();

const versionSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.number(),
});

const fileSchema = z.object({
  data: dataSchema,
  format: z.literal(BACKUP_FORMAT),
  savedAt: z.number(),
  version: z.literal(BACKUP_VERSION),
});

const parseText = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

/** The settings in a file's text, or why they can't be used. All of them have to be right. */
export const parseBackup = (text: string): BackupResult => {
  const content = parseText(text);
  const { data: header } = versionSchema.safeParse(content);
  if (header !== undefined && header.version > BACKUP_VERSION) {
    return { problem: NEWER_VERSION };
  }
  const { data: file } = fileSchema.safeParse(content);
  return file === undefined ? { problem: NOT_A_BACKUP } : { data: file.data };
};

export const readBackupFile = async (file: File): Promise<BackupResult> =>
  file.size > MAX_BYTES
    ? { problem: NOT_A_BACKUP }
    : parseBackup(await file.text());
