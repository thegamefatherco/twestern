import { afterEach, expect, mock, test } from "bun:test";

import type { TestRendererSetup } from "@opentui/core/testing";
import { testRender } from "@opentui/react/test-utils";
import { act } from "react";

import { App } from "./app.tsx";
import type { AppProps } from "./app.tsx";
import type { Options } from "./config/options.ts";
import type { RunningRelay, StartRelay } from "./relay/start-relay.ts";

const OPTIONS: Options = {
  address: null,
  host: "127.0.0.1",
  maxConnections: 10,
  port: null,
  reach: null,
  shouldShowTui: true,
};
const ADDRESS = "wss://quick-fox.trycloudflare.com/relay";

let screen: TestRendererSetup | null = null;

afterEach(() => {
  screen?.renderer.destroy();
  screen = null;
});

const relayWith = (members: number, failed?: Promise<string>) => {
  const stop = mock(async () => {
    // Nothing runs.
  });
  const relay: RunningRelay = {
    address: ADDRESS,
    failed: failed ?? Promise.withResolvers<string>().promise,
    stop,
    totals: () => ({ members, messages: 7, rooms: members === 0 ? 0 : 1 }),
  };
  return { relay, stop };
};

const show = async (props: Partial<AppProps> = {}) => {
  const onQuit = mock();
  const startRelay = mock<StartRelay>(async () => relayWith(0).relay);
  const setup = await testRender(
    <App
      checkAddress={async () => true}
      hasTunnel
      onQuit={onQuit}
      options={OPTIONS}
      shouldSkipSetup={false}
      startRelay={startRelay}
      version="1.2.3"
      {...props}
    />,
    { exitOnCtrlC: false, height: 30, width: 100 }
  );
  screen = setup;
  const does = async (action: () => unknown): Promise<string> => {
    await act(async () => {
      await action();
      // Escape is only sent on once no longer sequence can follow.
      await Bun.sleep(60);
    });
    await setup.renderOnce();
    return setup.captureCharFrame();
  };
  return {
    does,
    frame: await does(() => null),
    keys: setup.mockInput,
    onQuit,
    startRelay,
  };
};

test("sets up a tunnel in two answers", async () => {
  const { does, frame, keys, startRelay } = await show();
  expect(frame).toContain("How will your team reach the relay?");
  expect(await does(() => keys.pressEnter())).toContain("Which port");
  const dashboard = await does(() => keys.pressEnter());
  expect(dashboard).toContain(ADDRESS);
  expect(dashboard).toContain("western-relay --tunnel --port 3000");
  expect(startRelay.mock.calls[0]?.[0]).toMatchObject({
    port: 3000,
    reach: "tunnel",
  });
});

test("takes a pasted domain, and says what is wrong with one", async () => {
  const { does, keys, startRelay } = await show();
  await does(() => keys.pressArrow("down"));
  expect(await does(() => keys.pressEnter())).toContain("Which domain");
  await does(() => keys.typeText("http://"));
  await does(() => keys.pasteBracketedText("Relay.example.com"));
  expect(await does(() => keys.pressEnter())).toContain(
    "has to start with wss://"
  );
  await does(() => keys.pressKey("u", { ctrl: true }));
  await does(() => keys.pasteBracketedText("Relay.example.com"));
  const port = await does(() => keys.pressEnter());
  expect(port).toContain("wss://relay.example.com/relay");
  expect(port).toContain("Which port");
  await does(() => keys.pressEnter());
  expect(startRelay.mock.calls[0]?.[0]).toMatchObject({
    address: "wss://relay.example.com/relay",
  });
});

test("goes back with Escape", async () => {
  const { does, keys } = await show();
  await does(() => keys.pressEnter());
  expect(await does(() => keys.pressEscape())).toContain("How will your team");
});

test("can't pick a tunnel without cloudflared", async () => {
  const { does, frame, keys } = await show({ hasTunnel: false });
  expect(frame).toContain("Needs cloudflared");
  expect(await does(() => keys.pressEnter())).toContain("Which domain");
});

test("asks for another port when it is taken", async () => {
  const startRelay = mock<StartRelay>(async ({ port }) =>
    port === 3000
      ? { isPort: true, problem: "Another program already uses port 3000." }
      : relayWith(0).relay
  );
  const { does, frame, keys } = await show({
    options: { ...OPTIONS, port: 3000, reach: "local" },
    shouldSkipSetup: true,
    startRelay,
  });
  expect(frame).toContain("already uses port 3000");
  await does(() => keys.pressBackspace());
  await does(() => keys.typeText("1"));
  expect(await does(() => keys.pressEnter())).toContain(ADDRESS);
  expect(startRelay.mock.calls[1]?.[0]).toMatchObject({ port: 3001 });
});

test("tries again when the tunnel doesn't open, or asks again", async () => {
  const startRelay = mock<StartRelay>(async () => ({
    isPort: false,
    problem: "Cloudflare didn't open a tunnel.",
  }));
  const { does, frame, keys } = await show({
    options: { ...OPTIONS, reach: "tunnel" },
    shouldSkipSetup: true,
    startRelay,
  });
  expect(frame).toContain("didn't open a tunnel");
  await does(() => keys.pressEnter());
  expect(startRelay).toHaveBeenCalledTimes(2);
  expect(await does(() => keys.pressEscape())).toContain("How will your team");
});

test("quits at once when nobody is there", async () => {
  const { does, keys, onQuit } = await show({
    options: { ...OPTIONS, reach: "local" },
    shouldSkipSetup: true,
  });
  await does(() => keys.pressKey("q"));
  expect(onQuit).toHaveBeenCalledTimes(1);
});

test("asks before it stops a relay in use", async () => {
  const { relay } = relayWith(3);
  const { does, keys, onQuit } = await show({
    options: { ...OPTIONS, reach: "local" },
    shouldSkipSetup: true,
    startRelay: async () => relay,
  });
  expect(await does(() => keys.pressKey("q"))).toContain(
    "3 players are connected"
  );
  expect(await does(() => keys.pressEnter())).not.toContain("are connected");
  expect(onQuit).not.toHaveBeenCalled();
  await does(() => keys.pressKey("q"));
  await does(() => keys.pressArrow("right"));
  await does(() => keys.pressEnter());
  expect(onQuit).toHaveBeenCalledTimes(1);
});

test("says so when the tunnel closes", async () => {
  const { promise, resolve } = Promise.withResolvers<string>();
  const { relay } = relayWith(0, promise);
  const { does } = await show({
    options: { ...OPTIONS, reach: "tunnel" },
    shouldSkipSetup: true,
    startRelay: async () => relay,
  });
  expect(
    await does(() => {
      resolve("The tunnel closed.");
    })
  ).toContain("The tunnel closed.");
});

test("Ctrl+C quits from anywhere, and the signal outlives the start", async () => {
  const startRelay = mock<StartRelay>(async () => relayWith(0).relay);
  const { does, keys, onQuit } = await show({
    options: { ...OPTIONS, reach: "local" },
    shouldSkipSetup: true,
    startRelay,
  });
  // Aborting it would close the tunnel that was just opened.
  expect(startRelay.mock.calls[0]?.[1].aborted).toBe(false);
  await does(() => keys.pressCtrlC());
  expect(onQuit).toHaveBeenCalledTimes(1);
});
