import { expect, test } from "bun:test";

import type { LiveBattle } from "./messages.ts";
import type { PastBattle } from "./past-battle.ts";
import type { BattleReading } from "./read-calls.ts";
import { LIVE_PLAYER, WAITING_PLAYER } from "./sample.ts";
import { currentWindow, updateFortBattles } from "./state.ts";
import type {
  BattleView,
  FortBattlesChange,
  FortBattlesState,
} from "./state.ts";

const UID = "fortbattle-12";
const LIMITS = { attack: 120, defense: 100 };

const WAITING: BattleReading = {
  fort: { x: 100, y: 200 },
  limits: LIMITS,
  ownSide: "attack",
  ownTarget: 20,
  players: [WAITING_PLAYER],
  startsAt: 1000,
  type: "waiting",
  uid: UID,
};
const BATTLE: LiveBattle = {
  countedFromRound: 1,
  flagRounds: 0,
  fortId: 12,
  maxFlagRounds: 5,
  nextRoundAt: 1000,
  ownSide: "attack",
  players: [LIVE_PLAYER],
  round: 1,
  shots: [],
};

const PAST: PastBattle = {
  endedAt: 1000,
  fighters: [],
  fortId: 12,
  id: "ro16.the-west.ro/723",
  log: [0, 2],
  logTypes: ["ROUNDSTART"],
  server: "ro16.the-west.ro",
};

const windows = (...uids: string[]): FortBattlesChange => ({
  type: "windows",
  uids,
});
const run = (...changes: FortBattlesChange[]): FortBattlesState => {
  let state: FortBattlesState = [];
  for (const change of changes) {
    state = updateFortBattles(state, change);
  }
  return state;
};

const currentView = (state: FortBattlesState): BattleView | null =>
  currentWindow(state)?.view ?? null;

test("shows a battle while its window is open, and forgets it after", () => {
  expect(currentView(run(windows(UID), WAITING))?.stage).toBe("waiting");
  expect(run(windows(UID), WAITING, windows())).toEqual([]);
});

test("ignores an answer that arrives after its window was closed", () => {
  expect(run(windows(UID), windows(), WAITING)).toEqual([]);
});

test("only an answer that has the player's target changes it", () => {
  const players = { limits: LIMITS, players: [], type: "players", uid: UID };
  const targetAfter = (change: object): unknown =>
    currentView(
      run(windows(UID), WAITING, {
        ...players,
        ...change,
      } as FortBattlesChange)
    );
  expect(targetAfter({})).toMatchObject({ ownTarget: 20 });
  expect(targetAfter({ ownTarget: null })).toMatchObject({ ownTarget: null });
});

test("new players keep the start and the fort", () => {
  const view = currentView(
    run(windows(UID), WAITING, {
      limits: LIMITS,
      players: [],
      type: "players",
      uid: UID,
    })
  );
  expect(view).toMatchObject({
    fort: { x: 100, y: 200 },
    players: [],
    startsAt: 1000,
  });
});

test("goes from waiting to the live battle, whichever message comes first", () => {
  const started: FortBattlesChange = { type: "started", uid: UID };
  const live: FortBattlesChange = { battle: BATTLE, type: "live" };
  expect(currentView(run(windows(UID), WAITING, started))?.stage).toBe(
    "connecting"
  );
  expect(currentView(run(windows(UID), started, live))?.stage).toBe("live");
  expect(currentView(run(windows(UID), live, started))?.stage).toBe("live");
});

test("a live battle goes to its own fort's last window", () => {
  const state = run(windows(UID, "fortbattle-m12", "fortbattle-3"), {
    battle: BATTLE,
    type: "live",
  });
  expect(state.map(({ view }) => view?.stage)).toEqual([
    undefined,
    "live",
    undefined,
  ]);
});

test("results cover the battle until their window is closed", () => {
  const results: FortBattlesChange = {
    results: { outcome: "FLAGLOST", players: [] },
    type: "results",
  };
  const open = run(windows(UID), WAITING, windows(UID, "cemetery"), results);
  expect(currentView(open)?.stage).toBe("results");
  expect(currentView(updateFortBattles(open, windows(UID)))?.stage).toBe(
    "waiting"
  );
  expect(
    currentView(updateFortBattles(open, { type: "results-list" }))?.stage
  ).toBe("waiting");
});

