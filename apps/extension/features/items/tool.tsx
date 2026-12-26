import type { Catalog } from "@western/inventory/catalog";
import type {
  ItemSource,
  OutfitGoal,
  OutfitRequest,
} from "@western/inventory/find-outfit";
import { FORT_ROLES, fortStatsOf } from "@western/inventory/fort-battle";
import type { FortSide } from "@western/inventory/fort-battle";
import { STATS } from "@western/inventory/stats";
import type { Stat } from "@western/inventory/stats";
import { EmptyState } from "@western/ui/components/empty-state";
import { cn } from "@western/ui/lib/utils";
import { LoaderCircle, Shirt, TriangleAlert } from "lucide-react";
import { useMemo } from "react";

import { createServerUpdater } from "@/core/queued-update";
import { useStorageItem } from "@/core/use-storage-item";
import { useGameServer } from "@/shell/game-server";
import { useServerItem } from "@/shell/use-server-item";

import { marketOf, readStoredCatalog } from "./catalogs.ts";
import { ChoiceToggle } from "./choice-toggle.tsx";
import {
  DEFAULT_CHOICES,
  addStat,
  goalOf,
  removeStat,
  setWeight,
} from "./choices.ts";
import type { FinderChoices } from "./choices.ts";
import { ROLE_TEXTS } from "./item-text.ts";
import { OutfitView, SuggestedSection } from "./outfit-view.tsx";
import { StatList } from "./stat-list.tsx";
import { finderChoicesItem, gearItem, itemCatalogsItem } from "./storage.ts";
import type { StoredGear } from "./storage.ts";
import { useOutfit } from "./use-outfit.ts";

const updateChoices = createServerUpdater(finderChoicesItem, "the item finder");

const GOALS = [
  { label: "Stats", value: "stats" },
  { label: "Fort battle", value: "fort" },
] as const satisfies readonly { label: string; value: OutfitGoal["type"] }[];

const SOURCES = [
  { label: "My items", value: "mine" },
  { label: "All items", value: "all" },
] as const satisfies readonly { label: string; value: ItemSource }[];

const SIDES = [
  { label: "Attacking", value: "attack" },
  { label: "Defending", value: "defense" },
] as const satisfies readonly { label: string; value: FortSide }[];

const ROLES = FORT_ROLES.map((role) => ({
  label: ROLE_TEXTS[role].label,
  value: role,
}));

type Change = (update: (choices: FinderChoices) => FinderChoices) => void;

const FortChoices = ({
  choices: { role, side },
  onChange,
}: {
  choices: FinderChoices;
  onChange: Change;
}) => (
  <div className="flex flex-col gap-2">
    <ChoiceToggle
      label="Side"
      onChange={(next) => {
        onChange((choices) => ({ ...choices, side: next }));
      }}
      options={SIDES}
      value={side}
    />
    <ChoiceToggle
      label="Role"
      onChange={(next) => {
        onChange((choices) => ({ ...choices, role: next }));
      }}
      options={ROLES}
      value={role}
    />
    <p className="text-muted-foreground text-xs">{ROLE_TEXTS[role].hint}</p>
  </div>
);

const Choices = ({
  choices,
  onChange,
}: {
  choices: FinderChoices;
  onChange: Change;
}) => (
  <div className="flex max-w-xl flex-col gap-2">
    <ChoiceToggle
      label="Pick from"
      onChange={(source) => {
        onChange((current) => ({ ...current, source }));
      }}
      options={SOURCES}
      value={choices.source}
    />
    <ChoiceToggle
      label="Look for"
      onChange={(goal) => {
        onChange((current) => ({ ...current, goal }));
      }}
      options={GOALS}
      value={choices.goal}
    />
    {choices.goal === "fort" ? (
      <FortChoices choices={choices} onChange={onChange} />
    ) : (
      <StatList
        onAdd={(stat) => {
          onChange((current) => addStat(current, stat));
        }}
        onRemove={(stat) => {
          onChange((current) => removeStat(current, stat));
        }}
        onWeightChange={(stat, weight) => {
          onChange((current) => setWeight(current, stat, weight));
        }}
        stats={choices.stats}
      />
    )}
  </div>
);

