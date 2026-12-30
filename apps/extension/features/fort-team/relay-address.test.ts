import { expect, test } from "bun:test";

import { parseRelayUrl } from "./relay-address.ts";

test("takes encrypted addresses, and others only on the user's own computer", () => {
  for (const url of [
    "wss://example.com/relay",
    "wss://example.com:8443/relay?key=1",
    "ws://localhost:3000/relay",
    "ws://127.0.0.1:3000/relay",
    "ws://[::1]:3000/relay",
  ]) {
    expect(parseRelayUrl(url)).toEqual({ url });
  }
  expect(parseRelayUrl("  wss://example.com/relay\n")).toEqual({
    url: "wss://example.com/relay",
  });
});

test("says what is wrong with an address", () => {
  for (const text of [
    "",
    "example.com/relay",
    "https://example.com/relay",
    "wss://",
    "wss://example.com/relay#room",
  ]) {
    expect(parseRelayUrl(text)).toEqual({
      problem: expect.stringContaining("isn't a relay's address"),
    });
  }
  for (const text of [
    "ws://example.com/relay",
    "ws://localhost.example.com/relay",
  ]) {
    expect(parseRelayUrl(text)).toEqual({
      problem: expect.stringContaining("start with wss://"),
    });
  }
  expect(parseRelayUrl("wss://user:secret@example.com/relay")).toEqual({
    problem: expect.stringContaining("password"),
  });
});
