import type { BattleResults, FortMap } from "./battle.ts";
import type { LiveBattle } from "./messages.ts";
import type { BattleReading } from "./read-calls.ts";
import { RESULTS_WINDOW_UID, fortIdOf } from "./window-uid.ts";

type Reading<T extends BattleReading["type"]> = Omit<
  Extract<BattleReading, { type: T }>,
  "type" | "uid"
>;

/** Which saved battle this is; `null` when it couldn't be saved. Left out until it is. */
export type SavedId = string | null;

/** What the overview shows for one window. */
export type BattleView =
  /** The player can still join. */
  | ({ stage: "open" } & Reading<"open">)
  /** The player joined, and waits for the start. */
  | ({ stage: "waiting" } & Reading<"waiting">)
  /** The battle runs, but the game hasn't received its players yet. */
  | { stage: "connecting" }
  /** Only the latest round: all of them are in the saved battle. */
  | { battle: LiveBattle; savedId?: SavedId; stage: "live" }
  /** With a saved battle when it ended while its window was open. */
  | { results: BattleResults; savedId?: SavedId; stage: "results" };

export interface BattleWindow {
  /** The fort's grid, once the game has it. */
  map?: FortMap;
  uid: string;
  /** `null` while there is nothing to show, such as at a fort without a battle. */
  view: BattleView | null;
}

/** The fort battle windows open on a server, in the order they were opened. */
export type FortBattlesState = readonly BattleWindow[];

export type FortBattlesChange =
  | BattleReading
  | { type: "windows"; uids: readonly string[] }
  | { battle: LiveBattle; type: "live" }
  | { fortId: number; map: FortMap; type: "fort-map" }
  /** The latest round of a live battle was saved, or couldn't be. */
  | { fortId: number; savedId: SavedId; type: "saved" }
  /** The results of a battle that just ended. */
  | { fortId: number; results: BattleResults; type: "finished" };

/** Changes one window's view. A window that is already closed stays closed. */
const withView = (
  state: FortBattlesState,
  uid: string | undefined,
  update: (view: BattleView | null) => BattleView | null
): FortBattlesState =>
  state.map((open) =>
    open.uid === uid ? { ...open, view: update(open.view) } : open
  );

const withWindows = (
  state: FortBattlesState,
  uids: readonly string[]
): FortBattlesState =>
  uids.map(
    (uid) => state.find((open) => open.uid === uid) ?? { uid, view: null }
  );

/** The signals don't say whether it is a maneuver, so this takes the fort's last window. */
export const windowOfFort = (
  state: FortBattlesState,
  fortId: number
): BattleWindow | undefined =>
  state.findLast((open) => fortIdOf(open.uid) === fortId);

/** Shows one battle's results, with what was recorded of it. */
const withResults = (
  state: FortBattlesState,
  results: BattleResults,
  /** Left out for a battle from the cemetery's list. */
  recorded?: BattleWindow
): FortBattlesState =>
  state.map((open) =>
    open.uid === RESULTS_WINDOW_UID
      ? {
          map: recorded?.map,
          uid: open.uid,
          view: {
            results,
            savedId:
              recorded?.view?.stage === "live"
                ? recorded.view.savedId
                : undefined,
            stage: "results",
          },
        }
      : open
  );

/** Works out the next state of a server's fort battle windows. */
export const updateFortBattles = (
  state: FortBattlesState,
  change: FortBattlesChange
): FortBattlesState => {
  switch (change.type) {
    case "windows": {
      return withWindows(state, change.uids);
    }
    case "waiting": {
      const { type: stage, uid, ...reading } = change;
      return withView(state, uid, () => ({ ...reading, stage }));
    }
    case "open": {
      const { type: stage, uid, ...reading } = change;
      return withView(state, uid, () => ({ ...reading, stage }));
    }
    case "players": {
      // These answers leave out the start and the fort, which the first one had.
      const { limits, players } = change;
      return withView(state, change.uid, (view) =>
        view?.stage === "waiting" ? { ...view, limits, players } : view
      );
    }
    case "started": {
      return withView(state, change.uid, (view) =>
        view?.stage === "live" ? view : { stage: "connecting" }
      );
    }
    case "none": {
      return withView(state, change.uid, () => null);
    }
    case "live": {
      const { battle } = change;
      const uid = windowOfFort(state, battle.fortId)?.uid;
      return withView(state, uid, (view) => ({
        battle,
        savedId: view?.stage === "live" ? view.savedId : undefined,
        stage: "live",
      }));
    }
    case "saved": {
      const { fortId, savedId } = change;
      const uid = windowOfFort(state, fortId)?.uid;
      return withView(state, uid, (view) =>
        view?.stage === "live" ? { ...view, savedId } : view
      );
    }
    case "fort-map": {
      // A battle and a maneuver at the same fort have the same grid.
      const { fortId, map } = change;
      return state.map((open) =>
        fortIdOf(open.uid) === fortId ? { ...open, map } : open
      );
    }
    case "results": {
      return withResults(state, change.results);
    }
    case "finished": {
      const { fortId, results } = change;
      return withResults(state, results, windowOfFort(state, fortId));
    }
    case "results-list": {
      return withView(state, RESULTS_WINDOW_UID, () => null);
    }
    default: {
      // A new change fails type-checking here until it has a case.
      const unhandled: never = change;
      throw new Error(`Unhandled change: ${JSON.stringify(unhandled)}`);
    }
  }
};

/** The window opened last, of those with something to show. */
export const currentWindow = (state: FortBattlesState): BattleWindow | null =>
  state.findLast((open) => open.view !== null) ?? null;
