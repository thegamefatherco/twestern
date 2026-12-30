import { createRelay } from "@western/relay-server/create-relay";
import type { RelayTotals } from "@western/relay-server/create-relay";
import { RELAY_PATH } from "@western/relay/limits";
import { Hono } from "hono";

import type { Settings } from "../config/settings.ts";

export interface RelayServer {
  port: number;
  stop: () => Promise<void>;
  totals: () => RelayTotals;
}

/** `isPort` says that another port may help. */
export interface ServeProblem {
  isPort: boolean;
  problem: string;
}

const codeOf = (error: unknown): string | null =>
  error instanceof Error && "code" in error ? String(error.code) : null;

/** Whether this computer has the address at all. */
const canListenOn = (host: string): boolean => {
  try {
    void Bun.serve({
      development: false,
      fetch: () => new Response(),
      hostname: host,
      port: 0,
    }).stop(true);
    return true;
  } catch {
    return false;
  }
};

const problemOf = (
  error: unknown,
  { host, port }: Pick<Settings, "host" | "port">
): ServeProblem => {
  // On macOS, Bun says that the port is taken when it is the host that is wrong.
  const code = canListenOn(host) ? codeOf(error) : null;
  switch (code) {
    case "EADDRINUSE": {
      return {
        isPort: true,
        problem: `Another program already uses port ${port}. Pick another one.`,
      };
    }
    case "EACCES": {
      return {
        isPort: true,
        problem: `You aren't allowed to use port ${port}. Pick one above 1023.`,
      };
    }
    default: {
      return {
        isPort: false,
        problem: `Could not listen on ${host}, port ${port}. Check the host.`,
      };
    }
  }
};

/** Starts the relay. Like the relay itself, it must not log. */
export const serve = ({
  host,
  maxConnections,
  port,
}: Pick<Settings, "host" | "maxConnections" | "port">):
  | RelayServer
  | ServeProblem => {
  const relay = createRelay({ maxConnections });
  const app = new Hono()
    .get("/", (c) => c.text("OK"))
    .get(RELAY_PATH, relay.route);
  try {
    const server = Bun.serve({
      development: false,
      fetch: app.fetch,
      hostname: host,
      port,
      websocket: relay.websocket,
    });
    return {
      port: server.port ?? port,
      stop: async () => {
        await server.stop(true);
      },
      totals: relay.totals,
    };
  } catch (error) {
    return problemOf(error, { host, port });
  }
};
