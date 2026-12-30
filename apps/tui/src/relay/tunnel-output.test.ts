import { expect, test } from "bun:test";

import { findTunnelDomain } from "./tunnel-output.ts";

test("finds the address among the rest", () => {
  expect(
    findTunnelDomain(
      "INF Requesting new quick Tunnel on trycloudflare.com...\nINF |  https://quick-brown-fox-1.trycloudflare.com  |\n"
    )
  ).toBe("quick-brown-fox-1.trycloudflare.com");
});

test("an error about Cloudflare's own server is no address", () => {
  expect(
    findTunnelDomain(
      'failed to request quick Tunnel: Post "https://api.trycloudflare.com/tunnel": dial tcp: no such host'
    )
  ).toBeNull();
});

test("half an address isn't one yet", () => {
  expect(findTunnelDomain("INF |  https://quick-brown.trycloud")).toBeNull();
});
