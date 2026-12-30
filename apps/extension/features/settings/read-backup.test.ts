import { expect, test } from "bun:test";

import { MAX_LIBRARY_LENGTH } from "../alerts/sound-file.ts";
import { DEFAULT_PACING } from "../shop/pacing.ts";
import { backupFileName, toBackupText } from "./backup-file.ts";
import type { BackupData } from "./backup-file.ts";
import { parseBackup } from "./read-backup.ts";

const SERVER = "ro16.the-west.ro";
const DATA: BackupData = {
  alertOptions: { isPaused: true, volume: 35 },
  alertRules: {
    [SERVER]: [
      { id: "a", isOn: true, kind: "empty-queue", soundId: "bell" },
      { id: "b", isOn: false, kind: "cash-reaches", value: 50_000 },
      { id: "c", isOn: true, kind: "fort-battle-starts", value: 60 },
    ],
  },
  alertSounds: {
    bell: { dataUrl: "data:audio/wav;base64,AAAA", name: "bell.wav" },
  },
  blockFaro: false,
  finderChoices: {
    [SERVER]: {
      goal: "fort",
      role: "tank",
      side: "defense",
      source: "all",
      stats: [],
    },
  },
  fortBattleLayout: { mapShare: 41.5, view: "map" },
  fortHeatOptions: {
    isOn: true,
    measure: "dealt",
    range: "battle",
    side: null,
  },
  fortMapOptions: { hasGrid: false, hasLabels: true, hasMoves: true },
  recordBattles: false,
  relayUrl: "wss://example.com/relay",
  shopPacing: DEFAULT_PACING,
};

const textOf = (data: unknown): string =>
  toBackupText(data as BackupData, 1000);

const sound = (dataUrl: string) => ({ x: { dataUrl, name: "x" } });

const NOT_A_BACKUP = {
  problem: expect.stringContaining("doesn't have settings"),
};

test("reads back all that was saved", () => {
  expect(parseBackup(textOf(DATA))).toEqual({ data: DATA });
  expect(parseBackup(textOf({ ...DATA, relayUrl: null }))).toEqual({
    data: { ...DATA, relayUrl: null },
  });
});

test("leaves out what isn't in the file, and what isn't ours", () => {
  expect(
    parseBackup(textOf({ blockFaro: true, teamCodes: { [SERVER]: "X" } }))
  ).toEqual({ data: { blockFaro: true } });
});

test("refuses other files", () => {
  for (const text of ["", "[]", "null", '{"format":"western-fort-battle"}']) {
    expect(parseBackup(text)).toEqual(NOT_A_BACKUP);
  }
});

test("asks to update for a newer file", () => {
  const newer = { ...JSON.parse(textOf(DATA)), version: 2 };
  expect(parseBackup(JSON.stringify(newer))).toEqual({
    problem: expect.stringContaining("Update Western"),
  });
});

test("refuses the whole file when a part of it is wrong", () => {
  const rule = { id: "a", isOn: true, kind: "energy-below", value: 10 };
  const wrong: Partial<Record<keyof BackupData, unknown>>[] = [
    { alertOptions: { isPaused: false, volume: 101 } },
    { alertRules: { "example.com": [] } },
    { alertRules: { "ro16.the-west.ro/x?": [] } },
    { alertRules: { [SERVER]: [{ ...rule, value: 101 }] } },
    { alertRules: { [SERVER]: [{ ...rule, kind: "unknown" }] } },
    { alertRules: { [SERVER]: [{ id: "a", isOn: true, kind: "level" }] } },
    { alertRules: { [SERVER]: [rule, rule] } },
    { alertSounds: sound("https://example.com/sound.mp3") },
    { alertSounds: sound(`data:${"a".repeat(MAX_LIBRARY_LENGTH)}`) },
    { relayUrl: "ws://example.com/relay" },
    { shopPacing: { ...DEFAULT_PACING, itemPause: { max: 2, min: 1 } } },
  ];
  for (const part of wrong) {
    expect(parseBackup(textOf({ ...DATA, ...part }))).toEqual(NOT_A_BACKUP);
  }
});

test("names the file after the day", () => {
  const day = new Date(2026, 0, 5, 23, 59).getTime();
  expect(backupFileName(day)).toBe("western-settings-2026-01-05.json");
});
