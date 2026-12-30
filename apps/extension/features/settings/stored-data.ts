import type { WxtStorageItem } from "wxt/utils/storage";

import {
  alertOptionsItem,
  alertRulesItem,
  alertSoundsItem,
} from "../alerts/storage.ts";
import { blockFaroItem } from "../faro/storage.ts";
import { deleteAllBattles } from "../fort-battle/battle-store.ts";
import {
  fortBattleLayoutItem,
  fortHeatOptionsItem,
  fortMapOptionsItem,
  recordBattlesItem,
} from "../fort-battle/storage.ts";
import { relayUrlItem } from "../fort-team/storage.ts";
import { finderChoicesItem } from "../items/storage.ts";
import { shopPacingItem } from "../shop/storage.ts";
import type { BackupData } from "./backup-file.ts";

/** Where each part of a backup is kept. All of them are written by the panel only. */
const BACKUP_ITEMS: {
  readonly [Part in keyof BackupData]: WxtStorageItem<
    BackupData[Part],
    Record<string, unknown>
  >;
} = {
  alertOptions: alertOptionsItem,
  alertRules: alertRulesItem,
  alertSounds: alertSoundsItem,
  blockFaro: blockFaroItem,
  finderChoices: finderChoicesItem,
  fortBattleLayout: fortBattleLayoutItem,
  fortHeatOptions: fortHeatOptionsItem,
  fortMapOptions: fortMapOptionsItem,
  recordBattles: recordBattlesItem,
  relayUrl: relayUrlItem,
  shopPacing: shopPacingItem,
};

const PARTS = Object.keys(BACKUP_ITEMS) as (keyof BackupData)[];

/** All that goes into a backup. */
export const loadBackupData = async (): Promise<BackupData> => {
  const entries = await Promise.all(
    PARTS.map(async (part) => [part, await BACKUP_ITEMS[part].getValue()])
  );
  return Object.fromEntries(entries) as BackupData;
};

/** Replaces what is in a backup, all at once or not at all. The rest stays. */
export const restoreBackupData = async (
  data: Partial<BackupData>
): Promise<void> => {
  await storage.setItems(
    PARTS.filter((part) => data[part] !== undefined).map((part) => ({
      key: BACKUP_ITEMS[part].key,
      value: data[part],
    }))
  );
};

/**
 * Deletes all that Western has stored, also what only the background writes. A world that is open
 * is stored again with the game's next message.
 */
export const deleteStoredData = async (): Promise<void> => {
  await deleteAllBattles();
  await Promise.all([storage.clear("local"), storage.clear("session")]);
};
