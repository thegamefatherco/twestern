import { HeartIcon } from "@phosphor-icons/react/Heart";
import { SmileyXEyesIcon } from "@phosphor-icons/react/SmileyXEyes";
import { WarningIcon } from "@phosphor-icons/react/Warning";
import { Gauge } from "@western/ui/components/gauge";
import { Progress } from "@western/ui/components/progress";
import { gaugePercent, gaugeText } from "@western/ui/lib/gauge";
import { capitalize, formatCompact, formatNumber } from "@western/ui/lib/text";
import { cn } from "@western/ui/lib/utils";
import type { ReactNode } from "react";

import type { BattleSide } from "./battle.ts";
import { ClassIcon, SideIcon } from "./game-icon.tsx";
import type { BattleWarning, PlayerWarning, SideSummary } from "./summary.ts";

const PERCENT = 100;

export const SIDE_NAMES: Readonly<Record<BattleSide, string>> = {
  attack: "Attackers",
  defense: "Defenders",
};

const WARNING_TEXTS: Readonly<Record<BattleWarning["id"], string>> = {
  away: "not at the fort",
  "low-health": "under half health",
  "no-position": "without a position",
  offline: "offline on your side",
};

/** "75%" for 0.75. */
export const percentText = (share: number): string =>
  `${Math.round(share * PERCENT)}%`;

/** A number in short, such as "1.24k", with all of it in the tooltip. */
export const ShortNumber = ({ value }: { value: number }) => (
  <span title={formatNumber(value)}>{formatCompact(value)}</span>
);

