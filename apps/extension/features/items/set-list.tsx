import type { FoundSet, SuggestedSet } from "@western/inventory/find-outfit";
import type { Stat } from "@western/inventory/stats";
import { Badge } from "@western/ui/components/badge";
import { Button } from "@western/ui/components/button";
import { LoaderCircle } from "lucide-react";
import { useState } from "react";

import {
  FORT_VALUE_NAMES,
  STAT_NAMES,
  formatChange,
  formatStat,
} from "./item-text.ts";
import type { Suggestions } from "./use-outfit.ts";

const ICON_SIZE = 24;
/** The best ones; the rest is a click away. */
const FIRST_SUGGESTIONS = 20;

const bonusText = (stats: FoundSet["stats"]): string =>
  stats
    .map(({ stat, value }) => `+${formatStat(stat, value)} ${STAT_NAMES[stat]}`)
    .join(", ");

const SetRow = ({
  set,
  wanted,
}: {
  set: FoundSet;
  wanted: ReadonlySet<Stat>;
}) => {
  const others = set.stats.filter(({ stat }) => !wanted.has(stat));
  return (
    <li className="flex flex-col gap-1 border p-2 text-xs">
      <span className="flex gap-2">
        <span className="min-w-0 flex-1 text-sm font-medium">{set.name}</span>
        <span className="text-muted-foreground shrink-0 tabular-nums">
          {set.count} of {set.size}
        </span>
      </span>
      <span>{bonusText(set.stats.filter(({ stat }) => wanted.has(stat)))}</span>
      {others.length > 0 ? (
        <details className="text-muted-foreground">
          <summary className="cursor-pointer">
            {others.length} other {others.length === 1 ? "bonus" : "bonuses"}
          </summary>
          {bonusText(others)}
        </details>
      ) : null}
    </li>
  );
};

/** The sets whose bonus an outfit gets. */
export const SetList = ({
  sets,
  wanted,
}: {
  sets: readonly FoundSet[];
  wanted: ReadonlySet<Stat>;
}) => (
  <ul className="grid gap-2">
    {sets.map((set) => (
      <SetRow key={set.key} set={set} wanted={wanted} />
    ))}
  </ul>
);

/** "+22 Attack, −1,620 Health": in a fort battle its values, otherwise the stats asked for. */
const changesText = (
  { fort, stats }: SuggestedSet,
  wanted: ReadonlySet<Stat>
): string =>
  [
    ...fort.map(({ change, key }) => ({
      name: FORT_VALUE_NAMES[key],
      text: formatChange(change),
    })),
    ...(fort.length > 0 ? [] : stats)
      .filter(({ key }) => wanted.has(key))
      .map(({ change, key }) => ({
        name: STAT_NAMES[key],
        text: formatChange(change, key),
      })),
  ]
    .flatMap(({ name, text }) => (text === null ? [] : [`${text} ${name}`]))
    .join(", ");

const SuggestedRow = ({
  set,
  wanted,
}: {
  set: SuggestedSet;
  wanted: ReadonlySet<Stat>;
}) => (
  <li className="flex flex-col gap-2 border p-2 text-xs">
    <span className="flex items-start gap-2">
      <span className="min-w-0 flex-1 text-sm font-medium">{set.name}</span>
      {set.isTradable ? (
        <Badge
          title="Players can sell these items to each other. There may be none for sale right now."
          variant="outline"
        >
          On the market
        </Badge>
      ) : null}
    </span>
    <span>{changesText(set, wanted)}</span>
    <div className="flex flex-col gap-1">
      <span className="text-muted-foreground">
        Get {set.missing.length} {set.missing.length === 1 ? "item" : "items"}:
      </span>
      <ul className="grid gap-1 sm:grid-cols-2">
        {set.missing.map(({ iconUrl, id, name }) => (
          <li className="flex min-w-0 items-center gap-2" key={id}>
            <img
              alt=""
              className="size-6 shrink-0 object-contain"
              height={ICON_SIZE}
              loading="lazy"
              src={iconUrl}
              width={ICON_SIZE}
            />
            <span className="min-w-0">{name}</span>
          </li>
        ))}
      </ul>
    </div>
  </li>
);

const Note = ({ children }: { children: string }) => (
  <p className="text-muted-foreground text-xs">{children}</p>
);

/** Sets the user doesn't have all of, that would make the outfit better: the best first. */
export const SuggestedSets = ({
  suggestions,
  wanted,
}: {
  suggestions: Suggestions;
  wanted: ReadonlySet<Stat>;
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  if (suggestions === "searching") {
    return (
      <p className="text-muted-foreground flex items-center gap-2 text-xs">
        <LoaderCircle
          aria-hidden
          className="size-4 animate-spin motion-reduce:animate-none"
        />
        Looking for sets…
      </p>
    );
  }
  if (suggestions === "failed") {
    return (
      <Note>Could not look for more sets. Reload the game and try again.</Note>
    );
  }
  if (suggestions.length === 0) {
    return <Note>No other set would improve this outfit.</Note>;
  }
  const shown = isExpanded
    ? suggestions
    : suggestions.slice(0, FIRST_SUGGESTIONS);
  return (
    <>
      <Note>
        You are missing items from these sets. Each shows how your whole outfit
        would change.
      </Note>
      <ul className="grid gap-2">
        {shown.map((set) => (
          <SuggestedRow key={set.key} set={set} wanted={wanted} />
        ))}
      </ul>
      {suggestions.length > FIRST_SUGGESTIONS ? (
        <Button
          aria-expanded={isExpanded}
          className="self-start"
          onClick={() => {
            setIsExpanded((current) => !current);
          }}
          size="sm"
          variant="outline"
        >
          {isExpanded ? "Show fewer" : "Show more"}
        </Button>
      ) : null}
    </>
  );
};
