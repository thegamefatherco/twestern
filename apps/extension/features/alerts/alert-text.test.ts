import { expect, test } from "bun:test";

import { textOf } from "./alert-text.ts";

const MINUTE = 60_000;
const BATTLE = { fortId: 12, name: null, side: null, startsAt: 100 * MINUTE };

test("a late reminder says how much time is really left", () => {
  const late = {
    battle: BATTLE,
    key: "a",
    kind: "fort-battle-starts",
    now: BATTLE.startsAt - 7 * MINUTE,
  } as const;
  expect(textOf(late).title).toBe("Fort battle starts in 7 min");
  expect(textOf({ ...late, now: BATTLE.startsAt - 1 }).title).toBe(
    "Fort battle starts in 1 min"
  );
  expect(textOf(late).message).toStartWith("Fort 12: ");
});
