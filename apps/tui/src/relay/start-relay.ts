import type { RelayTotals } from "@western/relay-server/create-relay";

import { localAddress } from "../config/address.ts";
import type { Settings } from "../config/settings.ts";
import { serve } from "./serve.ts";
import type { ServeProblem } from "./serve.ts";
import { openTunnel } from "./tunnel.ts";

export interface RunningRelay {
  /** What players paste into Western. */
  address: string;
  /** Resolves with what went wrong, if the relay can't be reached any more. */
  failed: Promise<string>;
  stop: () => Promise<void>;
  totals: () => RelayTotals;
}

export type StartRelay = (
  settings: Settings,
  signal: AbortSignal
) => Promise<RunningRelay | ServeProblem>;

const TUNNEL_CLOSED =
  "The tunnel closed. Start the relay again to get a new address.";

/** Only a tunnel can end by itself. */
const { promise: never } = Promise.withResolvers<string>();

/** Starts the relay and whatever is needed to reach it. Stops all of it when `signal` is aborted. */
export const startRelay: StartRelay = async (settings, signal) => {
  const server = serve(settings);
  if ("problem" in server) {
    return server;
  }
  if (settings.reach !== "tunnel") {
    return {
      address: settings.address ?? localAddress(server.port),
      failed: never,
      stop: server.stop,
      totals: server.totals,
    };
  }
  const tunnel = await openTunnel(settings.host, server.port, signal);
  if ("problem" in tunnel) {
    await server.stop();
    return { isPort: false, problem: tunnel.problem };
  }
  return {
    address: tunnel.address,
    failed: tunnel.ended.then(() => TUNNEL_CLOSED),
    stop: async () => {
      await Promise.all([tunnel.stop(), server.stop()]);
    },
    totals: server.totals,
  };
};
