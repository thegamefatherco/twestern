import { ATTRIBUTE_SKILLS, PERCENT_BONUSES } from "@western/inventory/catalog";
import type { Slot } from "@western/inventory/catalog";
import type { FortRole, FortValue } from "@western/inventory/fort-battle";
import type { Stat } from "@western/inventory/stats";
import { formatNumber } from "@western/ui/lib/text";

/** Everything the finder says about items and stats, in English as on the .net market. */

export const STAT_NAMES: Readonly<Record<Stat, string>> = {
  aim: "Aiming",
  animal: "Animal instinct",
  appearance: "Appearance",
  build: "Construction",
  dodge: "Dodging",
  dollar: "Money",
  drop: "Drop chance",
  duelWeapon: "Duel weapon damage",
  endurance: "Stamina",
  experience: "Experience",
  finger_dexterity: "Fine motor skills",
  fortDamage: "Fort damage",
  fortDefense: "Fort defense",
  fortOffense: "Fort attack",
  fortResistance: "Fort resistance",
  fortWeapon: "Fort weapon damage",
  health: "Health points",
  hide: "Hiding",
  leadership: "Leadership",
  luck: "Luck",
  pitfall: "Setting traps",
  punch: "Vigor",
  reflex: "Reflex",
  regen: "Regeneration",
  repair: "Repairing",
  ride: "Horseback riding",
  shot: "Shooting",
  speed: "Speed",
  swim: "Swimming",
  tactic: "Tactics",
  tough: "Toughness",
  trade: "Trading",
  work: "Work points for all jobs",
};

/** The stats to pick from, in groups. Every stat is in one of them: see item-text.test.ts. */
export const STAT_GROUPS: readonly {
  label: string;
  stats: readonly Stat[];
}[] = [
  { label: "Strength", stats: ATTRIBUTE_SKILLS.strength },
  { label: "Mobility", stats: ATTRIBUTE_SKILLS.flexibility },
  { label: "Dexterity", stats: ATTRIBUTE_SKILLS.dexterity },
  { label: "Charisma", stats: ATTRIBUTE_SKILLS.charisma },
  {
    label: "Work and travel",
    stats: ["work", "speed", "luck", "experience", "dollar", "drop", "regen"],
  },
  {
    label: "Battles",
    stats: [
      "fortOffense",
      "fortDefense",
      "fortDamage",
      "fortResistance",
      "fortWeapon",
      "duelWeapon",
    ],
  },
];

export const SLOT_NAMES: Readonly<Record<Slot, string>> = {
  animal: "Animal",
  belt: "Belt",
  body: "Clothing",
  foot: "Shoes",
  head: "Headgear",
  left_arm: "Fort weapon",
  neck: "Neck",
  pants: "Pants",
  right_arm: "Duel weapon",
  yield: "Product",
};

export const ROLE_TEXTS: Readonly<
  Record<FortRole, { hint: string; label: string }>
> = {
  balanced: {
    hint: "A bit of everything: hits, dodges and takes hits.",
    label: "Balanced",
  },
  damage: {
    hint: "Hits often and hard. Health and dodging count little.",
    label: "Damage dealer",
  },
  tank: {
    hint: "Stays standing: health, dodging and resistance.",
    label: "Tank",
  },
};

export const FORT_VALUE_NAMES: Readonly<Record<FortValue, string>> = {
  attack: "Attack",
  damage: "Damage",
  dodge: "Dodge",
  health: "Health",
  resistance: "Resistance",
};

const TENTHS = 10;

/** One decimal at most: weapon damage is an average. */
export const formatValue = (value: number): string =>
  formatNumber(Math.round(value * TENTHS) / TENTHS);

/** "120", or "5%" for a stat the game gives as a percentage. */
export const formatStat = (stat: Stat, value: number): string =>
  (PERCENT_BONUSES as readonly string[]).includes(stat)
    ? `${formatValue(value)}%`
    : formatValue(value);

/** "+120" or "−5%", or null for a change too small to show. */
export const formatChange = (change: number, stat?: Stat): string | null => {
  const size = Math.abs(change);
  if (Math.round(size * TENTHS) === 0) {
    return null;
  }
  const text = stat === undefined ? formatValue(size) : formatStat(stat, size);
  return `${change > 0 ? "+" : "−"}${text}`;
};
