import { createServerUpdater } from "../../core/queued-update.ts";
import type { BackgroundFeature } from "../types.ts";
import { changeBattle, fillSavedBattle, saveRound } from "./battle-store.ts";
import type { FortMap } from "./battle.ts";
import type { LiveBattle } from "./messages.ts";
import { toSavedBattle } from "./past-battle.ts";
import type { PastBattle } from "./past-battle.ts";
import {
  readBattleCall,
  readFinishedBattle,
  readPastResults,
} from "./read-calls.ts";
import { readPastBattle } from "./read-past-battle.ts";
import { fillBattle } from "./saved-battle.ts";
import { updateFortBattles, windowOfFort } from "./state.ts";
import type { FortBattlesChange, FortBattlesState, SavedId } from "./state.ts";
import { fortBattlesItem, recordBattlesItem } from "./storage.ts";

const updateBattles = createServerUpdater(fortBattlesItem, "the fort battles");

const applyChange = async (
  server: string,
  change: FortBattlesChange
): Promise<void> => {
  await updateBattles(server, (state = []) => updateFortBattles(state, change));
};

/** Keeps which fort battle windows are open, and forgets the battles of the others. */
export const saveBattleWindows = async (
  server: string,
  uids: readonly string[]
): Promise<void> => {
  await applyChange(server, { type: "windows", uids });
};

/** Keeps the grid of a fort whose battle window is open. */
export const saveFortMap = async (
  server: string,
  fortId: number,
  map: FortMap
): Promise<void> => {
  await applyChange(server, { fortId, map, type: "fort-map" });
};

const stateOf = async (server: string): Promise<FortBattlesState> => {
  const servers = await fortBattlesItem.getValue();
  return servers[server] ?? [];
};

/** Adds a round to the battle on the disk; `null` when that fails, `undefined` when recording is off. */
const saveToDisk = async (
  server: string,
  battle: LiveBattle
): Promise<SavedId | undefined> => {
  try {
    if (!(await recordBattlesItem.getValue())) {
      return undefined;
    }
    const state = await stateOf(server);
    return await saveRound({
      at: Date.now(),
      battle,
      map: windowOfFort(state, battle.fortId)?.map ?? null,
      server,
    });
  } catch (error) {
    console.error("[western] Could not save a fort battle", error);
    return null;
  }
};

/** Shows the latest round of a battle in progress, and saves it unless the user turned that off. */
export const saveLiveBattle = async (
  server: string,
  battle: LiveBattle
): Promise<void> => {
  // Shown first, so that a problem with the disk doesn't hide it.
  await applyChange(server, { battle, type: "live" });
  // Without an id, the panel goes back to the latest round: the recording wouldn't go on.
  const savedId = await saveToDisk(server, battle);
  await applyChange(server, {
    fortId: battle.fortId,
    savedId,
    type: "saved",
  });
};

/** The battle's log; left out when there is none, or it can't be read. The results still show. */
const pastBattleOf = (
  result: unknown,
  about: Pick<PastBattle, "endedAt" | "fortId" | "server">
): PastBattle | undefined => {
  try {
    return readPastBattle(result, about);
  } catch (error) {
    console.error("[western] Could not read a battle's log", error);
    return undefined;
  }
};

/** The rounds in the saved battle are then known to be all there are. */
const finishSaved = async (
  server: string,
  fortId: number,
  past: PastBattle | undefined
): Promise<void> => {
  const view = windowOfFort(await stateOf(server), fortId)?.view;
  if (view?.stage !== "live" || typeof view.savedId !== "string") {
    return;
  }
  await changeBattle(view.savedId, (saved) => {
    const filled =
      past === undefined ? null : fillBattle(saved, toSavedBattle(past, null));
    return (
      filled ?? { ...saved, replay: { ...saved.replay, isFinished: true } }
    );
  });
};

/** Keeps the results of a battle that ended while its window was open. */
export const saveFinishedBattle = async (
  server: string,
  fortId: number,
  json: string
): Promise<void> => {
  try {
    const { result, results } = readFinishedBattle(json);
    const past = pastBattleOf(result, { endedAt: Date.now(), fortId, server });
    await applyChange(server, { fortId, past, results, type: "finished" });
    await finishSaved(server, fortId, past);
  } catch (error) {
    console.error("[western] Could not read a battle's results", error);
  }
};

/** Fills the gaps of a past battle's recording. Resolves to the recording's id, if there is one. */
const fillRecording = async (
  past: PastBattle,
  map: FortMap | null
): Promise<string | null> => {
  try {
    return await fillSavedBattle(toSavedBattle(past, map), past.endedAt);
  } catch (error) {
    console.error("[western] Could not add to a saved fort battle", error);
    return null;
  }
};

/** Shows a past battle. Without a recording of it, saving it is up to the user. */
export const savePastBattle = async (
  server: string,
  json: string,
  map: FortMap | null
): Promise<void> => {
  try {
    const { endedAt, fortId, result, results } = readPastResults(json);
    const past = pastBattleOf(result, { endedAt, fortId, server });
    const recordedId =
      past === undefined ? null : await fillRecording(past, map);
    await applyChange(server, {
      map: map ?? undefined,
      past,
      results,
      savedId: recordedId ?? past?.id,
      type: "results",
    });
  } catch (error) {
    console.error("[western] Could not read a past battle", error);
  }
};

/** Follows battles that haven't started, and past ones, in the game's own requests. */
export const fortBattleTracking: BackgroundFeature = {
  id: "fort-battle",
  onGameCall: async (call, server) => {
    const reading = readBattleCall(call, Date.now());
    if (reading !== null) {
      await applyChange(server, reading);
    }
  },
};
