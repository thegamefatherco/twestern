import { expect, test } from "bun:test";

import type { GameCall } from "@western/proxy/game-call-schema";

import {
  readBattleCall,
  readFinishedBattle,
  readPastResults,
} from "./read-calls.ts";
import { RECRUIT_JSON, RESULT_PLAYER_JSON, WAITING_PLAYER } from "./sample.ts";

const NOW = 1_000_000;
const RULES = { maxAtt: "120", maxDef: "100" };
const LIMITS = { attack: 120, defense: 100 };

const callOf = (call: Partial<GameCall>, body: unknown): GameCall => ({
  method: "POST",
  request: "fort_id=12",
  response: JSON.stringify(body),
  status: 200,
  window: "fort_battlepage",
  ...call,
});

const WAITING_PAGE = {
  fortCoords: { x: 100, y: 200 },
  inProgress: false,
  isDefender: false,
  isWarDeclared: true,
  joined: true,
  playerlist: [RECRUIT_JSON],
  rules: RULES,
  startTime: 60,
};

test("reads a battle the player waits for", () => {
  expect(readBattleCall(callOf({ mode: "index" }, WAITING_PAGE), NOW)).toEqual({
    fort: { x: 100, y: 200 },
    limits: LIMITS,
    ownSide: "attack",
    ownTarget: null,
    players: [WAITING_PLAYER],
    startsAt: NOW + 60_000,
    type: "waiting",
    uid: "fortbattle-12",
  });
});

test("keeps a maneuver apart from a battle for the same fort", () => {
  expect(
    readBattleCall(callOf({ mode: "maneuver" }, WAITING_PAGE), NOW)
  ).toMatchObject({ uid: "fortbattle-m12" });
});

test("reads a battle the player can still join", () => {
  const body = {
    attackingTowns: [{}, {}],
    couldJoin: true,
    defendingTowns: [{}],
    isWarDeclared: true,
    rules: RULES,
    startTime: 60,
  };
  expect(readBattleCall(callOf({ mode: "index" }, body), NOW)).toEqual({
    limits: LIMITS,
    startsAt: NOW + 60_000,
    towns: { attack: 2, defense: 1 },
    type: "open",
    uid: "fortbattle-12",
  });
});

test("tells a running battle from a fort without one", () => {
  const running = { inProgress: true, isWarDeclared: true, joined: true };
  const none = { isWarDeclared: false };
  expect(readBattleCall(callOf({ mode: "index" }, running), NOW)).toEqual({
    type: "started",
    uid: "fortbattle-12",
  });
  expect(readBattleCall(callOf({ mode: "index" }, none), NOW)).toEqual({
    type: "none",
    uid: "fortbattle-12",
  });
});

test("reads the players the game asks for every minute", () => {
  const body = {
    playerlist: [{ ...RECRUIT_JSON, idx: -1, townname: null }],
    rules: RULES,
  };
  const reading = readBattleCall(callOf({ action: "updatechars" }, body), NOW);
  expect(reading).toEqual({
    limits: LIMITS,
    players: [{ ...WAITING_PLAYER, cell: null, town: null }],
    type: "players",
    uid: "fortbattle-12",
  });
});

test("takes the player's own position from the answer, not the older list", () => {
  const body = {
    playerId: 1,
    playerlist: [
      { ...RECRUIT_JSON, idx: -1 },
      { ...RECRUIT_JSON, idx: -1, player_id: 2 },
    ],
    rules: RULES,
    selfpos: 14,
  };
  expect(
    readBattleCall(callOf({ action: "updatechars" }, body), NOW)
  ).toMatchObject({ players: [{ cell: 14 }, { cell: null }] });
});

test("reads where the player goes first", () => {
  const page = { ...WAITING_PAGE, selfTarget: 20 };
  expect(readBattleCall(callOf({ mode: "index" }, page), NOW)).toMatchObject({
    ownTarget: 20,
  });
  const body = { playerlist: [], rules: RULES, selftarget: -1 };
  expect(
    readBattleCall(callOf({ action: "updatechars" }, body), NOW)
  ).toMatchObject({ ownTarget: null });
});

test("reads a past battle, with health never below zero", () => {
  const stats = {
    battle_outcome: "FLAGLOST",
    fort_id: 12,
    result: { attackerlist: [], defenderlist: [RESULT_PLAYER_JSON], log: [1] },
    result_date: 1000,
  };
  expect(readPastResults(JSON.stringify({ stats }))).toMatchObject({
    endedAt: 1_000_000,
    fortId: 12,
    // For whoever reads the log.
    result: { log: [1] },
    results: {
      outcome: "FLAGLOST",
      players: [{ endHealth: 0, side: "defense", town: null }],
    },
  });
});

test("leaves a past battle to its own message, but not the list of them", () => {
  const window = "fort_battleresultpage";
  expect(
    readBattleCall(callOf({ mode: "get_battle", window }, {}), NOW)
  ).toBeNull();
  expect(readBattleCall(callOf({ window }, {}), NOW)).toEqual({
    type: "results-list",
  });
});

test("reads the results sent when a battle ends", () => {
  const { results } = readFinishedBattle(
    JSON.stringify({
      attackerlist: [RESULT_PLAYER_JSON],
      defenderlist: [],
      outcome: "something new",
    })
  );
  expect(results.outcome).toBeNull();
  expect(results.players).toHaveLength(1);
});

test("ignores other requests", () => {
  expect(readBattleCall(callOf({ window: "job" }, {}), NOW)).toBeNull();
  expect(
    readBattleCall(callOf({ mode: "getPlayerDatasheet" }, {}), NOW)
  ).toBeNull();
  expect(
    readBattleCall(callOf({ mode: "index", request: undefined }, {}), NOW)
  ).toBeNull();
});

test("reports an answer with an unknown shape", () => {
  const { playerlist: _, ...body } = WAITING_PAGE;
  expect(() => readBattleCall(callOf({ mode: "index" }, body), NOW)).toThrow();
});
