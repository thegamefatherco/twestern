import { CrosshairIcon } from "@phosphor-icons/react/Crosshair";
import { HeartIcon } from "@phosphor-icons/react/Heart";
import { PercentIcon } from "@phosphor-icons/react/Percent";
import { ProhibitIcon } from "@phosphor-icons/react/Prohibit";
import { SwordIcon } from "@phosphor-icons/react/Sword";
import { gaugeText } from "@western/ui/lib/gauge";
import { capitalize, formatCompact, formatNumber } from "@western/ui/lib/text";

import { PlayerHealth, SIDE_NAMES } from "./battle-parts.tsx";
import { BATTLE_SIDES } from "./battle.ts";
import type { BattleSide, FortMap } from "./battle.ts";
import { sectorNameAt } from "./map-layout.ts";
import { ROLE_ICONS, ROLE_NAMES } from "./role-icon.tsx";
import { PLAYER_ROLES } from "./roles.ts";
import type { PlayerScores } from "./roles.ts";
import { hitRate } from "./shot-stats.ts";
import type { ShotStats } from "./shot-stats.ts";
import { RANGE_FILTER } from "./table-columns.tsx";
import type { PlayerColumn } from "./table-columns.tsx";

/** What the game tells about a player before and during a battle, but not after it. */
interface Fighter {
  characterClass: string;
  damage: { max: number; min: number };
  health: number;
  level: number;
  maxHealth: number;
}

/** For the filter above a table; the game has no others. */
const CLASSES = ["adventurer", "duelist", "greenhorn", "soldier", "worker"];

const PERCENT = 100;

export const HEALTH_ICON = <HeartIcon weight="fill" />;

export const HEALTH_COLUMN: PlayerColumn<
  Pick<Fighter, "health" | "maxHealth">
> = {
  detail: ({ health, maxHealth }) =>
    health === 0
      ? `Passed out (0 / ${formatNumber(maxHealth)})`
      : gaugeText({ max: maxHealth, value: health }),
  filter: RANGE_FILTER,
  group: "health",
  icon: HEALTH_ICON,
  id: "health",
  label: "Health",
  render: ({ health, maxHealth }) => (
    <PlayerHealth health={health} maxHealth={maxHealth} />
  ),
  value: ({ health }) => health,
  width: 84,
};

export const LEVEL_COLUMN: PlayerColumn<{ level?: number }> = {
  filter: RANGE_FILTER,
  group: "player",
  id: "level",
  label: "Level",
  value: ({ level }) => level ?? null,
  width: 60,
};

/** Only for the filter and to sort by: the class is an icon next to the name. */
export const CLASS_COLUMN: PlayerColumn<{ characterClass?: string }> = {
  filter: {
    options: CLASSES.map((value) => ({ label: capitalize(value), value })),
    variant: "select",
  },
  id: "class",
  isHidden: true,
  label: "Class",
  render: ({ characterClass }) =>
    characterClass === undefined ? null : capitalize(characterClass),
  value: ({ characterClass }) => characterClass ?? null,
  width: 90,
};

/** Only for the filter and to sort by, like the class. */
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

const STATUS_NAMES = {
  offline: "Offline",
  out: "Passed out",
  standing: "Standing",
} as const;

type Status = keyof typeof STATUS_NAMES;

/** Only for the filter and to sort by: whether someone can still act in the battle. */
export const statusColumn = <T,>(
  statuses: readonly Status[],
  statusOf: (player: T) => Status
): PlayerColumn<T> => ({
  filter: {
    options: statuses.map((value) => ({ label: STATUS_NAMES[value], value })),
    variant: "select",
  },
  id: "status",
  isHidden: true,
  label: "Status",
  render: (player) => STATUS_NAMES[statusOf(player)],
  value: statusOf,
  width: 90,
});

const TankIcon = ROLE_ICONS.tank;
const DamageDealerIcon = ROLE_ICONS.damage;

