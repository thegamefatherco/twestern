import { afterEach, expect, test } from "bun:test";
import { once } from "node:events";
import { createServer } from "node:net";
import type { AddressInfo } from "node:net";

import type { Settings } from "../config/settings.ts";
import { checkAddress } from "./check-address.ts";
import { checkHealth } from "./check-health.ts";
import { localHostOf } from "./local-host.ts";
import { startRelay } from "./start-relay.ts";
import type { RunningRelay } from "./start-relay.ts";

const HOST = "127.0.0.1";
const SETTINGS: Settings = {
  address: null,
  host: HOST,
  maxConnections: 10,
  // Any free one.
  port: 0,
  reach: "local",
};
const { signal } = new AbortController();
const running: RunningRelay[] = [];

afterEach(async () => {
  await Promise.all(running.splice(0).map(async (relay) => await relay.stop()));
});

const start = async (settings: Settings): Promise<RunningRelay> => {
  const relay = await startRelay(settings, signal);
  if ("problem" in relay) {
    throw new Error(relay.problem);
  }
  running.push(relay);
  return relay;
};

const portOf = (relay: RunningRelay): number =>
  Number(new URL(relay.address).port);

test("answers at its address, and not once it stopped", async () => {
  const relay = await start(SETTINGS);
  expect(await checkAddress(relay.address)).toBe(true);
  expect(await checkHealth(HOST, portOf(relay))).toBe(true);
  expect(relay.totals()).toEqual({ members: 0, messages: 0, rooms: 0 });
  await relay.stop();
  expect(await checkAddress(relay.address)).toBe(false);
  expect(await checkHealth(HOST, portOf(relay))).toBe(false);
});

test("something else at the address isn't a relay", async () => {
  const server = Bun.serve({ fetch: () => new Response("Hi"), port: 0 });
  expect(await checkAddress(`ws://localhost:${server.port}/relay`)).toBe(false);
  await server.stop(true);
});

test("gives the address of the proxy when there is one", async () => {
  const address = "wss://relay.example.com/relay";
  const relay = await start({ ...SETTINGS, address, reach: "domain" });
  expect(relay.address).toBe(address);
});

test("a port that is taken can be changed", async () => {
  // Not another relay: Bun lets servers of one process share a port.
  const other = createServer().listen(0, HOST);
  await once(other, "listening");
  const { port } = other.address() as AddressInfo;
  expect(await startRelay({ ...SETTINGS, port }, signal)).toEqual({
    isPort: true,
    problem: expect.stringContaining(`already uses port ${port}`),
  });
  other.close();
});

test("a wrong host can't be helped by another port", async () => {
  expect(
    await startRelay({ ...SETTINGS, host: "203.0.113.1" }, signal)
  ).toEqual({ isPort: false, problem: expect.stringContaining("host") });
});

test("gets to a relay that listens everywhere", () => {
  expect(localHostOf("0.0.0.0")).toBe("127.0.0.1");
  expect(localHostOf("::")).toBe("127.0.0.1");
  expect(localHostOf("fd00::1")).toBe("[fd00::1]");
  expect(localHostOf("192.168.1.5")).toBe("192.168.1.5");
});
