import { EmptyState } from "@western/ui/components/empty-state";
import { Bell } from "lucide-react";

import { createServerUpdater } from "@/core/queued-update";
import { useStorageItem } from "@/core/use-storage-item";
import { useGameServer } from "@/shell/game-server";

import { BattleList } from "../upcoming-battles/battle-list.tsx";
import type { UpcomingBattle } from "../upcoming-battles/state.ts";
import { upcomingBattlesItem } from "../upcoming-battles/storage.ts";
import { AlertRow } from "./alert-row.tsx";
import { NewAlert } from "./new-alert.tsx";
import type { AlertRule } from "./rules.ts";
import type { SoundLibrary } from "./sound-library.ts";
import { SoundList } from "./sound-list.tsx";
import { alertRulesItem, alertSoundsItem } from "./storage.ts";

const updateRules = createServerUpdater(alertRulesItem, "the alerts");

const NoAlerts = ({ server }: { server: string | null }) => (
  <EmptyState
    description={
      server === null
        ? "Each world has its own alerts. Open one in The West to set them up."
        : "Add one to get a notification when it happens."
    }
    icon={Bell}
    title={server === null ? "No world open" : "No alerts yet"}
  />
);

const AlertList = ({
  battles,
  rules,
  server,
  sounds,
}: {
  battles: readonly UpcomingBattle[];
  rules: readonly AlertRule[];
  server: string;
  sounds: SoundLibrary;
}) => (
  <div className="flex flex-col gap-4 p-3">
    <p className="text-muted-foreground text-xs">
      Notifications for {server}. Cash, health, energy and levels are checked
      while the game is open in a tab, and new fort battles are found then.
    </p>
    {rules.length === 0 ? (
      <NoAlerts server={server} />
    ) : (
      <ul className="flex flex-col gap-2">
        {rules.map((rule) => (
          <AlertRow
            key={rule.id}
            onChange={(next) => {
              void updateRules(server, (current = []) =>
                current.map((entry) => (entry.id === next.id ? next : entry))
              );
            }}
            onDelete={() => {
              void updateRules(server, (current = []) =>
                current.filter(({ id }) => id !== rule.id)
              );
            }}
            onSoundChange={(soundId) => {
              void updateRules(server, (current = []) =>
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
        void updateRules(server, (current = []) => [...current, rule]);
      }}
      usedKinds={new Set(rules.map(({ kind }) => kind))}
    />
    <BattleList battles={battles} rules={rules} server={server} />
    <SoundList sounds={sounds} />
  </div>
);

/** The alerts of the world in this tab. */
export const AlertsTool = () => {
  const server = useGameServer();
  const servers = useStorageItem(alertRulesItem);
  const sounds = useStorageItem(alertSoundsItem);
  const battles = useStorageItem(upcomingBattlesItem);
  // Nothing to show yet: an empty state here would flash before the alerts.
  if (battles === undefined || servers === undefined || sounds === undefined) {
    return null;
  }
  if (server === null) {
    return <NoAlerts server={null} />;
  }
  // The key drops a half-filled new alert when the panel moves to another world.
  return (
    <AlertList
      battles={battles[server] ?? []}
      key={server}
      rules={servers[server] ?? []}
      server={server}
      sounds={sounds}
    />
  );
};
