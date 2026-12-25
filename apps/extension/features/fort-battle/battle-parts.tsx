import { Progress, ProgressLabel } from "@western/ui/components/progress";
import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

import type { BattleSide } from "./messages.ts";
import type { BattleWarning, PlayerWarning, SideSummary } from "./summary.ts";

const PERCENT = 100;
const NUMBER = new Intl.NumberFormat("en");

export const SIDE_NAMES: Readonly<Record<BattleSide, string>> = {
  attack: "Attackers",
  defense: "Defenders",
};

export const formatNumber = (value: number): string => NUMBER.format(value);

/** The game's keys for classes, as words. */
export const capitalize = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** For the filter above a table; the game has no others. */
export const CLASS_FILTER = {
  options: ["adventurer", "duelist", "greenhorn", "soldier", "worker"].map(
    (value) => ({ label: capitalize(value), value })
  ),
  variant: "select" as const,
};

const WARNING_TEXTS: Readonly<Record<BattleWarning["id"], string>> = {
  away: "not at the fort",
  "low-health": "under half health",
  "no-position": "without a position",
  offline: "offline on your side",
};

export const Section = ({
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

export const Facts = ({ children }: { children: ReactNode }) => (
  <dl className="grid grid-cols-2 gap-2 text-xs">{children}</dl>
);

export const Fact = ({
  children,
  label,
}: {
  children: ReactNode;
  label: string;
}) => (
  <div className="flex min-w-0 flex-col">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="text-sm font-medium tabular-nums">{children}</dd>
  </div>
);

interface HealthProps {
  health: number;
  maxHealth: number;
}

const healthText = ({ health, maxHealth }: HealthProps): string =>
  `${formatNumber(health)} / ${formatNumber(maxHealth)}`;

const healthPercent = ({ health, maxHealth }: HealthProps): number =>
  maxHealth > 0 ? Math.min(health / maxHealth, 1) * PERCENT : 0;

/** The health of a whole side. */
export const HealthBar = (props: HealthProps) => {
  const text = healthText(props);
  return (
    <Progress
      className="gap-x-3 gap-y-1.5"
      getAriaValueText={() => text}
      value={healthPercent(props)}
    >
      <ProgressLabel>Health</ProgressLabel>
      <span
        aria-hidden
        className="text-muted-foreground ml-auto text-xs tabular-nums"
      >
        {text}
      </span>
    </Progress>
  );
};

/** The health of one player, for a table cell. */
export const PlayerHealth = (props: HealthProps) => {
  const text = props.health === 0 ? "Passed out" : healthText(props);
  return (
    <Progress
      aria-label="Health"
      className="gap-1"
      getAriaValueText={() => text}
      value={healthPercent(props)}
    >
      <span aria-hidden className="w-full truncate">
        {text}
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
      <TriangleAlert aria-hidden className="text-destructive size-3.5" />
    </span>
  );
};

/** One side at a glance: its players, health and classes. */
export const SideCard = ({
  playerCount,
  summary,
  title,
}: {
  /** The players in words, such as "40 of 50 standing". */
  playerCount: string;
  summary: SideSummary;
  title: string;
}) => (
  <section className="flex min-w-0 flex-1 basis-56 flex-col gap-3 border p-3">
    <h2 className="text-sm font-medium">{title}</h2>
    <Facts>
      <Fact label="Players">{playerCount}</Fact>
      <Fact label="Average level">{summary.averageLevel}</Fact>
    </Facts>
    <HealthBar health={summary.health} maxHealth={summary.maxHealth} />
    <ul className="flex flex-col gap-1 text-xs">
      {summary.classes.map(({ characterClass, count, health }) => (
        <li className="flex justify-between gap-2" key={characterClass}>
          <span>
            {capitalize(characterClass)}{" "}
            <span className="font-medium tabular-nums">{count}</span>
          </span>
          <span className="text-muted-foreground tabular-nums">
            {summary.health > 0
              ? Math.round((health / summary.health) * PERCENT)
              : 0}
            % of health
          </span>
        </li>
      ))}
    </ul>
  </section>
);

/** Who needs attention; each line opens to the names. */
export const Warnings = ({
  warnings,
}: {
  warnings: readonly BattleWarning[];
}) =>
  warnings.length === 0 ? null : (
    <Section title="Needs attention">
      <ul className="flex flex-col gap-1 text-xs">
        {warnings.map(({ id, names }) => (
          <li className="border px-2 py-1.5" key={id}>
            <details>
              <summary className="cursor-pointer">
                <TriangleAlert
                  aria-hidden
                  className="text-destructive mr-1.5 inline size-3.5 align-text-bottom"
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
