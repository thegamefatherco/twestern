import { expect, test } from "bun:test";

import { actionRowsOf, searchTextOf } from "./action-rows.ts";
import type { RoundAction } from "./round-actions.ts";
import type { NamedPlayer } from "./round-text.ts";

const ADA = { name: "Ada", side: "attack" } as const;
const BO = { name: "Bo", side: "defense" } as const;
const CONTEXT = {
  map: {
    cells: [..."ab"],
    height: 1,
    labels: { a: "N1", b: "N2" },
    width: 2,
  },
  names: new Map<number, NamedPlayer>([
    [1, ADA],
    [2, BO],
  ]),
};
const shot = (damage: number | null, isKnockout = false): RoundAction => ({
  damage,
  isKnockout,
  shooterId: 1,
  targetId: 2,
  type: "shot",
});
const MOVE: RoundAction = {
  move: { from: 0, playerId: 2, side: "defense", to: 1 },
  type: "move",
};

test("numbers the actions in their order and says what came of them", () => {
  const rows = actionRowsOf(
    [shot(80), shot(null), shot(250, true), MOVE],
    CONTEXT
  );
  expect(
    rows.map(({ damage, kind, number }) => [number, kind, damage])
  ).toEqual([
    [1, "hit", 80],
    [2, "miss", null],
    [3, "knockout", 250],
    [4, "move", null],
  ]);
  expect(rows[0]).toMatchObject({ actor: ADA, places: null, target: BO });
  expect(rows[3]).toMatchObject({ actor: BO, places: "N1 → N2", target: null });
});

test("a search finds both the shooter and the target", () => {
  const [hit, move] = actionRowsOf([shot(80), MOVE], CONTEXT).map(searchTextOf);
  expect(hit).toBe("Ada Bo");
  expect(move).toBe("Bo");
});

test("keeps the row of a player nobody knows", () => {
  const [row] = actionRowsOf([shot(80)], { ...CONTEXT, names: new Map() });
  expect(row).toMatchObject({ actor: null, damage: 80, target: null });
});
