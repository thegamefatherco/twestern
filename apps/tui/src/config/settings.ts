import { MAX_CONNECTIONS } from "@western/relay/limits";

import { DEFAULT_HOST, DEFAULT_PORT } from "./options.ts";
import type { Options, Reach } from "./options.ts";

/** All that is needed to start a relay. */
export interface Settings {
  /** Only for `domain`. */
  address: string | null;
  host: string;
  maxConnections: number;
  port: number;
  reach: Reach;
}

/** Fills in what wasn't asked for and has a usual value. */
export const settingsOf = ({
  address,
  host,
  maxConnections,
  port,
  reach,
}: Options): Settings => ({
  address,
  host,
  maxConnections,
  port: port ?? DEFAULT_PORT,
  reach: reach ?? "local",
});

const reachFlagOf = ({ address, reach }: Settings): string => {
  switch (reach) {
    case "domain": {
      return `--domain ${address ?? ""}`;
    }
    case "local":
    case "tunnel": {
      return `--${reach}`;
    }
    default: {
      const unhandled: never = reach;
      throw new Error(`Unhandled reach: ${String(unhandled)}`);
    }
  }
};

/** The command that starts the same relay without questions. */
export const commandOf = (settings: Settings): string => {
  const { host, maxConnections, port } = settings;
  return [
    "western-relay",
    reachFlagOf(settings),
    `--port ${port}`,
    ...(host === DEFAULT_HOST ? [] : [`--host ${host}`]),
    ...(maxConnections === MAX_CONNECTIONS
      ? []
      : [`--max-connections ${maxConnections}`]),
  ].join(" ");
};
