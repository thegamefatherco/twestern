import type { AlertOptions } from "../alerts/options.ts";
import type { AlertRule } from "../alerts/rules.ts";
import type { AlertSound } from "../alerts/sound-file.ts";
import type { HeatOptions } from "../fort-battle/heat.ts";
import type {
  FortBattleLayout,
  FortMapOptions,
} from "../fort-battle/storage.ts";
import type { FinderChoices } from "../items/choices.ts";
import type { Pacing } from "../shop/pacing.ts";

/** Tells our files from any other JSON. */
export const BACKUP_FORMAT = "western-settings";
/** Goes up when older versions of Western can't read the file any more. */
export const BACKUP_VERSION = 1;

/**
 * All that the user set up. Never the codes of fort teams: whoever has one can read the team's
 * moves, and people pass such files on.
 */
export interface BackupData {
  alertOptions: AlertOptions;
  /** By the world's host. */
  alertRules: Record<string, AlertRule[]>;
  alertSounds: Record<string, AlertSound>;
  blockFaro: boolean;
  /** By the world's host. */
  finderChoices: Record<string, FinderChoices>;
  fortBattleLayout: FortBattleLayout;
  fortHeatOptions: HeatOptions;
  fortMapOptions: FortMapOptions;
  recordBattles: boolean;
  relayUrl: string | null;
  shopPacing: Pacing;
}

export interface BackupFile {
  data: BackupData;
  format: typeof BACKUP_FORMAT;
  /** Real time, in milliseconds. */
  savedAt: number;
  version: typeof BACKUP_VERSION;
}

export const toBackupText = (data: BackupData, savedAt: number): string =>
  JSON.stringify({
    data,
    format: BACKUP_FORMAT,
    savedAt,
    version: BACKUP_VERSION,
  } satisfies BackupFile);

const TWO_DIGITS = 2;
const pad = (value: number): string => String(value).padStart(TWO_DIGITS, "0");

/** "western-settings-2026-12-30.json", in the user's own time. */
export const backupFileName = (savedAt: number): string => {
  const date = new Date(savedAt);
  const day = [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join("-");
  return `western-settings-${day}.json`;
};
