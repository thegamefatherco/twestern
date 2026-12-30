import { createCliRenderer } from "@opentui/core";
import { createRoot } from "@opentui/react";

import { App } from "./app.tsx";
import type { Options } from "./config/options.ts";
import { VERSION } from "./config/version.ts";
import { theme } from "./lib/theme.ts";
import { checkAddress } from "./relay/check-address.ts";
import { startRelay } from "./relay/start-relay.ts";
import { hasTunnelProgram } from "./relay/tunnel.ts";

/** Shows the TUI until the user quits or `shutdown` is aborted. */
export const runTui = async (
  options: Options,
  shouldSkipSetup: boolean,
  shutdown: AbortController
): Promise<void> => {
  const { signal } = shutdown;
  const renderer = await createCliRenderer({
    backgroundColor: theme.colors.background,
    // `index.ts` handles both, to stop the tunnel too.
    exitOnCtrlC: false,
    exitSignals: [],
    // The terminal's own selection, so that the address can be copied by hand.
    useMouse: false,
  });
  const { promise: stopped, resolve } = Promise.withResolvers<null>();
  signal.addEventListener("abort", () => {
    resolve(null);
  });
  const root = createRoot(renderer);
  root.render(
    <App
      checkAddress={checkAddress}
      hasTunnel={hasTunnelProgram()}
      onQuit={() => {
        shutdown.abort();
      }}
      options={options}
      shouldSkipSetup={shouldSkipSetup}
      startRelay={async (settings, setupSignal) =>
        await startRelay(settings, AbortSignal.any([setupSignal, signal]))
      }
      version={VERSION}
    />
  );
  await stopped;
  root.unmount();
  renderer.destroy();
};
