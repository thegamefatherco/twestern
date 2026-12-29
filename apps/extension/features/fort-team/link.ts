import { PING_INTERVAL_MS, SILENCE_TIMEOUT_MS } from "@western/relay/limits";
import { parseMessage, serverMessageSchema } from "@western/relay/protocol";
import type {
  ClientMessage,
  RelayProblem,
  ServerMessage,
} from "@western/relay/protocol";

import { open, seal } from "./crypto.ts";
import type { TeamRoom } from "./crypto.ts";
import { memberStateSchema } from "./member-state.ts";
import type { MemberState } from "./member-state.ts";
import type { TeamChange } from "./team-state.ts";

/** A connection to the team in one battle, until it is closed or lost. It isn't used again. */
export interface TeamLink {
  /** Ends it without a word to `onChange`. */
  close: () => void;
  /** Sends the user's state. Does nothing before the relay has let them in. */
  publish: (state: MemberState) => Promise<void>;
}

/** What came of a box; null for one that doesn't make sense, such as from a newer version. */
const readBox = async (
  room: TeamRoom,
  box: string | null
): Promise<MemberState | null> => {
  if (box === null) {
    return null;
  }
  try {
    const state = memberStateSchema.safeParse(await open(room, box));
    return state.success ? state.data : null;
  } catch {
    return null;
  }
};

/**
 * Joins a room. The timer here is an exception to the rule that the background only uses alarms:
 * it keeps the connection open, and that keeps the background running.
 */
export const connectTeam = (
  url: string,
  room: TeamRoom,
  /** Gets "connected", then the teammates, and "lost" once at the end. */
  onChange: (change: TeamChange) => Promise<void>
): TeamLink => {
  const socket = new WebSocket(url);
  let heardAt = Date.now();
  let isOver = false;
  let isIn = false;
  let problem: RelayProblem | null = null;
  /** One after the other: opening an older box can take longer than opening a newer one. */
  let handled: Promise<void> = Promise.resolve();
  let sent: Promise<void> = Promise.resolve();

  const send = (message: ClientMessage): void => {
    if (socket.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify(message));
    }
  };

  const end = (): void => {
    isOver = true;
    clearInterval(timer);
    socket.close();
  };

  const lose = (): void => {
    if (!isOver) {
      end();
      void onChange({ problem, type: "lost" });
    }
  };

  const timer = setInterval(() => {
    // A connection can break without either side hearing of it.
    if (Date.now() - heardAt > SILENCE_TIMEOUT_MS) {
      lose();
    } else {
      send({ type: "ping" });
    }
  }, PING_INTERVAL_MS);

  const changesFrom = async (message: ServerMessage): Promise<TeamChange[]> => {
    switch (message.type) {
      case "welcome": {
        isIn = true;
        const teammates = await Promise.all(
          message.members.map(async ({ box, member }): Promise<TeamChange> => ({
            member,
            state: await readBox(room, box),
            type: "teammate",
          }))
        );
        return [{ type: "connected" }, ...teammates];
      }
      case "joined": {
        return [{ member: message.member, state: null, type: "teammate" }];
      }
      case "box": {
        const { box, member } = message;
        return [{ member, state: await readBox(room, box), type: "teammate" }];
      }
      case "left": {
        return [{ member: message.member, type: "left" }];
      }
      case "error": {
        ({ problem } = message);
        return [];
      }
      case "pong": {
        return [];
      }
      default: {
        // A new message fails type-checking here until it has a case.
        const unhandled: never = message;
        throw new Error(`Unhandled message: ${JSON.stringify(unhandled)}`);
      }
    }
  };

  const handle = async (
    previous: Promise<void>,
    message: ServerMessage
  ): Promise<void> => {
    await previous;
    try {
      for (const change of await changesFrom(message)) {
        if (isOver) {
          return;
        }
        // Each has to be stored before the next.
        // oxlint-disable-next-line no-await-in-loop
        await onChange(change);
      }
    } catch (error) {
      console.error("[western] Could not follow the fort team", error);
    }
  };

  socket.addEventListener("open", () => {
    send({ room: room.id, type: "join" });
  });
  socket.addEventListener("message", ({ data }) => {
    heardAt = Date.now();
    const message = parseMessage(serverMessageSchema, data);
    if (message !== null) {
      handled = handle(handled, message);
    }
  });
  socket.addEventListener("close", () => {
    // Whatever the relay said last may still have to be read.
    void handled.then(lose);
  });

  const sendState = async (
    previous: Promise<void>,
    state: MemberState
  ): Promise<void> => {
    await previous;
    try {
      const box = await seal(room, state);
      if (!isOver) {
        send({ box, type: "publish" });
      }
    } catch (error) {
      console.error("[western] Could not share a move", error);
    }
  };

  return {
    close: end,
    publish: async (state) => {
      if (isIn && !isOver) {
        sent = sendState(sent, state);
        await sent;
      }
    },
  };
};
