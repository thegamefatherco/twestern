import { ClockCounterClockwiseIcon } from "@phosphor-icons/react/ClockCounterClockwise";
import { TrophyIcon } from "@phosphor-icons/react/Trophy";

import {
  CLASS_COLUMN,
  DAMAGE_COLUMN,
  DAMAGE_DEALT_COLUMN,
  HEALTH_COLUMN,
  LEVEL_COLUMN,
  SHOT_COLUMNS,
  SIDE_COLUMN,
  TOWN_COLUMN,
} from "./fighter-columns.tsx";
import { LeadershipIcon } from "./game-icon.tsx";
import type { LivePlayer } from "./messages.ts";
import type { PlayerColumn } from "./player-table.tsx";

/** Everything known about a player after a round: for the table, and for the details at the map. */
export const LIVE_COLUMNS: readonly PlayerColumn<LivePlayer>[] = [
  SIDE_COLUMN,
  CLASS_COLUMN,
  HEALTH_COLUMN,
  DAMAGE_DEALT_COLUMN,
  {
    icon: <ClockCounterClockwiseIcon weight="bold" />,
    id: "last-hit",
    label: "Last hit",
    shortLabel: "Last",
    value: ({ lastHit }) => lastHit,
    width: 54,
  },
  {
    icon: <TrophyIcon weight="fill" />,
    id: "biggest-hit",
    label: "Biggest hit",
    shortLabel: "Biggest",
    value: ({ biggestHit }) => biggestHit,
    width: 54,
  },
  ...SHOT_COLUMNS,
  {
    icon: <LeadershipIcon />,
    id: "leadership",
    label: "Leadership",
    shortLabel: "Lead",
    value: ({ leadership }) => leadership,
    width: 54,
  },
  LEVEL_COLUMN,
  DAMAGE_COLUMN,
  TOWN_COLUMN,
];
