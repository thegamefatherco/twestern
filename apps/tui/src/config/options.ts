import { parseArgs } from "node:util";

import { MAX_CONNECTIONS } from "@western/relay/limits";
import { z } from "zod";

import { parsePublicAddress } from "./address.ts";

/** How a team gets to the relay. */
export const REACHES = ["local", "tunnel", "domain"] as const;

export type Reach = (typeof REACHES)[number];

export const DEFAULT_HOST = "127.0.0.1";
export const DEFAULT_PORT = 3000;
export const MAX_PORT = 65_535;

/** What was asked for. `null` is what setup still has to ask. */
export interface Options {
  /** For `domain`: the whole address, such as wss://example.com/relay. */
  address: string | null;
  host: string;
  maxConnections: number;
  port: number | null;
  reach: Reach | null;
  shouldShowTui: boolean;
}

export type Command =
  | { options: Options; type: "health" | "run" }
  | { problem: string; type: "problem" }
  | { type: "help" | "version" };

type Variables = Readonly<Record<string, string | undefined>>;

const FLAGS = {
  domain: { type: "string" },
  help: { short: "h", type: "boolean" },
  host: { type: "string" },
  local: { type: "boolean" },
  "max-connections": { type: "string" },
  "no-tui": { type: "boolean" },
  port: { type: "string" },
  tunnel: { type: "boolean" },
  version: { short: "v", type: "boolean" },
} as const;

const wholeNumber = (max: number, problem: string) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/u, problem)
    .transform(Number)
    .refine((value) => value >= 1 && value <= max, problem);

export const portSchema = wholeNumber(
  MAX_PORT,
  `The port has to be a number from 1 to ${MAX_PORT}.`
);

const maxConnectionsSchema = wholeNumber(
  MAX_CONNECTIONS,
  `The most connections have to be a number from 1 to ${MAX_CONNECTIONS}.`
);

const hostSchema = z
  .string()
  .trim()
  .min(1, "The host can't be empty. Leave it out to use the usual one.");

const switchSchema = z.enum(
  ["true", "false", "1", "0"],
  "RELAY_LOCAL, RELAY_TUNNEL and RELAY_NO_TUI have to be true or false."
);

const isOn = (value: string | undefined): boolean => {
  const parsed = value === undefined ? "false" : switchSchema.parse(value);
  return parsed === "true" || parsed === "1";
};

/** Docker Compose passes a variable that isn't set on as an empty one. */
const withoutEmpty = (variables: Variables): Variables =>
  Object.fromEntries(Object.entries(variables).filter(([, value]) => value));

const reachOf = (
  isLocal: boolean,
  isTunnel: boolean,
  domain: string | undefined
): Reach | null => {
  const chosen = REACHES.filter(
    (reach) =>
      ({ domain: domain !== undefined, local: isLocal, tunnel: isTunnel })[
        reach
      ]
  );
  if (chosen.length > 1) {
    throw new Error("Use only one of --local, --tunnel and --domain.");
  }
  return chosen[0] ?? null;
};

const addressOf = (domain: string | undefined): string | null => {
  if (domain === undefined) {
    return null;
  }
  const result = parsePublicAddress(domain);
  if ("problem" in result) {
    throw new Error(result.problem);
  }
  return result.url;
};

const readOptions = (
  flags: ReturnType<typeof readFlags>["values"],
  variables: Variables
): Options => {
  // A flag replaces the variables for all three, not only its own.
  const hasReachFlag =
    flags.local === true || flags.tunnel === true || flags.domain !== undefined;
  const domain = hasReachFlag ? flags.domain : variables.RELAY_DOMAIN;
  const reach = hasReachFlag
    ? reachOf(flags.local === true, flags.tunnel === true, domain)
    : reachOf(
        isOn(variables.RELAY_LOCAL),
        isOn(variables.RELAY_TUNNEL),
        domain
      );
  const port = flags.port ?? variables.RELAY_PORT;
  const maxConnections =
    flags["max-connections"] ?? variables.RELAY_MAX_CONNECTIONS;
  return {
    address: addressOf(domain),
    host: hostSchema.parse(flags.host ?? variables.RELAY_HOST ?? DEFAULT_HOST),
    maxConnections:
      maxConnections === undefined
        ? MAX_CONNECTIONS
        : maxConnectionsSchema.parse(maxConnections),
    port: port === undefined ? null : portSchema.parse(port),
    reach,
    shouldShowTui: flags["no-tui"] !== true && !isOn(variables.RELAY_NO_TUI),
  };
};

const readFlags = (args: readonly string[]) =>
  parseArgs({ allowPositionals: true, args: [...args], options: FLAGS });

const problemOf = (error: unknown): string => {
  if (error instanceof z.ZodError) {
    return error.issues[0]?.message ?? "An option isn't right.";
  }
  return error instanceof Error ? error.message : String(error);
};

/** Reads the command line. Flags count more than `RELAY_…` variables. */
export const parseCommand = (
  args: readonly string[],
  variables: Variables
): Command => {
  try {
    const { positionals, values } = readFlags(args);
    if (values.help) {
      return { type: "help" };
    }
    if (values.version) {
      return { type: "version" };
    }
    const [name = "run", ...rest] = positionals;
    if ((name !== "run" && name !== "health") || rest.length > 0) {
      return {
        problem: `Unknown command: ${positionals.join(" ")}`,
        type: "problem",
      };
    }
    return {
      options: readOptions(values, withoutEmpty(variables)),
      type: name,
    };
  } catch (error) {
    return { problem: problemOf(error), type: "problem" };
  }
};
