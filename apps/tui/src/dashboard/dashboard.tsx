import { useKeyboard, useRenderer } from "@opentui/react";
import { useEffect, useState } from "react";

import { Confirm } from "@/components/ui/confirm";
import { KeyValue } from "@/components/ui/key-value";
import { Sparkline } from "@/components/ui/sparkline";
import { StatusMessage } from "@/components/ui/status-message";
import { useTheme } from "@/hooks/use-theme";

import { commandOf } from "../config/settings.ts";
import type { Settings } from "../config/settings.ts";
import type { RunningRelay } from "../relay/start-relay.ts";
import { formatUptime, startUsage, updateUsage } from "./state.ts";
import { useReachable } from "./use-reachable.ts";
import type { CheckAddress, Reachability } from "./use-reachable.ts";

const UPDATE_MS = 1000;

const ReachableStatus = ({
  reachability,
  settings,
}: {
  reachability: Reachability;
  settings: Settings;
}) => {
  switch (reachability) {
    case "checking": {
      return <StatusMessage variant="loading">Checking…</StatusMessage>;
    }
    case "reachable": {
      return <StatusMessage variant="success">Reachable</StatusMessage>;
    }
    case "unreachable": {
      return (
        <StatusMessage variant="warning">
          {settings.reach === "domain"
            ? `Doesn't answer. Check that your proxy sends WebSockets to port ${settings.port}.`
            : "Doesn't answer yet. Trying again."}
        </StatusMessage>
      );
    }
    default: {
      const unhandled: never = reachability;
      throw new Error(`Unhandled reachability: ${String(unhandled)}`);
    }
  }
};

export interface DashboardProps {
  checkAddress: CheckAddress;
  onQuit: () => void;
  relay: RunningRelay;
  settings: Settings;
}

/** What the relay does right now. Only totals: who is in a team is the team's own business. */
export const Dashboard = ({
  checkAddress,
  onQuit,
  relay,
  settings,
}: DashboardProps) => {
  const theme = useTheme();
  const renderer = useRenderer();
  const reachability = useReachable(relay.address, checkAddress);
  const [usage, setUsage] = useState(() =>
    startUsage(relay.totals(), Date.now())
  );
  const [failure, setFailure] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean | null>(null);
  const [isQuitting, setIsQuitting] = useState(false);
  const { members, messages, rooms } = usage.totals;

  useEffect(() => {
    const timer = setInterval(() => {
      setUsage((current) => updateUsage(current, relay.totals(), Date.now()));
    }, UPDATE_MS);
    return () => {
      clearInterval(timer);
    };
  }, [relay]);

  useEffect(() => {
    let isActive = true;
    const watch = async (): Promise<void> => {
      const problem = await relay.failed;
      if (isActive) {
        setFailure(problem);
      }
    };
    void watch();
    return () => {
      isActive = false;
    };
  }, [relay]);

  useKeyboard(({ ctrl, name }) => {
    // Ctrl+C is for quitting, not for copying.
    if (isQuitting || ctrl) {
      return;
    }
    if (name === "c") {
      setCopied(renderer.copyToClipboardOSC52(relay.address));
    } else if (name === "q") {
      if (relay.totals().members === 0) {
        onQuit();
      } else {
        setIsQuitting(true);
      }
    }
  });

  return (
    <>
      <box
        borderColor={theme.colors.border}
        borderStyle="rounded"
        flexDirection="column"
        flexShrink={0}
        paddingLeft={1}
        paddingRight={1}
        title=" Address "
      >
        <text fg={theme.colors.primary}>
          <b>{relay.address}</b>
        </text>
        <text fg={theme.colors.mutedForeground}>
          Everyone in the team pastes it in Western, under Settings, Fort team
          relay.
        </text>
        {copied === null ? null : (
          <StatusMessage variant={copied ? "success" : "warning"}>
            {copied
              ? "Copied. If it isn't there when you paste, select the address with the mouse."
              : "Your terminal can't copy. Select the address with the mouse."}
          </StatusMessage>
        )}
      </box>
      {failure === null ? null : (
        <StatusMessage variant="error">{failure}</StatusMessage>
      )}
      <KeyValue
        items={[
          {
            key: "Status",
            value:
              failure === null ? (
                <ReachableStatus
                  reachability={reachability}
                  settings={settings}
                />
              ) : (
                "Stopped"
              ),
          },
          {
            key: "Running for",
            value: formatUptime(usage.at - usage.startedAt),
          },
          { key: "Players", value: members },
          { key: "Teams", value: rooms },
          {
            key: "Messages",
            value: (
              <box flexDirection="row" gap={2}>
                <text fg={theme.colors.foreground}>{messages}</text>
                <Sparkline data={usage.rates} />
              </box>
            ),
          },
        ]}
      />
      {isQuitting ? (
        <Confirm
          confirmLabel="Stop the relay"
          message={`${members} ${members === 1 ? "player is" : "players are"} connected. Stop the relay?`}
          onCancel={() => {
            setIsQuitting(false);
          }}
          onConfirm={onQuit}
        />
      ) : (
        <text fg={theme.colors.muted}>
          {`Start it again without questions: ${commandOf(settings)}`}
        </text>
      )}
    </>
  );
};
