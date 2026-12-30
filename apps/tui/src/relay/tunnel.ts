import { RELAY_PATH } from "@western/relay/limits";

import { localHostOf } from "./local-host.ts";
import { findTunnelDomain } from "./tunnel-output.ts";

const PROGRAM = "cloudflared";
const START_TIMEOUT_MS = 30_000;

/** An empty file: cloudflared opens no quick tunnel when it finds the settings of another one. */
const NO_CONFIG = process.platform === "win32" ? "NUL" : "/dev/null";

const NOT_STARTED =
  "Cloudflare didn't open a tunnel. Check your internet connection and try again in a few minutes.";
export const NOT_INSTALLED =
  "cloudflared isn't installed. Get it from https://developers.cloudflare.com/tunnel/downloads, then start again.";

export interface Tunnel {
  address: string;
  /** Resolves when the tunnel is gone, for whatever reason. */
  ended: Promise<unknown>;
  stop: () => Promise<void>;
}

export const hasTunnelProgram = (): boolean => Bun.which(PROGRAM) !== null;

/** Opens a Cloudflare quick tunnel. Its output is only searched for the address, and never kept. */
export const openTunnel = async (
  host: string,
  port: number,
  signal: AbortSignal
): Promise<Tunnel | { problem: string }> => {
  if (!hasTunnelProgram()) {
    return { problem: NOT_INSTALLED };
  }
  const child = Bun.spawn(
    [
      PROGRAM,
      "tunnel",
      "--config",
      NO_CONFIG,
      // Otherwise it stays for up to 30 seconds while someone is connected.
      "--grace-period",
      "1s",
      "--no-autoupdate",
      "--url",
      `http://${localHostOf(host)}:${port}`,
    ],
    { stderr: "pipe", stdin: "ignore", stdout: "ignore" }
  );
  const stop = async (): Promise<void> => {
    child.kill();
    await child.exited;
  };
  signal.addEventListener(
    "abort",
    () => {
      void stop();
    },
    { once: true }
  );
  if (signal.aborted) {
    void stop();
  }

  const { promise: found, resolve } = Promise.withResolvers<string | null>();
  const timer = setTimeout(() => {
    resolve(null);
  }, START_TIMEOUT_MS);

  const read = async (): Promise<void> => {
    const decoder = new TextDecoder();
    let output = "";
    let isFound = false;
    // To the end, even after the address: a full pipe would stop cloudflared.
    for await (const chunk of child.stderr) {
      if (!isFound) {
        output += decoder.decode(chunk, { stream: true });
        const domain = findTunnelDomain(output);
        if (domain !== null) {
          isFound = true;
          output = "";
          resolve(domain);
        }
      }
    }
    resolve(null);
  };
  void read();

  const domain = await found;
  clearTimeout(timer);
  if (domain === null) {
    await stop();
    return { problem: NOT_STARTED };
  }
  return {
    address: `wss://${domain}${RELAY_PATH}`,
    ended: child.exited,
    stop,
  };
};
