import { expect, test } from "bun:test";

import { sampleBuild, sampleItem } from "@western/inventory/sample";
import { SAMPLE_PLAYER } from "@western/player/sample";

import { pageMessageSchema } from "./messages.ts";

const TASK = {
  endsAt: 1,
  iconUrl: "https://example.com/walk.png",
  queueId: 1,
  startsAt: 0,
  title: "Walk",
  travelTime: 0,
  type: "walk",
};

const BATTLE = {
  countedFromRound: 1,
  flagRounds: 0,
  fortId: 12,
  maxFlagRounds: 5,
  nextRoundAt: 1,
  ownSide: null,
  players: [],
  round: 1,
  shots: [{ damage: null, shooterId: 1, targetId: 2 }],
};

const ORDER = { fortId: 12, isLeader: false, playerId: 1, target: null };

const GEAR = {
  build: sampleBuild(),
  gear: { owned: [{ id: 1, upgrade: 2 }], worn: [] },
  source: "western",
  type: "gear",
};

const CATALOG = {
  catalog: { items: [sampleItem({ id: 1, slot: "head" })], sets: [] },
  source: "western",
  type: "item-catalog",
};

const OFFER = {
  iconUrl: "https://example.com/a.png",
  id: 7,
  left: null,
  name: "Tonic",
  prices: { bonds: 5 },
};

const RUN = {
  amount: 3,
  batchSize: 10,
  bought: 1,
  currency: "bonds",
  itemId: 7,
  message: null,
  nextAt: 1,
  outcome: null,
};

test("accepts the extension's own messages", () => {
  const call = { method: "POST", response: "{}", status: 200, window: "task" };
  for (const message of [
    { player: SAMPLE_PLAYER, source: "western", type: "player" },
    { call, source: "western", type: "game-call" },
    { source: "western", tasks: [TASK], type: "tasks" },
    {
      source: "western",
      type: "fort-battle-windows",
      windows: ["fortbattle-12", "fortbattle-m12", "cemetery"],
    },
    { battle: BATTLE, source: "western", type: "fort-battle-live" },
    { order: ORDER, source: "western", type: "fort-battle-order" },
    { source: "western", type: "fort-battle-alive" },
    {
      fortId: 12,
      results: "{}",
      source: "western",
      type: "fort-battle-finished",
    },
    // Without a grid that can be read, there are still the results.
    {
      map: { cells: [], height: 1, labels: {}, width: 1 },
      response: "{}",
      source: "western",
      type: "fort-battle-past",
    },
    {
      battles: [
        { fortId: 12, name: "Alamo", side: "attack", startsAt: 1 },
        { fortId: 13, name: null, side: null, startsAt: 1 },
      ],
      source: "western",
      type: "upcoming-battles",
    },
    { fortId: 12, source: "western", type: "upcoming-battle-ended" },
    { items: null, source: "western", type: "shop-items" },
    { items: [OFFER], source: "western", type: "shop-items" },
    // The item is still for sale without its icon.
    {
      items: [{ ...OFFER, iconUrl: "/images/a.png" }],
      source: "western",
      type: "shop-items",
    },
    { run: null, source: "western", type: "shop-run" },
    { run: RUN, source: "western", type: "shop-run" },
    GEAR,
    CATALOG,
  ]) {
    expect(pageMessageSchema.safeParse(message).success).toBe(true);
  }
});

test("rejects forged or malformed messages", () => {
  for (const message of [
    null,
    "player",
    { player: SAMPLE_PLAYER, source: "someone-else", type: "player" },
    { player: { name: "Half a player" }, source: "western", type: "player" },
    {
      source: "western",
      tasks: [{ ...TASK, iconUrl: "http://example.com/walk.png" }],
      type: "tasks",
    },
    { source: "western", type: "fort-battle-windows", windows: ["character"] },
    { ...GEAR, gear: { owned: [1], worn: [] } },
    {
      ...CATALOG,
      catalog: {
        items: [
          { ...CATALOG.catalog.items[0], iconUrl: "http://example.com/a.png" },
        ],
        sets: [],
      },
    },
    {
      battle: { ...BATTLE, round: "1" },
      source: "western",
      type: "fort-battle-live",
    },
    { map: null, source: "western", type: "fort-battle-past" },
    {
      order: { ...ORDER, target: -1 },
      source: "western",
      type: "fort-battle-order",
    },
    {
      battles: [{ fortId: 12, name: "", side: null, startsAt: 1 }],
      source: "western",
      type: "upcoming-battles",
    },
    { fortId: "12", source: "western", type: "upcoming-battle-ended" },
    {
      items: [{ ...OFFER, prices: { bonds: "5" } }],
      source: "western",
      type: "shop-items",
    },
    {
      run: { ...RUN, currency: "nuggets" },
      source: "western",
      type: "shop-run",
    },
    { source: "western", type: "unknown" },
  ]) {
    expect(pageMessageSchema.safeParse(message).success).toBe(false);
  }
});
