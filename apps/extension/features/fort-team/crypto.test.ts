import { expect, test } from "bun:test";

import { MAX_BOX_LENGTH } from "@western/relay/limits";
import { clientMessageSchema } from "@western/relay/protocol";

import { deriveRoom, open, seal } from "./crypto.ts";
import type { TeamBattle } from "./crypto.ts";
import { MAX_PLANS } from "./member-state.ts";
import type { MemberState } from "./member-state.ts";

const BATTLE: TeamBattle = {
  code: "7Q2M-K0XD-94TB-HW1E",
  server: "ro16.the-west.ro",
  side: "attack",
  uid: "fortbattle-12",
};
const VALUE = { target: 20 };

test("teammates find each other, and can read what the others send", async () => {
  const [mine, theirs] = await Promise.all([
    deriveRoom(BATTLE),
    deriveRoom(BATTLE),
  ]);
  expect(mine.id).toBe(theirs.id);
  expect(await open(theirs, await seal(mine, VALUE))).toEqual(VALUE);
});

test.each([
  ["code", { code: "7Q2M-K0XD-94TB-HW1F" }],
  ["side", { side: "defense" }],
  ["world", { server: "ro15.the-west.ro" }],
  ["battle", { uid: "fortbattle-m12" }],
] satisfies [string, Partial<TeamBattle>][])(
  "another %s is another room with another key",
  async (_name, change) => {
    const room = await deriveRoom(BATTLE);
    const other = await deriveRoom({ ...BATTLE, ...change });
    expect(other.id).not.toBe(room.id);
    const box = await seal(room, VALUE);
    expect(open({ ...other, id: room.id }, box)).rejects.toThrow();
  }
);

test("the relay takes the room's id and the largest state", async () => {
  const room = await deriveRoom(BATTLE);
  const join = { room: room.id, type: "join" };
  expect(clientMessageSchema.safeParse(join).success).toBe(true);
  const state: MemberState = {
    at: Date.now(),
    hasStarted: false,
    isLeader: true,
    plans: Array.from({ length: MAX_PLANS }, (_, index) => ({
      at: Date.now(),
      cell: 1000 + index,
      playerId: 10_000_000 + index,
    })),
    playerId: 10_000_000,
    start: 1000,
    target: 1000,
    version: 1,
  };
  const box = await seal(room, state);
  expect(box.length).toBeLessThanOrEqual(MAX_BOX_LENGTH);
  expect(clientMessageSchema.safeParse({ box, type: "publish" }).success).toBe(
    true
  );
});

test("the same state never looks the same to the relay", async () => {
  const room = await deriveRoom(BATTLE);
  expect(await seal(room, VALUE)).not.toBe(await seal(room, VALUE));
});
