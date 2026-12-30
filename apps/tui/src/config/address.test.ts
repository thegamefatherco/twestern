import { expect, test } from "bun:test";

import { parseRelayUrl } from "@western/relay/address";

import { localAddress, parsePublicAddress } from "./address.ts";

test("makes an address the extension takes from what people type", () => {
  for (const [text, url] of [
    ["relay.example.com", "wss://relay.example.com/relay"],
    ["  relay.example.com/ ", "wss://relay.example.com/relay"],
    ["example.com:8443", "wss://example.com:8443/relay"],
    ["https://example.com", "wss://example.com/relay"],
    ["wss://example.com/west/relay", "wss://example.com/west/relay"],
  ] as const) {
    expect(parsePublicAddress(text)).toEqual({ url });
    expect(parseRelayUrl(url)).toEqual({ url });
  }
});

test("refuses what the extension refuses", () => {
  for (const text of [
    "",
    "http://example.com",
    "ftp://example.com",
    "me:secret@example.com",
    "two words.com",
  ]) {
    expect(parsePublicAddress(text)).toHaveProperty("problem");
  }
});

test("the extension takes the address on this computer", () => {
  expect(parseRelayUrl(localAddress(3000))).toEqual({
    url: "ws://localhost:3000/relay",
  });
});
