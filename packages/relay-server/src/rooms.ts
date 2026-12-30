import { MAX_ROOM_MEMBERS } from "@western/relay/limits";
import type { ServerMessage } from "@western/relay/protocol";

/** The members of a room with the last box of each; `null` until they send one. */
type Room = ReadonlyMap<string, string | null>;

/** All rooms by their id. A room is gone once its last member leaves. */
export type Rooms = ReadonlyMap<string, Room>;

/** A message with the members who get it. */
export interface Delivery {
  message: ServerMessage;
  to: readonly string[];
}

export interface RoomsUpdate {
  deliveries: readonly Delivery[];
  rooms: Rooms;
}

export const NO_ROOMS: Rooms = new Map();

/** How many are in all rooms together. */
export const countMembers = (rooms: Rooms): number => {
  let members = 0;
  for (const room of rooms.values()) {
    members += room.size;
  }
  return members;
};

const withRoom = (rooms: Rooms, id: string, room: Room): Rooms => {
  const next = new Map(rooms);
  if (room.size === 0) {
    next.delete(id);
  } else {
    next.set(id, room);
  }
  return next;
};

const othersIn = (room: Room, member: string): string[] =>
  [...room.keys()].filter((other) => other !== member);

/** Adds a member, who gets what the others sent last; `null` when the room is full. */
export const joinRoom = (
  rooms: Rooms,
  id: string,
  member: string
): RoomsUpdate | null => {
  const room: Room = rooms.get(id) ?? new Map();
  if (room.size >= MAX_ROOM_MEMBERS) {
    return null;
  }
  return {
    deliveries: [
      {
        message: {
          members: [...room].map(([other, box]) => ({ box, member: other })),
          type: "welcome",
        },
        to: [member],
      },
      { message: { member, type: "joined" }, to: [...room.keys()] },
    ],
    rooms: withRoom(rooms, id, new Map([...room, [member, null]])),
  };
};

/** Passes a member's box on, and keeps it for those who join later. */
export const publishBox = (
  rooms: Rooms,
  id: string,
  member: string,
  box: string
): RoomsUpdate => {
  const room = rooms.get(id);
  if (!room?.has(member)) {
    return { deliveries: [], rooms };
  }
  return {
    deliveries: [
      { message: { box, member, type: "box" }, to: othersIn(room, member) },
    ],
    rooms: withRoom(rooms, id, new Map([...room, [member, box]])),
  };
};

/** Forgets a member with everything they sent. */
export const leaveRoom = (
  rooms: Rooms,
  id: string,
  member: string
): RoomsUpdate => {
  const room = rooms.get(id);
  if (!room?.has(member)) {
    return { deliveries: [], rooms };
  }
  const left = new Map(room);
  left.delete(member);
  return {
    deliveries: [{ message: { member, type: "left" }, to: [...left.keys()] }],
    rooms: withRoom(rooms, id, left),
  };
};
