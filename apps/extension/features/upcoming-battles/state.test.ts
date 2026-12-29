import { expect, test } from "bun:test";

import type { AlertRule } from "../alerts/rules.ts";
import { nextWake, shownStartOf, updateBattles } from "./state.ts";
import type { UpcomingBattle } from "./state.ts";

const MINUTE = 60_000;
const START = 100 * MINUTE;

const battle = (change: Partial<UpcomingBattle> = {}): UpcomingBattle => ({
  fortId: 12,
  name: "Alamo",
  side: "attack",
  startsAt: START,
  ...change,
});

const reminder = (value: number, isOn = true): AlertRule => ({
  id: String(value),
  isOn,
  kind: "fort-battle-starts",
  value,
});

const seen = (...battles: UpcomingBattle[]) =>
  ({ battles, type: "seen" }) as const;

test("a battle is new only once, whichever source has it first", () => {
  const fromWindow = battle({ name: null });
  const first = updateBattles([], seen(fromWindow), 0);
  expect(first.added).toEqual([fromWindow]);
  // The chat has the name, and a start that is a second off.
  const second = updateBattles(
    first.state,
    seen(battle({ side: null, startsAt: START + 1000 })),
    0
  );
  expect(second).toEqual({ added: [], state: [battle()] });
});

test("a battle that is moved counts as new", () => {
  const moved = battle({ startsAt: START + 2 * MINUTE });
  expect(updateBattles([battle()], seen(moved), 0)).toEqual({
    added: [moved],
    state: [moved],
  });
});

test("battles are listed by start, and dropped once they start", () => {
  const later = battle({ fortId: 1, startsAt: START + MINUTE });
  const { state } = updateBattles([later], seen(battle()), 0);
  expect(state).toEqual([battle(), later]);
  expect(updateBattles(state, { type: "time" }, START).state).toEqual([later]);
  expect(updateBattles([], seen(battle()), START)).toEqual({
    added: [],
    state: [],
  });
});

test("a battle that is over leaves the others", () => {
  const other = battle({ fortId: 13 });
  expect(
    updateBattles([battle(), other], { fortId: 12, type: "gone" }, 0)
  ).toEqual({ added: [], state: [other] });
});

test("wakes for the next reminder that is on, then for the start", () => {
  const rules = [reminder(60), reminder(10), reminder(30, false)];
  const wakeAt = (now: number) => nextWake([battle()], rules, now);
  expect(wakeAt(0)).toBe(START - 60 * MINUTE);
  expect(wakeAt(START - 60 * MINUTE)).toBe(START - 10 * MINUTE);
  expect(wakeAt(START - 10 * MINUTE)).toBe(START);
  expect(nextWake([], rules, 0)).toBeNull();
});

test("shows the start on the whole minute", () => {
  expect(shownStartOf(battle({ startsAt: START - 900 }))).toBe(START);
  expect(shownStartOf(battle({ startsAt: START + 900 }))).toBe(START);
});
