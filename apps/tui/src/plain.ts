import type { Settings } from "./config/settings.ts";
import { startRelay } from "./relay/start-relay.ts";

const print = (line: string): void => {
  process.stdout.write(`${line}\n`);
};

/** Runs the relay without a TUI until `signal` is aborted. Resolves with the exit code. */
export const runPlain = async (
  settings: Settings,
  signal: AbortSignal
): Promise<number> => {
  const relay = await startRelay(settings, signal);
  if ("problem" in relay) {
    if (signal.aborted) {
      return 0;
    }
    process.stderr.write(`${relay.problem}\n`);
    return 1;
  }
  print("The relay is running. Its address, for Settings in Western:");
  print(relay.address);
  // From here on, silence: whoever connects is none of the log's business.
  const { promise: stopped, resolve } = Promise.withResolvers<null>();
  signal.addEventListener("abort", () => {
    resolve(null);
  });
  if (signal.aborted) {
    resolve(null);
  }
  const failure = await Promise.race([relay.failed, stopped]);
  await relay.stop();
  if (failure === null || signal.aborted) {
    return 0;
  }
  process.stderr.write(`${failure}\n`);
  return 1;
};