/** The stats that count for a goal. */
const wantedStats = (goal: OutfitGoal): ReadonlySet<Stat> =>
  new Set(
    goal.type === "fort"
      ? fortStatsOf(goal.side)
      : STATS.filter((stat) => goal.weights[stat] !== undefined)
  );

const Searching = () => (
  <div className="text-muted-foreground flex items-center justify-center gap-2 p-8 text-xs">
    <LoaderCircle
      aria-hidden
      className="size-4 animate-spin motion-reduce:animate-none"
    />
    Searching…
  </div>
);

const Result = ({ request }: { request: OutfitRequest }) => {
  const search = useOutfit(request);
  if (search.status === "failed") {
    return (
      <EmptyState
        description="Reload the game's page to read your items again, then try once more."
        icon={TriangleAlert}
        title="The search didn't work"
      />
    );
  }
  const { outfit, status, suggestions } = search;
  if (outfit === null) {
    return <Searching />;
  }
  const wanted = wantedStats(request.goal);
  if (outfit.items.length === 0 && status === "found") {
    return (
      <>
        <EmptyState
          description={
            request.source === "mine"
              ? "Nothing you own and can wear raises these stats. Try All items."
              : "No item you can wear raises these stats. Pick others."
          }
          icon={Shirt}
          title="No items found"
        />
        {request.source === "mine" ? (
          <SuggestedSection suggestions={suggestions} wanted={wanted} />
        ) : null}
      </>
    );
  }
  return (
    <div
      aria-busy={status === "searching"}
      className={cn(
        "flex flex-col gap-4 transition-opacity",
        status === "searching" && "opacity-50"
      )}
    >
      <OutfitView
        outfit={outfit}
        source={request.source}
        suggestions={suggestions}
        wanted={wanted}
      />
    </div>
  );
};

const Finder = ({
  catalog,
  choices,
  server,
  stored: { build, gear },
}: {
  catalog: Catalog;
  choices: FinderChoices;
  server: string;
  stored: StoredGear;
}) => {
  // Each new object starts a search.
  const request = useMemo((): OutfitRequest | null => {
    const goal = goalOf(choices);
    return goal === null
      ? null
      : { build, catalog, gear, goal, source: choices.source };
  }, [build, catalog, choices, gear]);
  return (
    <>
      <Choices
        choices={choices}
        onChange={(update) => {
          void updateChoices(server, (current = DEFAULT_CHOICES) =>
            update(current)
          );
        }}
      />
      {request === null ? (
        <EmptyState
          description="Add the stats you want more of, and the best outfit for them shows up here."
          icon={Shirt}
          title="No stats picked"
        />
      ) : (
        <Result request={request} />
      )}
    </>
  );
};

export const ItemsTool = () => {
  const server = useGameServer();
  const catalogs = useStorageItem(itemCatalogsItem);
  const stored = useServerItem(gearItem);
  const choices = useServerItem(finderChoicesItem);
  const storedCatalog =
    server === null ? undefined : catalogs?.[marketOf(server)];
  // Over 2 MB of text: read again only when it changes.
  const catalog = useMemo(
    () =>
      storedCatalog === undefined ? null : readStoredCatalog(storedCatalog),
    [storedCatalog]
  );
  // Nothing to show yet: an empty state here would flash before the finder.
  if (catalogs === undefined || stored === undefined || choices === undefined) {
    return null;
  }
  if (server === null || stored === null || catalog === null) {
    return (
      <EmptyState
        description="Open a world in The West, or reload its page if it is already open."
        icon={Shirt}
        title="No items yet"
      />
    );
  }
  return (
    <div className="flex flex-col gap-4 p-3">
      <Finder
        catalog={catalog}
        choices={choices ?? DEFAULT_CHOICES}
        server={server}
        stored={stored}
      />
    </div>
  );
};
