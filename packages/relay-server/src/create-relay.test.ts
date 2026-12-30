import { afterEach, expect, test } from "bun:test";

import { RELAY_PATH } from "@western/relay/limits";
import { parseMessage, serverMessageSchema } from "@western/relay/protocol";
import type { ClientMessage, ServerMessage } from "@western/relay/protocol";
import { Hono } from "hono";

import { createRelay } from "./create-relay.ts";

const ROOM = "a".repeat(22);

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) {
    cleanup();
  }
});

const startRelay = (maxConnections?: number) => {
  const relay = createRelay({ maxConnections });
  const app = new Hono().get(RELAY_PATH, relay.route);
  const server = Bun.serve({
    fetch: app.fetch,
    port: 0,
    websocket: relay.websocket,
  });
  cleanups.push(() => {
    void server.stop(true);
  });
  return { relay, url: `ws://localhost:${server.port}${RELAY_PATH}` };
};

/** A connection that keeps what it got, for `next()` to hand out in order. */
const connect = async (url: string) => {
  const socket = new WebSocket(url);
  cleanups.push(() => {
    socket.close();
  });
  const received: (ServerMessage | null)[] = [];
  const waiting: ((message: ServerMessage | null) => void)[] = [];
  socket.addEventListener("message", ({ data }) => {
    const message = parseMessage(serverMessageSchema, data);
    const waiter = waiting.shift();
    if (waiter === undefined) {
      received.push(message);
    } else {
      waiter(message);
    }
  });
  const opened = Promise.withResolvers<null>();
  const closed = Promise.withResolvers<null>();
  socket.addEventListener("open", () => {
    opened.resolve(null);
  });
  socket.addEventListener("close", () => {
    closed.resolve(null);
  });
  await opened.promise;
  return {
    close: () => {
      socket.close();
    },
    closed: closed.promise,
    next: async (): Promise<ServerMessage | null> => {
      const { promise, resolve } =
        Promise.withResolvers<ServerMessage | null>();
      const message = received.shift();
      if (message === undefined) {
        waiting.push(resolve);
      } else {
        resolve(message);
      }
      return await promise;
    },
    send: (message: ClientMessage) => {
      socket.send(JSON.stringify(message));
    },
  };
};

test("passes boxes on, and only counts them", async () => {
  const { relay, url } = startRelay();
  const first = await connect(url);
  first.send({ room: ROOM, type: "join" });
  expect(await first.next()).toEqual({ members: [], type: "welcome" });

  const second = await connect(url);
  second.send({ room: ROOM, type: "join" });
  expect(await second.next()).toMatchObject({ type: "welcome" });
  expect(await first.next()).toMatchObject({ type: "joined" });

  second.send({ box: "sealed", type: "publish" });
  expect(await first.next()).toMatchObject({ box: "sealed", type: "box" });
  expect(relay.totals()).toEqual({ members: 2, messages: 1, rooms: 1 });

  second.close();
  expect(await first.next()).toMatchObject({ type: "left" });
  expect(relay.totals()).toEqual({ members: 1, messages: 1, rooms: 1 });
});

test("takes no more connections than it may", async () => {
  const { url } = startRelay(1);
  await connect(url);
  const second = await connect(url);
  expect(await second.next()).toEqual({ problem: "full", type: "error" });
  await second.closed;
});

test("two relays know nothing of each other", async () => {
  const one = startRelay();
  const other = startRelay();
  const member = await connect(one.url);
  member.send({ room: ROOM, type: "join" });
  await member.next();
  expect(other.relay.totals()).toEqual({
    members: 0,
    messages: 0,
    rooms: 0,
  });
});

test("answers before a room is joined, so that its address can be checked", async () => {
  const { relay, url } = startRelay();
  const visitor = await connect(url);
  visitor.send({ type: "ping" });
  expect(await visitor.next()).toEqual({ type: "pong" });
  expect(relay.totals()).toEqual({ members: 0, messages: 0, rooms: 0 });
});