export const Section = ({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) => (
  <section className="flex min-w-0 flex-col gap-2">
    <h2 className="text-sm font-medium">{title}</h2>
    {children}
  </section>
);

/** The map with the table below it, or next to it when there is room for both. */
export const MapAndTable = ({
  map,
  table,
}: {
  /** `null` without a map; the table then gets all the room. */
  map: ReactNode;
  table: ReactNode;
}) => (
  <div
    className={cn(
      "flex flex-col gap-4",
      map !== null &&
        "@min-[64rem]/battle:grid @min-[64rem]/battle:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @min-[64rem]/battle:items-start"
    )}
  >
    {map === null ? null : (
      // Below the tool's own header, which is sticky too.
      <div className="@min-[64rem]/battle:sticky @min-[64rem]/battle:top-14">
        {map}
      </div>
    )}
    {table}
  </div>
);

export const Facts = ({ children }: { children: ReactNode }) => (
  <dl className="flex flex-wrap gap-x-6 gap-y-2 text-xs">{children}</dl>
);

/** The health of one player, for a table cell. */
export const PlayerHealth = ({
  health,
  maxHealth,
}: {
  health: number;
  maxHealth: number;
}) => {
  const gauge = { max: maxHealth, value: health };
  const isOut = health === 0;
  const text = isOut ? "Passed out" : gaugeText(gauge);
  return (
    <Progress
      aria-label="Health"
      className="gap-0.5"
      getAriaValueText={() => text}
      title={text}
      value={gaugePercent(gauge)}
    >
      <span aria-hidden className="flex w-full items-center gap-1">
        {isOut ? (
          <SmileyXEyesIcon className="size-3.5 shrink-0" />
        ) : (
          <HeartIcon
            className="text-destructive size-3.5 shrink-0"
            weight="fill"
          />
        )}
        <span className="truncate">
          {isOut ? "Out" : formatCompact(health)}
          {isOut ? null : (
            // The bar and the tooltip tell enough where there is no room.
            <span className="text-muted-foreground hidden @min-[75rem]/table:inline">
              {" "}
              / {formatCompact(maxHealth)}
            </span>
          )}
        </span>
      </span>
    </Progress>
  );
};

const SIGN_TEXTS: Readonly<Record<PlayerWarning, string>> = {
  away: "Not at the fort",
  "low-health": "Under half health",
};

/** One sign for everything that is wrong with a player; nothing when all is well. */
export const WarningSign = ({
  warnings,
}: {
  warnings: readonly PlayerWarning[];
}) => {
  if (warnings.length === 0) {
    return null;
  }
  const text = warnings.map((warning) => SIGN_TEXTS[warning]).join(". ");
  return (
    <span aria-label={text} className="shrink-0" role="img" title={text}>
      <WarningIcon
        aria-hidden
        className="text-destructive size-3.5"
        weight="fill"
      />
    </span>
  );
};

/** The two sides next to each other, in a narrow panel too. */
export const SideBoxes = ({ children }: { children: ReactNode }) => (
  <div className="grid grid-cols-2 gap-2">{children}</div>
);

/** The box of one side, with its health and whatever else is known about it. */
export const SideBox = ({
  children,
  health,
  maxHealth,
  playerCount,
  side,
  title,
}: {
  children?: ReactNode;
  health: number;
  maxHealth: number;
  /** The players in words, such as "40 of 50 standing". */
  playerCount: string;
  side: BattleSide;
  title: string;
}) => (
  <section
    className={cn(
      "flex min-w-0 flex-col gap-2 border border-t-2 p-2 text-xs",
      side === "attack" ? "border-t-side-attack" : "border-t-side-defense"
    )}
  >
    <div className="flex flex-wrap items-center justify-between gap-x-3">
      <h2 className="flex items-center gap-1.5 text-sm font-medium">
        <SideIcon isDecorative side={side} />
        {title}
      </h2>
      <p className="text-muted-foreground tabular-nums">{playerCount}</p>
    </div>
    <Gauge
      format={formatCompact}
      label={
        <span className="flex items-center gap-1">
          <HeartIcon
            aria-hidden
            className="text-destructive size-3.5"
            weight="fill"
          />
          Health
        </span>
      }
      max={maxHealth}
      value={health}
    />
    {children}
  </section>
);

/** One side at a glance: its players, health and classes. */
export const SideCard = ({
  playerCount,
  side,
  summary,
  title,
}: {
  playerCount: string;
  side: BattleSide;
  summary: SideSummary;
  title: string;
}) => (
  <SideBox
    health={summary.health}
    maxHealth={summary.maxHealth}
    playerCount={playerCount}
    side={side}
    title={title}
  >
    <ul className="flex flex-wrap items-center gap-x-3 gap-y-1 tabular-nums">
      {summary.classes.map(({ characterClass, count, health }) => {
        const share = summary.health > 0 ? health / summary.health : 0;
        const name = capitalize(characterClass);
        return (
          <li
            className="flex items-center gap-1"
            key={characterClass}
            title={`${name}: ${count}, with ${percentText(share)} of the health`}
          >
            <ClassIcon characterClass={characterClass} isDecorative />
            <span className="sr-only">{name}</span>
            {count}
          </li>
        );
      })}
      <li className="text-muted-foreground ml-auto">
        Average level {summary.averageLevel}
      </li>
    </ul>
  </SideBox>
);

/** Who needs attention; each line opens to the names. */
export const Warnings = ({
  warnings,
}: {
  warnings: readonly BattleWarning[];
}) =>
  warnings.length === 0 ? null : (
    <Section title="Needs attention">
      <ul className="flex flex-wrap items-start gap-1 text-xs">
        {warnings.map(({ id, names }) => (
          <li className="grow border px-2 py-1" key={id}>
            <details>
              <summary className="cursor-pointer">
                <WarningIcon
                  aria-hidden
                  className="text-destructive mr-1.5 inline size-3.5 align-text-bottom"
                  weight="fill"
                />
                <span className="font-medium tabular-nums">{names.length}</span>{" "}
                {WARNING_TEXTS[id]}
              </summary>
              <p className="text-muted-foreground pt-1.5">{names.join(", ")}</p>
            </details>
          </li>
        ))}
      </ul>
    </Section>
  );
