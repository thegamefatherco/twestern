import { expect, test } from "bun:test";

import { SAMPLE_PLAYER } from "@western/player/sample";

import { DEFAULT_ALERT_OPTIONS, rulesToCheck } from "./options.ts";
import type { AlertRule } from "./rules.ts";
import { EMPTY_ALERT_STATE, updateAlerts } from "./update-alerts.ts";

const RULES: AlertRule[] = [
  { id: "cash", isOn: true, kind: "cash-reaches", value: 1 },
  { id: "level", isOn: true, kind: "level-up" },
];
const PAUSED = { ...DEFAULT_ALERT_OPTIONS, isPaused: true };

test("a world without alerts has none to check", () => {
  expect(rulesToCheck(DEFAULT_ALERT_OPTIONS)).toEqual([]);
});

test("a pause is silent, and what is still true is reported after it", () => {
  let state = EMPTY_ALERT_STATE;
  const check = (options: typeof PAUSED, level: number): string[] => {
    const update = updateAlerts(state, rulesToCheck(options, RULES), {
      player: { ...SAMPLE_PLAYER, cash: 100, level },
      type: "player",
    });
    ({ state } = update);
    return update.alerts.map(({ key }) => key);
  };
  expect(check(DEFAULT_ALERT_OPTIONS, 10)).toEqual(["cash"]);
  expect(check(PAUSED, 11)).toEqual([]);
  // Not the level: that was a moment, and it is over.
  expect(check(DEFAULT_ALERT_OPTIONS, 11)).toEqual(["cash"]);
  expect(check(DEFAULT_ALERT_OPTIONS, 11)).toEqual([]);
});