/** What players stand out as: an icon next to the name, so these are for the filters and to sort by. */
export const ROLE_COLUMNS: readonly PlayerColumn<PlayerScores>[] = [
  {
    filter: {
      options: PLAYER_ROLES.map((value) => ({
        label: ROLE_NAMES[value],
        value,
      })),
      variant: "select",
    },
    id: "role",
    isHidden: true,
    label: "Role",
    render: ({ role }) => (role === null ? null : ROLE_NAMES[role]),
    value: ({ role }) => role,
    width: 110,
  },
  {
    filter: RANGE_FILTER,
    group: "role",
    icon: <TankIcon weight="fill" />,
    id: "tank-score",
    isHidden: true,
    label: "Tank score",
    value: ({ tankScore }) => tankScore,
    width: 96,
  },
  {
    filter: RANGE_FILTER,
    group: "role",
    icon: <DamageDealerIcon weight="fill" />,
    id: "damage-score",
    isHidden: true,
    label: "Damage score",
    value: ({ damageScore }) => damageScore,
    width: 114,
  },
];

export const DAMAGE_COLUMN: PlayerColumn<Pick<Fighter, "damage">> = {
  detail: ({ damage: { max, min } }) =>
    `${formatNumber(min)}–${formatNumber(max)}`,
  filter: RANGE_FILTER,
  group: "damage",
  id: "damage",
  label: "Weapon",
  render: ({ damage: { max, min } }) =>
    `${formatCompact(min)}–${formatCompact(max)}`,
  value: ({ damage }) => damage.max,
  width: 88,
};

/** Also in the results, like those below. */
export const TOWN_COLUMN: PlayerColumn<{ town: string | null }> = {
  group: "player",
  id: "town",
  label: "Town",
  value: ({ town }) => town,
  width: 120,
};

/** With a filter for the towns in the battle. */
export const townColumn = (towns: readonly string[]): typeof TOWN_COLUMN => ({
  ...TOWN_COLUMN,
  filter: {
    isSecondary: true,
    options: towns.map((town) => ({ label: town, value: town })),
    variant: "select",
  },
});

const byNumberInName = new Intl.Collator("en", { numeric: true }).compare;

/** Where everyone stands. The details say it in their first line. */
export const sectorColumn = (
  map: FortMap
): PlayerColumn<{ cell: number | null }> => ({
  filter: {
    isSecondary: true,
    options: [...new Set(Object.values(map.labels))]
      .toSorted(byNumberInName)
      .map((name) => ({ label: name, value: name })),
    variant: "select",
  },
  id: "sector",
  label: "Sector",
  value: ({ cell }) => sectorNameAt(map, cell) ?? null,
  width: 64,
});

export const DAMAGE_DEALT_COLUMN: PlayerColumn<{ damageDealt: number }> = {
  filter: RANGE_FILTER,
  group: "damage",
  icon: <SwordIcon weight="fill" />,
  id: "damage-dealt",
  label: "Damage dealt",
  shortLabel: "Dealt",
  value: ({ damageDealt }) => damageDealt,
  width: 84,
};

export const SHOT_COLUMNS: readonly PlayerColumn<
  Pick<ShotStats, "hits" | "misses">
>[] = [
  {
    filter: RANGE_FILTER,
    group: "shots",
    icon: <CrosshairIcon weight="bold" />,
    id: "hits",
    label: "Hits",
    value: ({ hits }) => hits,
    width: 64,
  },
  {
    filter: RANGE_FILTER,
    group: "shots",
    icon: <ProhibitIcon weight="bold" />,
    id: "misses",
    label: "Misses",
    value: ({ misses }) => misses,
    width: 78,
  },
  {
    filter: { ...RANGE_FILTER, unit: "%" },
    group: "shots",
    icon: <PercentIcon weight="bold" />,
    id: "hit-rate",
    label: "Hit rate",
    render: (player) => {
      const rate = hitRate(player);
      return rate === null ? null : `${Math.round(rate * PERCENT)}%`;
    },
    value: (player) => {
      const rate = hitRate(player);
      return rate === null ? null : Math.round(rate * PERCENT);
    },
    width: 82,
  },
];
