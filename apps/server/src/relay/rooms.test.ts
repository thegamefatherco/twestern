import { describe, expect, test } from "bun:test";

import { MAX_ROOM_MEMBERS } from "@western/relay/limits";

import { NO_ROOMS, joinRoom, leaveRoom, publishBox } from "./rooms";
import type { Rooms } from "./rooms";

const ROOM = "room";

const roomsWith = (...members: string[]): Rooms => {
  let rooms = NO_ROOMS;
  for (const member of members) {
    rooms = joinRoom(rooms, ROOM, member)?.rooms ?? rooms;
  }
  return rooms;
};

describe("joinRoom", () => {
  test("whoever comes later gets what the others sent last", () => {
    let { rooms } = publishBox(roomsWith("a", "b"), ROOM, "a", "old");
    ({ rooms } = publishBox(rooms, ROOM, "a", "new"));
    expect(joinRoom(rooms, ROOM, "c")?.deliveries).toEqual([
      {
        message: {
          members: [
            { box: "new", member: "a" },
            { box: null, member: "b" },
          ],
          type: "welcome",
        },
        to: ["c"],
      },
      { message: { member: "c", type: "joined" }, to: ["a", "b"] },
    ]);
  });

  test("other rooms don't hear of it", () => {
    const update = joinRoom(roomsWith("a"), "other", "b");
    expect(update?.deliveries.flatMap(({ to }) => to)).toEqual(["b"]);
  });

  test("a full room takes nobody", () => {
    const members = Array.from({ length: MAX_ROOM_MEMBERS }, (_, index) =>
      String(index)
    );
    expect(joinRoom(roomsWith(...members), ROOM, "one more")).toBeNull();
  });
});

describe("publishBox", () => {
  test("goes to everyone else in the room", () => {
    const { deliveries } = publishBox(roomsWith("a", "b", "c"), ROOM, "b", "x");
    expect(deliveries).toEqual([
      { message: { box: "x", member: "b", type: "box" }, to: ["a", "c"] },
    ]);
  });

  test("does nothing for someone who isn't in the room", () => {
    const rooms = roomsWith("a");
    expect(publishBox(rooms, ROOM, "z", "x")).toEqual({
      deliveries: [],
      rooms,
    });
  });
});

describe("leaveRoom", () => {
  test("tells the others and forgets the box", () => {
    const { rooms } = publishBox(roomsWith("a", "b"), ROOM, "a", "x");
    const update = leaveRoom(rooms, ROOM, "a");
    expect(update.deliveries).toEqual([
      { message: { member: "a", type: "left" }, to: ["b"] },
    ]);
    expect([...(update.rooms.get(ROOM) ?? [])]).toEqual([["b", null]]);
  });

  test("the last one takes the room with them", () => {
    expect(leaveRoom(roomsWith("a"), ROOM, "a").rooms.size).toBe(0);
  });
});