test("forgets the saved battle once recording is turned off", () => {
  const live = run(
    windows(UID),
    { battle: BATTLE, type: "live" },
    { fortId: 12, savedId: "saved-1", type: "saved" },
    { battle: { ...BATTLE, round: 2 }, type: "live" },
    { fortId: 12, savedId: undefined, type: "saved" }
  );
  const view = currentView(live);
  expect(view).toMatchObject({ battle: { round: 2 }, stage: "live" });
  // `null` would say that the disk is full.
  expect(view?.stage === "live" ? view.savedId : null).toBeUndefined();
});

test("keeps the latest round and where all of them are, also with the results", () => {
  const map = { cells: ["a", "b"], height: 1, labels: { a: "N1" }, width: 2 };
  const live = run(
    windows(UID),
    { fortId: 12, map, type: "fort-map" },
    { battle: BATTLE, type: "live" },
    { fortId: 12, savedId: "saved-1", type: "saved" },
    { battle: { ...BATTLE, round: 2 }, type: "live" }
  );
  expect(currentView(live)).toMatchObject({
    battle: { round: 2 },
    savedId: "saved-1",
  });

  let state = updateFortBattles(live, windows(UID, "cemetery"));
  state = updateFortBattles(state, {
    fortId: 12,
    results: { outcome: "FLAGLOST", players: [] },
    type: "finished",
  });
  expect(currentWindow(state)).toMatchObject({
    map,
    view: { savedId: "saved-1", stage: "results" },
  });

  // Another battle from the cemetery's list has nothing to do with the saved one.
  const other = currentWindow(
    updateFortBattles(state, {
      results: { outcome: null, players: [] },
      type: "results",
    })
  );
  expect(other?.map).toBeUndefined();
  expect(other?.view).toEqual({
    results: { outcome: null, players: [] },
    stage: "results",
  });
});

test("shows a past battle with its own map and log", () => {
  const map = { cells: ["a", "b"], height: 1, labels: {}, width: 2 };
  const state = run(windows("cemetery"), {
    map,
    past: PAST,
    results: { outcome: null, players: [] },
    savedId: "saved-1",
    type: "results",
  });
  expect(currentWindow(state)).toMatchObject({
    map,
    view: { past: PAST, savedId: "saved-1" },
  });
});

test("a battle that just ended is the recorded one, or can be saved from its log", () => {
  const finished: FortBattlesChange = {
    fortId: 12,
    past: PAST,
    results: { outcome: null, players: [] },
    type: "finished",
  };
  const live: FortBattlesChange = { battle: BATTLE, type: "live" };
  const saved: FortBattlesChange = {
    fortId: 12,
    savedId: "saved-1",
    type: "saved",
  };
  const both = windows(UID, "cemetery");
  expect(currentView(run(both, live, saved, finished))).toMatchObject({
    savedId: "saved-1",
  });
  expect(currentView(run(both, live, finished))).toMatchObject({
    savedId: PAST.id,
  });
});

test("a battle that was saved after its window was closed doesn't come back", () => {
  const saved: FortBattlesChange = {
    fortId: 12,
    savedId: "saved-1",
    type: "saved",
  };
  expect(run(windows(UID), windows(), saved)).toEqual([]);
  expect(currentView(run(windows(UID), WAITING, saved))?.stage).toBe("waiting");
});

test("shows nothing for a fort without a battle", () => {
  expect(
    currentView(run(windows(UID), WAITING, { type: "none", uid: UID }))
  ).toBeNull();
});

test("keeps a fort's grid from before the battle until its window is closed", () => {
  const map = { cells: ["a", "b"], height: 1, labels: { a: "N1" }, width: 2 };
  const uid = "fortbattle-3";
  const state = run(
    windows(UID, uid),
    { fortId: 12, map, type: "fort-map" },
    WAITING,
    { type: "started", uid: UID },
    { battle: BATTLE, type: "live" },
    windows(uid, UID)
  );
  expect(currentWindow(state)).toMatchObject({ map, view: { stage: "live" } });
  expect(state.find((open) => open.uid === uid)?.map).toBeUndefined();
  expect(
    run(windows(UID), windows(), { fortId: 12, map, type: "fort-map" })
  ).toEqual([]);
});
