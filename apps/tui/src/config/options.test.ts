import { describe, expect, test } from "bun:test";

import { MAX_CONNECTIONS } from "@western/relay/limits";

import { chooseMode } from "./mode.ts";
import { parseCommand } from "./options.ts";
import type { Options } from "./options.ts";
import { commandOf, settingsOf } from "./settings.ts";

const NOTHING_SAID: Options = {
  address: null,
  host: "127.0.0.1",
  maxConnections: MAX_CONNECTIONS,
  port: null,
  reach: null,
  shouldShowTui: true,
};

const optionsOf = (
  args: string[],
  variables: Record<string, string> = {}
): Options => {
  const command = parseCommand(args, variables);
  if (command.type !== "run") {
    throw new Error(`Not a command to run: ${JSON.stringify(command)}`);
  }
  return command.options;
};

describe("parseCommand", () => {
  test("leaves what wasn't said to setup", () => {
    expect(optionsOf([])).toEqual(NOTHING_SAID);
  });

  test("reads flags", () => {
    expect(
      optionsOf([
        "--domain",
        "relay.example.com",
        "--port=8080",
        "--host",
        "0.0.0.0",
        "--max-connections",
        "200",
        "--no-tui",
      ])
    ).toEqual({
      address: "wss://relay.example.com/relay",
      host: "0.0.0.0",
      maxConnections: 200,
      port: 8080,
      reach: "domain",
      shouldShowTui: false,
    });
  });

  test("reads variables, but flags count more", () => {
    const variables = { RELAY_PORT: "4000", RELAY_TUNNEL: "true" };
    expect(optionsOf([], variables)).toMatchObject({
      port: 4000,
      reach: "tunnel",
    });
    expect(optionsOf(["--local", "--port", "5000"], variables)).toMatchObject({
      port: 5000,
      reach: "local",
    });
  });

  test("an empty variable is one that isn't set", () => {
    expect(optionsOf([], { RELAY_DOMAIN: "", RELAY_PORT: "" })).toEqual(
      NOTHING_SAID
    );
  });

  test("knows its other commands", () => {
    expect(parseCommand(["--help"], {}).type).toBe("help");
    expect(parseCommand(["-v"], {}).type).toBe("version");
    expect(parseCommand(["health"], {}).type).toBe("health");
  });

  test("says what is wrong", () => {
    const wrong: [string[], string][] = [
      [["--port", "0"], "from 1 to 65535"],
      [["--port", "70000"], "from 1 to 65535"],
      [["--port", "80a"], "from 1 to 65535"],
      [["--max-connections", "5001"], "from 1 to 5000"],
      [["--local", "--tunnel"], "only one of"],
      [["--domain", "http://example.com"], "wss://"],
      [["--prot", "1"], "--prot"],
      [["start"], "Unknown command: start"],
    ];
    for (const [args, problem] of wrong) {
      expect(parseCommand(args, {})).toEqual({
        problem: expect.stringContaining(problem),
        type: "problem",
      });
    }
    expect(parseCommand([], { RELAY_TUNNEL: "maybe" }).type).toBe("problem");
  });
});

describe("chooseMode", () => {
  test("has no TUI without a terminal, or when told so", () => {
    expect(chooseMode(NOTHING_SAID, false)).toBe("plain");
    expect(chooseMode({ ...NOTHING_SAID, shouldShowTui: false }, true)).toBe(
      "plain"
    );
  });

  test("asks unless it knows how to reach the relay", () => {
    expect(chooseMode({ ...NOTHING_SAID, port: 3000 }, true)).toBe("setup");
    expect(chooseMode({ ...NOTHING_SAID, reach: "tunnel" }, true)).toBe(
      "dashboard"
    );
  });
});

test("the command gives the same settings again", () => {
  for (const args of [
    ["--local"],
    ["--tunnel", "--port", "8080"],
    ["--domain", "example.com", "--host", "::", "--max-connections", "9"],
  ]) {
    const settings = settingsOf(optionsOf(args));
    const [, ...again] = commandOf(settings).split(" ");
    expect(settingsOf(optionsOf(again))).toEqual(settings);
  }
});
