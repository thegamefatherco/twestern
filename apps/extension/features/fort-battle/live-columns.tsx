import { ClockCounterClockwiseIcon } from "@phosphor-icons/react/ClockCounterClockwise";
import { TrophyIcon } from "@phosphor-icons/react/Trophy";

import type { FortMap } from "./battle.ts";
import {
  CLASS_COLUMN,
  DAMAGE_COLUMN,
  DAMAGE_DEALT_COLUMN,
  HEALTH_COLUMN,
  LEVEL_COLUMN,
  ROLE_COLUMNS,
  SHOT_COLUMNS,
  SIDE_COLUMN,
  TOWN_COLUMN,
  sectorColumn,
  statusColumn,
  townColumn,
} from "./fighter-columns.tsx";
import { LeadershipIcon } from "./game-icon.tsx";
import type { ScoredPlayer } from "./roles.ts";
import { isStanding } from "./summary.ts";
import { RANGE_FILTER } from "./table-columns.tsx";
import type { PlayerColumn } from "./table-columns.tsx";

const FIGHTING_COLUMNS: readonly PlayerColumn<ScoredPlayer>[] = [
  HEALTH_COLUMN,
  DAMAGE_DEALT_COLUMN,
  {
    group: "damage",
    icon: <ClockCounterClockwiseIcon weight="bold" />,
    id: "last-hit",
    label: "Last hit",
    value: ({ lastHit }) => lastHit,
    width: 82,
  },
  {
    filter: RANGE_FILTER,
    group: "damage",
    icon: <TrophyIcon weight="fill" />,
    id: "biggest-hit",
    label: "Biggest hit",
    shortLabel: "Biggest",
    value: ({ biggestHit }) => biggestHit,
    width: 82,
  },
  ...SHOT_COLUMNS,
  ...ROLE_COLUMNS,
  LEVEL_COLUMN,
  {
    group: "player",
    icon: <LeadershipIcon />,
    id: "leadership",
    label: "Leadership",
    shortLabel: "Lead",
    value: ({ leadership }) => leadership,
    width: 74,
  },
  DAMAGE_COLUMN,
];

/** Everything known about a player after a round, for the details at the map. */
export const LIVE_DETAILS: readonly PlayerColumn<ScoredPlayer>[] = [
  ...FIGHTING_COLUMNS,
  TOWN_COLUMN,
];

const STATUS_COLUMN = statusColumn(
  ["standing", "offline", "out"],
  (player: ScoredPlayer) => {
    if (!isStanding(player)) {
      return "out";
    }
    return player.isOnline ? "standing" : "offline";
  }
);

/** The same for the table, with filters for the sectors and towns of the battle. */
export const liveColumns = (
  map: FortMap | null,
  towns: readonly string[]
): PlayerColumn<ScoredPlayer>[] => [
  SIDE_COLUMN,
  CLASS_COLUMN,
  STATUS_COLUMN,
  ...(map === null ? [] : [sectorColumn(map)]),
  ...FIGHTING_COLUMNS,
  townColumn(towns),
];
