import {
  JOIN_TIMEOUT_MS,
  MAX_CONNECTIONS,
  MAX_MESSAGE_BYTES,
  SILENCE_TIMEOUT_MS,
} from "@western/relay/limits";
import { clientMessageSchema, parseMessage } from "@western/relay/protocol";
import type { RelayProblem, ServerMessage } from "@western/relay/protocol";
import { upgradeWebSocket, websocket } from "hono/bun";
import type { WSContext } from "hono/ws";

import { newAllowance, spendMessage } from "./allowance";
import { NO_ROOMS, joinRoom, leaveRoom, publishBox } from "./rooms";
import type { RoomsUpdate } from "./rooms";

/**
 * Passes sealed boxes between the members of a fort team. Everything is in this process's memory:
 * with more than one process, members of the same team wouldn't find each other. Nothing is logged:
 * who is in a room with whom is the team's own business.
 */

const MS_PER_SECOND = 1000;
/** The code for closing a connection because of what the other side sent. */
const CLOSE_POLICY = 1008;

const sockets = new Map<string, WSContext>();
let rooms = NO_ROOMS;

const sendTo = (socket: WSContext, message: ServerMessage): void => {
  socket.send(JSON.stringify(message));
};

const refuse = (socket: WSContext, problem: RelayProblem): void => {
  sendTo(socket, { problem, type: "error" });
  socket.close(CLOSE_POLICY, problem);
};

const apply = (update: RoomsUpdate): void => {
  ({ rooms } = update);
  for (const { message, to } of update.deliveries) {
    for (const member of to) {
      const socket = sockets.get(member);
      if (socket !== undefined) {
        sendTo(socket, message);
      }
    }
  }
};

/** One connection, from its start to its end. */
export const relayRoute = upgradeWebSocket(() => {
  const member = crypto.randomUUID();
  let allowance = newAllowance(Date.now());
  let joinTimer: ReturnType<typeof setTimeout> | undefined;
  let room: string | null = null;

  const leave = (): void => {
    clearTimeout(joinTimer);
    sockets.delete(member);
    if (room !== null) {
      apply(leaveRoom(rooms, room, member));
      room = null;
    }
  };

  return {
    onClose: leave,
    onError: leave,
    onMessage: ({ data }, socket) => {
      const next = spendMessage(allowance, Date.now());
      if (next === null) {
        refuse(socket, "too-fast");
        return;
      }
      allowance = next;
      const message = parseMessage(clientMessageSchema, data);
      switch (message?.type) {
        case "join": {
          const update =
            room === null ? joinRoom(rooms, message.room, member) : null;
          if (update === null) {
            refuse(socket, room === null ? "full" : "invalid");
            return;
          }
          clearTimeout(joinTimer);
          ({ room } = message);
          apply(update);
          return;
        }
        case "publish": {
          if (room === null) {
            refuse(socket, "invalid");
            return;
          }
          apply(publishBox(rooms, room, member, message.box));
          return;
        }
        case "ping": {
          sendTo(socket, { type: "pong" });
          return;
        }
        case undefined: {
          refuse(socket, "invalid");
          return;
        }
        default: {
          // A new message fails type-checking here until it has a case.
          const unhandled: never = message;
          throw new Error(`Unhandled message: ${JSON.stringify(unhandled)}`);
        }
      }
    },
    onOpen: (_event, socket) => {
      if (sockets.size >= MAX_CONNECTIONS) {
        refuse(socket, "full");
        return;
      }
      sockets.set(member, socket);
      joinTimer = setTimeout(() => {
        refuse(socket, "invalid");
      }, JOIN_TIMEOUT_MS);
    },
  };
});

/** For Bun's server, next to `fetch`. */
export const relaySocket = {
  ...websocket,
  /** Seconds. */
  idleTimeout: SILENCE_TIMEOUT_MS / MS_PER_SECOND,
  maxPayloadLength: MAX_MESSAGE_BYTES,
};
