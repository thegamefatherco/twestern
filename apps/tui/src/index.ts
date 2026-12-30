#!/usr/bin/env bun
import { HELP } from "./config/help.ts";
import { chooseMode } from "./config/mode.ts";
import { DEFAULT_PORT, parseCommand } from "./config/options.ts";
import type { Options } from "./config/options.ts";
import { settingsOf } from "./config/settings.ts";
import { VERSION } from "./config/version.ts";
import { runPlain } from "./plain.ts";
import { checkHealth } from "./relay/check-health.ts";

/** A wrong option, as opposed to a relay that failed. */
const EXIT_USAGE = 2;
const STOP_SIGNALS = ["SIGHUP", "SIGINT", "SIGTERM"] as const;

const run = async (options: Options): Promise<number> => {
  const shutdown = new AbortController();
  for (const signal of STOP_SIGNALS) {
    process.on(signal, () => {
      shutdown.abort();
    });
  }
  const mode = chooseMode(options, process.stdin.isTTY && process.stdout.isTTY);
  if (mode === "plain") {
    return await runPlain(settingsOf(options), shutdown.signal);
  }
  // Only now: a server without a terminal doesn't need OpenTUI's native library.
  const { runTui } = await import("./tui.tsx");
  await runTui(options, mode === "dashboard", shutdown);
  return 0;
};

const main = async (): Promise<number> => {
  // Read here and nowhere else. A standalone file has no `.env.schema` for varlock.
  const command = parseCommand(process.argv.slice(2), process.env);
  switch (command.type) {
    case "help": {
      process.stdout.write(HELP);
      return 0;
    }
    case "version": {
      process.stdout.write(`${VERSION}\n`);
      return 0;
    }
    case "problem": {
      process.stderr.write(
        `${command.problem}\nRun western-relay --help to see all options.\n`
      );
      return EXIT_USAGE;
    }
    case "health": {
      const { host, port } = command.options;
      return (await checkHealth(host, port ?? DEFAULT_PORT)) ? 0 : 1;
    }
    case "run": {
      return await run(command.options);
    }
    default: {
      const unhandled: never = command;
      throw new Error(`Unhandled command: ${JSON.stringify(unhandled)}`);
    }
  }
};

process.exit(await main());
