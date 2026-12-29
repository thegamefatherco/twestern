import { describe, expect, test } from "bun:test";

import { MEMBER } from "./sample.ts";
import { nextMoveTexts, statusText } from "./team-text.ts";

const MAP = {
  cells: ["a", "b", "b", "c"],
  height: 1,
  labels: { a: "N1", b: "N2" },
  width: 4,
};

describe("nextMoveTexts", () => {
  test("says where a player goes, and who else goes there", () => {
    const moves = [
      { from: 0, playerId: 1, to: 1 },
      { from: 2, playerId: 2, to: 1 },
    ];
    const team = { moves, plans: [] };
    expect(nextMoveTexts(MAP, team, 1)).toEqual([
      "Next move: N1 → N2. 1 other goes to the same cell",
    ]);
    expect(nextMoveTexts(MAP, team, 3)).toEqual([]);
  });

  test("says what the leader wants, also without a start", () => {
    const plan = { leaderId: 9, playerId: 1 };
    const textsOf = (from: number | null, to: number) =>
      nextMoveTexts(MAP, { moves: [], plans: [{ ...plan, from, to }] }, 1);
    expect(textsOf(1, 2)).toEqual(["Leader's plan: within N2"]);
    expect(textsOf(null, 0)).toEqual(["Leader's plan: to N1"]);
    expect(textsOf(0, 3)).toEqual([
      "Leader's plan: to a sector without a name",
    ]);
  });
});

test("says how the team stands", () => {
  const connected = { problem: null, status: "connected" } as const;
  expect(statusText({ ...connected, teammates: {} })).toBe(
    "Connected. Nobody else is here yet."
  );
  expect(statusText({ ...connected, teammates: { a: MEMBER, b: null } })).toBe(
    "Connected with 2 teammates."
  );
  expect(
    statusText({ problem: "full", status: "lost", teammates: {} })
  ).toStartWith("The team is full");
});
