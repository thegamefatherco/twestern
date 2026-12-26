import { capitalize } from "@western/ui/lib/text";

import { PlayerHealth } from "./battle-parts.tsx";
import type { PlayerColumn } from "./player-table.tsx";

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

export const HEALTH_COLUMN: PlayerColumn<Fighter> = {
  id: "health",
  label: "Health",
  render: ({ health, maxHealth }) => (
    <PlayerHealth health={health} maxHealth={maxHealth} />
  ),
  value: ({ health }) => health,
  width: 140,
};

export const LEVEL_COLUMN: PlayerColumn<Fighter> = {
  id: "level",
  label: "Level",
  value: ({ level }) => level,
  width: 80,
};

export const CLASS_COLUMN: PlayerColumn<Fighter> = {
  filter: {
    options: CLASSES.map((value) => ({ label: capitalize(value), value })),
    variant: "select",
  },
  id: "class",
  label: "Class",
  render: ({ characterClass }) => capitalize(characterClass),
  value: ({ characterClass }) => characterClass,
  width: 120,
};

export const DAMAGE_COLUMN: PlayerColumn<Fighter> = {
  id: "damage",
  label: "Weapon damage",
  render: ({ damage }) => `${damage.min}–${damage.max}`,
  value: ({ damage }) => damage.max,
  width: 140,
};

/** Also in the results. */
export const TOWN_COLUMN: PlayerColumn<Pick<Fighter, "town">> = {
  id: "town",
  label: "Town",
  value: ({ town }) => town,
  width: 140,
};
