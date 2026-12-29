import { expect, test } from "bun:test";

import type { ChatRoom } from "@western/types/parent/window.d";

import { readRooms } from "./read-rooms.ts";

/** The computer's clock is 5 seconds ahead of the server's. */
const CLOCK = { now: 105_000, serverTime: 100 };

const ROOM: ChatRoom = {
  battleData: { defense: true, isFinished: false, start: 200_000 },
  fortId: "12",
  room: "fortbattle",
  title: "Alamo",
};

const read = (...rooms: ChatRoom[]) => readRooms(rooms, CLOCK, (html) => html);

test("reads a battle, with its start on the computer's clock", () => {
  expect(read(ROOM)).toEqual([
    { fortId: 12, name: "Alamo", side: "defense", startsAt: 205_000 },
  ]);
});

test("leaves the name and the side open when the room doesn't have them", () => {
  const [battle] = read({
    ...ROOM,
    battleData: { start: 200_000 },
    title: undefined,
  });
  expect(battle).toMatchObject({ name: null, side: null });
});

test("skips other rooms, and battles that started, ended or can't be read", () => {
  expect(
    read(
      { room: "town", title: "Town" },
      { ...ROOM, room: "maneuver" },
      { ...ROOM, battleData: undefined },
      { ...ROOM, battleData: { isFinished: true, start: 200_000 } },
      { ...ROOM, battleData: { start: 100_000 } },
      { ...ROOM, battleData: { start: Number.NaN } },
      { ...ROOM, fortId: undefined }
    )
  ).toEqual([]);
});
