import { describe, expect, test } from "bun:test";

import { createTeamCode, parseTeamCode } from "./code.ts";

const CODE = "7Q2M-K0XD-94TB-HW1E";

test("a new code can be read again, and is another one each time", () => {
  const code = createTeamCode();
  expect(code).toMatch(/^(?:[\dA-Z]{4}-){3}[\dA-Z]{4}$/u);
  expect(parseTeamCode(code)).toBe(code);
  expect(createTeamCode()).not.toBe(code);
});

describe("parseTeamCode", () => {
  test.each([
    ["lower case", "7q2m-k0xd-94tb-hw1e"],
    ["no dashes", "7Q2MK0XD94TBHW1E"],
    ["spaces around and in it", "  7Q2M K0XD 94TB HW1E\n"],
    ["letters that look like numbers", "7Q2M-KOXD-94TB-HWLE"],
  ])("takes a code with %s", (_name, text) => {
    expect(parseTeamCode(text)).toBe(CODE);
  });

  test.each([
    ["nothing", ""],
    ["one that is too short", "7Q2M-K0XD-94TB"],
    ["one that is too long", `${CODE}-AAAA`],
    ["other characters", "7Q2M-K0XD-94TB-HW1U"],
  ])("doesn't take %s", (_name, text) => {
    expect(parseTeamCode(text)).toBeNull();
  });
});
