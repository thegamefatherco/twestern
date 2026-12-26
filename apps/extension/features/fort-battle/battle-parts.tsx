import { Fact } from "@western/ui/components/fact";
import { Gauge } from "@western/ui/components/gauge";
import { Progress } from "@western/ui/components/progress";
import { gaugePercent, gaugeText } from "@western/ui/lib/gauge";
import { capitalize } from "@western/ui/lib/text";
import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

import type { BattleSide } from "./battle.ts";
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

/** The health of one player, for a table cell. */
export const PlayerHealth = ({
  health,
  maxHealth,
}: {
  health: number;
  maxHealth: number;
}) => {
  const gauge = { max: maxHealth, value: health };
  const text = health === 0 ? "Passed out" : gaugeText(gauge);
  return (
    <Progress
      aria-label="Health"
      className="gap-1"
      getAriaValueText={() => text}
      value={gaugePercent(gauge)}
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

/** The box of one side; they are next to each other when there is room. */
export const SideBox = ({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) => (
  <section className="flex min-w-0 flex-1 basis-56 flex-col gap-3 border p-3">
    <h2 className="text-sm font-medium">{title}</h2>
    {children}
  </section>
);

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
  <SideBox title={title}>
    <Facts>
      <Fact label="Players">{playerCount}</Fact>
      <Fact label="Average level">{summary.averageLevel}</Fact>
    </Facts>
    <Gauge label="Health" max={summary.maxHealth} value={summary.health} />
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
