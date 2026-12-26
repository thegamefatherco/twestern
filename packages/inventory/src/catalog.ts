/**
 * The game's equipment in a compact form. No zod here: the game's page and the search both use
 * it, and neither checks data.
 */

/** Where an item is worn, by the game's keys. `yield` is the slot for products. */
export const SLOTS = [
  "head",
  "neck",
  "body",
  "right_arm",
  "left_arm",
  "belt",
  "pants",
  "foot",
  "animal",
  "yield",
] as const;

export type Slot = (typeof SLOTS)[number];

export const isSlot = (type: string): type is Slot =>
  (SLOTS as readonly string[]).includes(type);

/** The skills each attribute raises: one point of it is one point of each. */
export const ATTRIBUTE_SKILLS = {
  charisma: ["leadership", "tactic", "trade", "animal", "appearance"],
  dexterity: ["aim", "shot", "pitfall", "finger_dexterity", "repair"],
  flexibility: ["ride", "reflex", "dodge", "hide", "swim"],
  strength: ["build", "punch", "tough", "endurance", "health"],
} as const;

export type Attribute = keyof typeof ATTRIBUTE_SKILLS;

export type Skill = (typeof ATTRIBUTE_SKILLS)[Attribute][number];

export const ATTRIBUTES = Object.keys(ATTRIBUTE_SKILLS) as Attribute[];

export const SKILLS: readonly Skill[] = [
  ...ATTRIBUTE_SKILLS.strength,
  ...ATTRIBUTE_SKILLS.flexibility,
  ...ATTRIBUTE_SKILLS.dexterity,
  ...ATTRIBUTE_SKILLS.charisma,
];

/** Bonuses the game keeps as a fraction: 0.05 is 5%. */
export const PERCENT_BONUSES = [
  "dollar",
  "drop",
  "experience",
  "luck",
  "regen",
  "speed",
] as const;

/** A sector bonus is rounded apart from the general one, then both count the same. */
export const FORT_BONUSES = [
  "fortDamage",
  "fortDamageSector",
  "fortDefense",
  "fortDefenseSector",
  "fortOffense",
  "fortOffenseSector",
  "fortResistance",
  "fortResistanceSector",
] as const;

/** Everything a bonus can raise. `damage` is the item's own weapon, and `work` is for all jobs. */
export const BONUS_KEYS = [
  ...ATTRIBUTES,
  ...SKILLS,
  ...PERCENT_BONUSES,
  ...FORT_BONUSES,
  "damage",
  "work",
] as const;

export type BonusKey = (typeof BONUS_KEYS)[number];

export const isBonusKey = (key: string): key is BonusKey =>
  (BONUS_KEYS as readonly string[]).includes(key);

export const ROUNDINGS = ["ceil", "floatceil", "floor", "round"] as const;

export type Rounding = (typeof ROUNDINGS)[number];

/** With a rounding, the value is for each level of the character, rounded once multiplied. */
export type Bonus =
  | [key: BonusKey, value: number]
  | [key: BonusKey, value: number, rounding: Rounding];

export interface CatalogItem {
  bonuses: Bonus[];
  /** Only for this class. */
  characterClass?: string;
  damage?: { max: number; min: number };
  duelLevel?: number;
  iconUrl: string;
  /** The base id: the game's full id without the three digits of the upgrade level. */
  id: number;
  /** Set when players can sell it to each other on the market. */
  isTradable?: true;
  level: number;
  name: string;
  /** Points that don't depend on the character: they are raised by upgrades, but not rounded. */
  points: [key: BonusKey, value: number][];
  sex?: string;
  slot: Slot;
  /** Of an animal: the share of the normal travel time it takes, so less is faster. */
  travelTime?: number;
}

export interface CatalogSet {
  items: number[];
  key: string;
  name: string;
  /** What wearing a number of its items adds, on top of the smaller numbers. */
  stages: [count: number, bonuses: Bonus[]][];
}

export interface Catalog {
  items: CatalogItem[];
  sets: CatalogSet[];
}

/** A copy of an item, at an upgrade level. */
export interface OwnedItem {
  id: number;
  upgrade: number;
}

/** The character without any equipment. */
export interface Build {
  characterClass: string;
  duelLevel: number;
  /** Health points for each point of the health skill. */
  healthPerPoint: number;
  /** Health points for each level after the first. */
  healthPerLevel: number;
  level: number;
  /** How far below an item's level the character may be: by slot, and `all`. */
  levelReductions: Record<string, number>;
  sex: string;
  /** With the points from attributes, without bonuses. */
  skills: Record<Skill, number>;
}

export interface Gear {
  /** The bag and what is worn. */
  owned: OwnedItem[];
  worn: OwnedItem[];
}

const UPGRADE_DIGITS = 1000;

/** Splits the game's full item id into the item and its upgrade level. */
export const ownedItemOf = (itemId: number): OwnedItem => ({
  id: Math.floor(itemId / UPGRADE_DIGITS),
  upgrade: itemId % UPGRADE_DIGITS,
});
