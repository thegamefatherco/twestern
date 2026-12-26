import { SLOTS } from "@western/inventory/catalog";
import type { Slot } from "@western/inventory/catalog";
import type {
  FoundItem,
  FoundOutfit,
  ItemSource,
} from "@western/inventory/find-outfit";
import type { Stat } from "@western/inventory/stats";
import { Badge } from "@western/ui/components/badge";
import { cn } from "@western/ui/lib/utils";
import type { ReactNode } from "react";

import {
  FORT_VALUE_NAMES,
  SLOT_NAMES,
  STAT_NAMES,
  formatStat,
  formatValue,
} from "./item-text.ts";
import { SetList, SuggestedSets } from "./set-list.tsx";
import type { Suggestions } from "./use-outfit.ts";

const ICON_SIZE = 40;

const Section = ({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) => (
  <section className="flex flex-col gap-2">
    <h2 className="text-sm font-medium">{title}</h2>
    {children}
  </section>
);

interface ValueRow {
  /** Part of what the user is looking for. */
  isWanted: boolean;
  key: string;
  name: string;
  now: string;
  value: string;
}

/** Values with the outfit, next to those with what is worn now. */
const ValueTable = ({ label, rows }: { label: string; rows: ValueRow[] }) => (
  <table className="w-full text-xs">
    <caption className="sr-only">{label}</caption>
    <thead className="text-muted-foreground">
      <tr className="border-b">
        <th className="py-1 text-left font-normal" scope="col">
          <span className="sr-only">Value</span>
        </th>
        <th className="py-1 text-right font-normal" scope="col">
          Worn now
        </th>
        <th className="w-24 py-1 text-right font-normal" scope="col">
          This outfit
        </th>
      </tr>
    </thead>
    <tbody>
      {rows.map(({ isWanted, key, name, now, value }) => (
        <tr className="border-b last:border-0" key={key}>
          <th
            className={cn(
              "py-1 text-left",
              isWanted ? "font-medium" : "text-muted-foreground font-normal"
            )}
            scope="row"
          >
            {name}
          </th>
          <td className="text-muted-foreground py-1 text-right tabular-nums">
            {now}
          </td>
          <td
            className={cn(
              "py-1 text-right tabular-nums",
              isWanted && "font-medium"
            )}
          >
            {value}
          </td>
        </tr>
      ))}
    </tbody>
  </table>
);

const ItemBadge = ({
  item,
  source,
}: {
  item: FoundItem;
  source: ItemSource;
}) => {
  if (item.isWorn) {
    return <Badge variant="secondary">Worn</Badge>;
  }
  // Everything is the user's own otherwise.
  return source === "all" && item.isOwned ? (
    <Badge variant="outline">Yours</Badge>
  ) : null;
};

const SlotRow = ({
  item,
  slot,
  source,
}: {
  item: FoundItem | undefined;
  slot: Slot;
  source: ItemSource;
}) => (
  <li className="flex min-h-14 items-center gap-3 border p-2">
    {item === undefined ? (
      <span aria-hidden className="bg-muted/50 size-10 shrink-0" />
    ) : (
      <img
        alt=""
        className="size-10 shrink-0 object-contain"
        height={ICON_SIZE}
        loading="lazy"
        src={item.iconUrl}
        width={ICON_SIZE}
      />
    )}
    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="text-muted-foreground text-xs">{SLOT_NAMES[slot]}</span>
      {item === undefined ? (
        <span className="text-muted-foreground text-sm">
          Nothing here helps
        </span>
      ) : (
        <span className="text-sm font-medium">
          {item.name}
          {item.upgrade > 0 ? ` +${item.upgrade}` : null}
        </span>
      )}
      {item?.setNames.map((name) => (
        <span className="text-muted-foreground truncate text-xs" key={name}>
          {name}
        </span>
      ))}
    </div>
    {item === undefined ? null : <ItemBadge item={item} source={source} />}
  </li>
);

const statRows = (
  stats: FoundOutfit["stats"],
  wanted: ReadonlySet<Stat>
): ValueRow[] =>
  stats
    .map(({ key, now, value }) => ({
      isWanted: wanted.has(key),
      key,
      name: STAT_NAMES[key],
      now: formatStat(key, now),
      value: formatStat(key, value),
    }))
    // What the user asked for comes first.
    .toSorted((a, b) => Number(b.isWanted) - Number(a.isWanted));

/** The sets that would help, if the user had them. */
export const SuggestedSection = ({
  suggestions,
  wanted,
}: {
  suggestions: Suggestions;
  wanted: ReadonlySet<Stat>;
}) => (
  <Section title="Sets that would help">
    <SuggestedSets suggestions={suggestions} wanted={wanted} />
  </Section>
);

/** An outfit: what it gives, its items, its sets and those that would make it better. */
export const OutfitView = ({
  outfit,
  source,
  suggestions,
  wanted,
}: {
  outfit: FoundOutfit;
  source: ItemSource;
  suggestions: Suggestions;
  /** The stats that count for what the user is looking for. */
  wanted: ReadonlySet<Stat>;
}) => {
  const rows = statRows(outfit.stats, wanted);
  const isFort = outfit.fort.length > 0;
  // The stats behind a fort battle's values aren't shown above, so they come with the rest.
  const others = isFort ? rows : rows.filter(({ isWanted }) => !isWanted);
  return (
    <>
      {isFort ? (
        <Section title="In the battle">
          <ValueTable
            label="Fort battle values"
            rows={outfit.fort.map(({ key, now, value }) => ({
              isWanted: true,
              key,
              name: FORT_VALUE_NAMES[key],
              now: formatValue(now),
              value: formatValue(value),
            }))}
          />
        </Section>
      ) : (
        <Section title="Your stats">
          <ValueTable
            label="The stats you picked"
            rows={rows.filter(({ isWanted }) => isWanted)}
          />
        </Section>
      )}
      <Section title="Items">
        <ul className="grid gap-2 sm:grid-cols-2">
          {SLOTS.map((slot) => (
            <SlotRow
              item={outfit.items.find((item) => item.slot === slot)}
              key={slot}
              slot={slot}
              source={source}
            />
          ))}
        </ul>
      </Section>
      {outfit.sets.length > 0 ? (
        <Section title="Set bonuses">
          <SetList sets={outfit.sets} wanted={wanted} />
        </Section>
      ) : null}
      {source === "mine" ? (
        <SuggestedSection suggestions={suggestions} wanted={wanted} />
      ) : null}
      {others.length > 0 ? (
        <details className="text-xs">
          <summary className="cursor-pointer text-sm font-medium">
            {isFort ? "All its stats" : "Everything else it gives"}
          </summary>
          <ValueTable label="Other stats" rows={others} />
        </details>
      ) : null}
    </>
  );
};
