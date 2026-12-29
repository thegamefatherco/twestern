import { describe, expect, test } from "bun:test";

import { finishedPlans, openPlans, plansFor, withPlan } from "./plans.ts";

const ABOUT = { hasStarted: true, uid: "fortbattle-12" };
const BEN = { at: 1, cell: 30, playerId: 2 };
const CLEO = { at: 2, cell: 31, playerId: 3 };
const STORED = { ...ABOUT, plans: [BEN, CLEO] };

describe("withPlan", () => {
  test("a new plan replaces the player's old one", () => {
    const plan = { at: 3, cell: 40, playerId: 2 };
    expect(withPlan(STORED, ABOUT, plan).plans).toEqual([CLEO, plan]);
  });

  test("takes a plan back", () => {
    expect(
      withPlan(STORED, ABOUT, { at: 3, cell: null, playerId: 2 }).plans
    ).toEqual([CLEO]);
  });

  test("starts over for another battle, or once it has begun", () => {
    const plan = { at: 3, cell: 40, playerId: 2 };
    for (const about of [
      { ...ABOUT, uid: "fortbattle-13" },
      { ...ABOUT, hasStarted: false },
    ]) {
      expect(withPlan(STORED, about, plan)).toEqual({
        ...about,
        plans: [plan],
      });
      expect(plansFor(STORED, about)).toEqual([]);
    }
  });
});

test("a plan that was reached doesn't come back when the player goes on", () => {
  const { plans } = STORED;
  const player = { cell: BEN.cell, health: 900, id: 2 };
  const reached = finishedPlans(plans, [player], []);
  expect(openPlans(plans, reached)).toEqual([CLEO]);
  const later = finishedPlans(plans, [{ ...player, cell: 50 }], reached);
  expect(openPlans(plans, later)).toEqual([CLEO]);
  // The same place can be planned again.
  expect(openPlans([{ ...BEN, at: 9 }], later)).toHaveLength(1);
});

test("nobody has to go anywhere after passing out", () => {
  const down = { cell: 5, health: 0, id: 3 };
  const finished = finishedPlans(STORED.plans, [down], []);
  expect(openPlans(STORED.plans, finished)).toEqual([BEN]);
});
