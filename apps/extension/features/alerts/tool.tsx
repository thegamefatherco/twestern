import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@western/ui/components/empty";
import { Bell } from "lucide-react";

import { createQueuedUpdater } from "@/core/queued-update";
import { useStorageItem } from "@/core/use-storage-item";
import { useGameServer } from "@/shell/game-server";

import { AlertRow } from "./alert-row.tsx";
import { NewAlert } from "./new-alert.tsx";
import type { AlertRule } from "./rules.ts";
import type { SoundLibrary } from "./sound-library.ts";
import { SoundList } from "./sound-list.tsx";
import { alertRulesItem, alertSoundsItem } from "./storage.ts";

const updateAllRules = createQueuedUpdater(alertRulesItem, "the alerts");

const updateRules = (
  server: string,
  update: (rules: AlertRule[]) => AlertRule[]
): void => {
  void updateAllRules((servers) => ({
    ...servers,
    [server]: update(servers[server] ?? []),
  }));
};

const NoAlerts = ({ server }: { server: string | null }) => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <Bell aria-hidden />
      </EmptyMedia>
      <EmptyTitle>
        {server === null ? "No world open" : "No alerts yet"}
      </EmptyTitle>
      <EmptyDescription>
        {server === null
          ? "Each world has its own alerts. Open one in The West to set them up."
          : "Add one to get a notification when it happens."}
      </EmptyDescription>
    </EmptyHeader>
  </Empty>
);

const AlertList = ({
  rules,
  server,
  sounds,
}: {
  rules: readonly AlertRule[];
  server: string;
  sounds: SoundLibrary;
}) => (
  <div className="flex flex-col gap-4 p-3">
    <p className="text-muted-foreground text-xs">
      Notifications for {server}. Cash, health, energy and levels are checked
      while the game is open in a tab.
    </p>
    {rules.length === 0 ? (
      <NoAlerts server={server} />
    ) : (
      <ul className="flex flex-col gap-2">
        {rules.map((rule) => (
          <AlertRow
            key={rule.id}
            onChange={(next) => {
              updateRules(server, (current) =>
                current.map((entry) => (entry.id === next.id ? next : entry))
              );
            }}
            onDelete={() => {
              updateRules(server, (current) =>
                current.filter(({ id }) => id !== rule.id)
              );
            }}
            onSoundChange={(soundId) => {
              updateRules(server, (current) =>
                current.map((entry) =>
                  entry.id === rule.id ? { ...entry, soundId } : entry
                )
              );
            }}
            rule={rule}
            sounds={sounds}
          />
        ))}
      </ul>
    )}
    <NewAlert
      onAdd={(rule) => {
        updateRules(server, (current) => [...current, rule]);
      }}
      usedKinds={new Set(rules.map(({ kind }) => kind))}
    />
    <SoundList sounds={sounds} />
  </div>
);

/** The alerts of the world in this tab. */
export const AlertsTool = () => {
  const server = useGameServer();
  const servers = useStorageItem(alertRulesItem);
  const sounds = useStorageItem(alertSoundsItem);
  // Nothing to show yet: an empty state here would flash before the alerts.
  if (servers === undefined || sounds === undefined) {
    return null;
  }
  if (server === null) {
    return <NoAlerts server={null} />;
  }
  // The key drops a half-filled new alert when the panel moves to another world.
  return (
    <AlertList
      key={server}
      rules={servers[server] ?? []}
      server={server}
      sounds={sounds}
    />
  );
};
