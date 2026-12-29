import { expect, test } from "bun:test";

import {
  ALERT_KINDS,
  describeRule,
  EVENT_ALERTS,
  parseValue,
  VALUE_ALERTS,
} from "./rules.ts";

test("the menu offers every kind of alert once", () => {
  expect<string[]>(ALERT_KINDS.toSorted()).toEqual(
    [...Object.keys(EVENT_ALERTS), ...Object.keys(VALUE_ALERTS)].toSorted()
  );
});

test("reads whole numbers within the kind's range", () => {
  expect(parseValue("health-below", "100")).toBe(100);
  expect(parseValue("cash-reaches", "250000")).toBe(250_000);
  for (const text of ["", "0", "-5", "1.5", "101", "abc"]) {
    expect(parseValue("health-below", text)).toBeNull();
  }
});

test("describes an alert with its value", () => {
  const base = { id: "a", isOn: true };
  expect(describeRule({ ...base, kind: "cash-reaches", value: 1000 })).toBe(
    "Cash reaches $1,000"
  );
  expect(describeRule({ ...base, kind: "energy-below", value: 5 })).toBe(
    "Energy is below 5%"
  );
  expect(describeRule({ ...base, kind: "fort-battle-starts", value: 60 })).toBe(
    "Fort battle starts in 60 min"
  );
  expect(describeRule({ ...base, kind: "level-up" })).toBe("Level up");
});
