import { describe, expect, test } from "bun:test";

import { MAX_BOX_LENGTH, MAX_MESSAGE_BYTES } from "./limits.ts";
import {
  clientMessageSchema,
  parseMessage,
  serverMessageSchema,
} from "./protocol.ts";
import type { ServerMessage } from "./protocol.ts";

const ROOM = "a".repeat(22);

describe("parseMessage", () => {
  test("reads what a member sends", () => {
    const join = { room: ROOM, type: "join" } as const;
    expect(parseMessage(clientMessageSchema, JSON.stringify(join))).toEqual(
      join
    );
  });

  test.each([
    ["not JSON", "{"],
    ["not text", new ArrayBuffer(2)],
    ["an unknown type", JSON.stringify({ type: "shout" })],
    ["a room that isn't scrambled", '{"type":"join","room":"fort 12"}'],
    ["an empty box", '{"type":"publish","box":""}'],
    ["a server's message", '{"type":"pong"}'],
  ])("ignores %s", (_name, data) => {
    expect(parseMessage(clientMessageSchema, data)).toBeNull();
  });

  test("a member who hasn't sent anything yet has no box", () => {
    const welcome: ServerMessage = {
      members: [{ box: null, member: "1" }],
      type: "welcome",
    };
    expect(parseMessage(serverMessageSchema, JSON.stringify(welcome))).toEqual(
      welcome
    );
  });
});

test("the largest box fits into a message", () => {
  const message = JSON.stringify({
    box: "a".repeat(MAX_BOX_LENGTH),
    type: "publish",
  });
  expect(message.length).toBeLessThanOrEqual(MAX_MESSAGE_BYTES);
  expect(parseMessage(clientMessageSchema, message)).not.toBeNull();
});
