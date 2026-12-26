import { expect, test } from "bun:test";

import { canWear } from "./can-wear.ts";
import { sampleBuild, sampleItem } from "./sample.ts";

const itemWith = (fields: Partial<Parameters<typeof sampleItem>[0]>) =>
  sampleItem({ id: 1, slot: "head", ...fields });

test("checks the level, less the character's reductions", () => {
  const item = itemWith({ level: 105 });
  expect(canWear(item, sampleBuild())).toBe(false);
  expect(
    canWear(item, sampleBuild({ levelReductions: { all: 3, head: 2 } }))
  ).toBe(true);
  expect(
    canWear(item, sampleBuild({ levelReductions: { all: 3, body: 2 } }))
  ).toBe(false);
});

test("checks the class, the sex and the duel level", () => {
  expect(canWear(itemWith({ characterClass: "soldier" }), sampleBuild())).toBe(
    true
  );
  expect(canWear(itemWith({ characterClass: "worker" }), sampleBuild())).toBe(
    false
  );
  expect(canWear(itemWith({ sex: "female" }), sampleBuild())).toBe(true);
  expect(canWear(itemWith({ sex: "male" }), sampleBuild())).toBe(false);
  expect(canWear(itemWith({ duelLevel: 101 }), sampleBuild())).toBe(false);
});

test("a greenhorn can't wear items for one sex", () => {
  expect(
    canWear(
      itemWith({ sex: "female" }),
      sampleBuild({ characterClass: "greenhorn" })
    )
  ).toBe(false);
});
