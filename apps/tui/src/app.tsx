import { useKeyboard } from "@opentui/react";
import { useEffect, useState } from "react";

import { AppShell } from "@/components/ui/app-shell";
import { SetupFlow } from "@/components/ui/setup-flow";
import { StatusMessage } from "@/components/ui/status-message";

import type { Options } from "./config/options.ts";
import { settingsOf } from "./config/settings.ts";
import type { Settings } from "./config/settings.ts";
import { Dashboard } from "./dashboard/dashboard.tsx";
import type { CheckAddress } from "./dashboard/use-reachable.ts";
import type { RunningRelay, StartRelay } from "./relay/start-relay.ts";
import { Setup } from "./setup/setup.tsx";
import { askForPort, goBack, startSetup } from "./setup/state.ts";
import type { SetupState } from "./setup/state.ts";

/** What is on the screen. `setup` goes along, to come back to it when the relay can't start. */
type Page =
  | { problem: string; setup: SetupState; type: "problem" }
  | { relay: RunningRelay; settings: Settings; type: "dashboard" }
  | { setup: SetupState; type: "setup" }
  | { setup: SetupState; type: "starting" };

const HINTS: Record<Page["type"], readonly string[]> = {
  dashboard: ["c copy the address", "q quit"],
  problem: ["enter try again", "esc change the answers", "ctrl+c quit"],
  setup: ["↑↓ choose", "enter continue", "esc back", "ctrl+c quit"],
  starting: ["ctrl+c quit"],
};

const Problem = ({
  onBack,
  onRetry,
  problem,
}: {
  onBack: () => void;
  onRetry: () => void;
  problem: string;
}) => {
  useKeyboard(({ name }) => {
    if (name === "return") {
      onRetry();
    } else if (name === "escape") {
      onBack();
    }
  });
  return (
    <SetupFlow>
      <SetupFlow.Step status="error" title="The relay didn't start">
        <text>{problem}</text>
      </SetupFlow.Step>
    </SetupFlow>
  );
};

export interface AppProps {
  checkAddress: CheckAddress;
  hasTunnel: boolean;
  onQuit: () => void;
  options: Options;
  /** Goes straight to the relay, for a command line that says how to reach it. */
  shouldSkipSetup: boolean;
  startRelay: StartRelay;
  version: string;
}

export const App = ({
  checkAddress,
  hasTunnel,
  onQuit,
  options,
  shouldSkipSetup,
  startRelay,
  version,
}: AppProps) => {
  const [page, setPage] = useState<Page>(() => ({
    setup: startSetup(options),
    type: shouldSkipSetup ? "starting" : "setup",
  }));
  const starting = page.type === "starting" ? page.setup : null;

  useEffect(() => {
    if (starting === null) {
      return;
    }
    const controller = new AbortController();
    let isSettled = false;
    const start = async (): Promise<void> => {
      const settings = settingsOf(starting.options);
      const result = await startRelay(settings, controller.signal);
      isSettled = true;
      if (controller.signal.aborted) {
        if (!("problem" in result)) {
          await result.stop();
        }
      } else if (!("problem" in result)) {
        setPage({ relay: result, settings, type: "dashboard" });
      } else if (result.isPort) {
        const setup = askForPort(starting, result.problem);
        setPage({ setup, type: "setup" });
      } else {
        const { problem } = result;
        setPage({ problem, setup: starting, type: "problem" });
      }
    };
    void start();
    return () => {
      // The signal also stops a relay that already runs.
      if (!isSettled) {
        controller.abort();
      }
    };
  }, [starting, startRelay]);

  // Leaving the dashboard, for whatever reason, stops the relay.
  const relay = page.type === "dashboard" ? page.relay : null;
  useEffect(
    () => () => {
      void relay?.stop();
    },
    [relay]
  );

  useKeyboard(({ ctrl, name }) => {
    if (ctrl && name === "c") {
      onQuit();
    }
  });

  const content = (() => {
    switch (page.type) {
      case "setup": {
        return (
          <Setup
            hasTunnel={hasTunnel}
            onDone={(setup) => {
              setPage({ setup, type: "starting" });
            }}
            start={page.setup}
          />
        );
      }
      case "starting": {
        return (
          <StatusMessage variant="loading">Starting the relay…</StatusMessage>
        );
      }
      case "problem": {
        const { problem, setup } = page;
        return (
          <Problem
            onBack={() => {
              // When it all came from the command line, ask for all of it.
              const hasAnswers = setup.answered.length > 0;
              setPage({
                setup: hasAnswers
                  ? goBack(setup)
                  : startSetup({
                      ...options,
                      address: null,
                      port: null,
                      reach: null,
                    }),
                type: "setup",
              });
            }}
            onRetry={() => {
              setPage({ setup: { ...setup }, type: "starting" });
            }}
            problem={problem}
          />
        );
      }
      case "dashboard": {
        return (
          <Dashboard
            checkAddress={checkAddress}
            onQuit={onQuit}
            relay={page.relay}
            settings={page.settings}
          />
        );
      }
      default: {
        const unhandled: never = page;
        throw new Error(`Unhandled page: ${JSON.stringify(unhandled)}`);
      }
    }
  })();

  return (
    <AppShell hints={HINTS[page.type]} version={version}>
      {content}
    </AppShell>
  );
};
