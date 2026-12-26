import { CrosshairIcon } from "@phosphor-icons/react/Crosshair";
import { HeartIcon } from "@phosphor-icons/react/Heart";
import { PercentIcon } from "@phosphor-icons/react/Percent";
import { ProhibitIcon } from "@phosphor-icons/react/Prohibit";
import { SwordIcon } from "@phosphor-icons/react/Sword";
import { gaugeText } from "@western/ui/lib/gauge";
import { capitalize, formatCompact } from "@western/ui/lib/text";

import { PlayerHealth, SIDE_NAMES, percentText } from "./battle-parts.tsx";
import { BATTLE_SIDES } from "./battle.ts";
import type { BattleSide } from "./battle.ts";
import type { PlayerColumn } from "./player-table.tsx";
import { hitRate } from "./shot-stats.ts";
import type { ShotStats } from "./shot-stats.ts";

/** What the game tells about a player before and during a battle, but not after it. */
interface Fighter {
  characterClass: string;
  damage: { max: number; min: number };
  health: number;
  level: number;
  maxHealth: number;
  town: string | null;
}

/** For the filter above a table; the game has no others. */
const CLASSES = ["adventurer", "duelist", "greenhorn", "soldier", "worker"];

export const HEALTH_ICON = <HeartIcon weight="fill" />;

export const HEALTH_COLUMN: PlayerColumn<Fighter> = {
  detail: ({ health, maxHealth }) =>
    health === 0
      ? "Passed out"
      : gaugeText({ max: maxHealth, value: health }, formatCompact),
  icon: HEALTH_ICON,
  id: "health",
  label: "Health",
  render: ({ health, maxHealth }) => (
    <PlayerHealth health={health} maxHealth={maxHealth} />
  ),
  value: ({ health }) => health,
  width: 72,
};

export const LEVEL_COLUMN: PlayerColumn<Fighter> = {
  id: "level",
  label: "Level",
  value: ({ level }) => level,
  width: 56,
};

/** Only for the filter: the class is an icon next to the name. */
export const CLASS_COLUMN: PlayerColumn<Fighter> = {
  filter: {
    options: CLASSES.map((value) => ({ label: capitalize(value), value })),
    variant: "select",
  },
  id: "class",
  isHidden: true,
  label: "Class",
  render: ({ characterClass }) => capitalize(characterClass),
  value: ({ characterClass }) => characterClass,
  width: 90,
};

/** Only for the filter, like the class. */
export const SIDE_COLUMN: PlayerColumn<{ side: BattleSide }> = {
  filter: {
    options: BATTLE_SIDES.map((value) => ({ label: SIDE_NAMES[value], value })),
    variant: "select",
  },
  id: "side",
  isHidden: true,
  label: "Side",
  render: ({ side }) => SIDE_NAMES[side],
  value: ({ side }) => side,
  width: 90,
};

/** "90–140" */
export const damageText = ({ max, min }: Fighter["damage"]): string =>
  `${formatCompact(min)}–${formatCompact(max)}`;

export const DAMAGE_COLUMN: PlayerColumn<Fighter> = {
  id: "damage",
  label: "Weapon damage",
  render: ({ damage }) => damageText(damage),
  shortLabel: "Weapon",
  value: ({ damage }) => damage.max,
  width: 84,
};

/** Also in the results, like those below. */
export const TOWN_COLUMN: PlayerColumn<Pick<Fighter, "town">> = {
  id: "town",
  label: "Town",
  value: ({ town }) => town,
  width: 120,
};

export const DAMAGE_DEALT_COLUMN: PlayerColumn<{ damageDealt: number }> = {
  icon: <SwordIcon weight="fill" />,
  id: "damage-dealt",
  label: "Damage dealt",
  shortLabel: "Dealt",
  value: ({ damageDealt }) => damageDealt,
  width: 60,
};

export const SHOT_COLUMNS: readonly PlayerColumn<
  Pick<ShotStats, "hits" | "misses">
>[] = [
  {
    icon: <CrosshairIcon weight="bold" />,
    id: "hits",
    label: "Hits",
    value: ({ hits }) => hits,
    width: 48,
  },
  {
    icon: <ProhibitIcon weight="bold" />,
    id: "misses",
    label: "Misses",
    value: ({ misses }) => misses,
    width: 48,
  },
  {
    icon: <PercentIcon weight="bold" />,
    id: "hit-rate",
    label: "Hit rate",
    render: (player) => {
      const rate = hitRate(player);
      return rate === null ? null : percentText(rate);
    },
    shortLabel: "Rate",
    value: hitRate,
    width: 54,
  },
];
