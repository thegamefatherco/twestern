import { expect, test } from "bun:test";

import { battleWindowUid, fortIdOf, isFortBattleWindow } from "./window-uid.ts";

test("finds the fort in the ids the game gives its windows", () => {
  expect(fortIdOf(battleWindowUid(12, false))).toBe(12);
  expect(fortIdOf(battleWindowUid(12, true))).toBe(12);
  expect(fortIdOf("cemetery")).toBeNull();
});

test("only follows fort battle windows", () => {
  expect(isFortBattleWindow("cemetery")).toBe(true);
  expect(isFortBattleWindow("fortbattle-12")).toBe(true);
  expect(isFortBattleWindow("fort-12")).toBe(false);
  expect(isFortBattleWindow("character")).toBe(false);
});
