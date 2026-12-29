import type {
  Bonus,
  Build,
  Catalog,
  CatalogItem,
  CatalogSet,
  Gear,
  Skill,
  Slot,
} from "@western/inventory/catalog";
import { SKILLS } from "@western/inventory/catalog";

import type { FinderChoices } from "../../features/items/choices.ts";
import { ICONS } from "./icons.ts";
import { PLAYER_LEVEL } from "./world.ts";

/** Made-up equipment: a few sets, and what the player has of them. */

interface Part {
  bonuses: Bonus[];
  damage?: CatalogItem["damage"];
  name: string;
  slot: Slot;
}

const IDS_PER_SET = 100;

const itemsOf = (
  setNumber: number,
  parts: readonly Part[],
  isTradable: boolean
): CatalogItem[] =>
  parts.map((part, index) => ({
    ...part,
    iconUrl: ICONS[part.slot],
    id: setNumber * IDS_PER_SET + index,
    level: 90,
    points: [],
    ...(isTradable && { isTradable: true as const }),
  }));

const RIDGE_WARDEN = itemsOf(
  1,
  [
    { bonuses: [["dodge", 38]], name: "Ridge Warden's hat", slot: "head" },
    { bonuses: [["health", 44]], name: "Ridge Warden's coat", slot: "body" },
    {
      bonuses: [["dodge", 26]],
      name: "Ridge Warden's trousers",
      slot: "pants",
    },
    { bonuses: [["health", 22]], name: "Ridge Warden's boots", slot: "foot" },
    {
      bonuses: [["aim", 34]],
      damage: { max: 268, min: 172 },
      name: "Ridge Warden's rifle",
      slot: "left_arm",
    },
  ],
  false
);

const DUST_COMPANY = itemsOf(
  2,
  [
    { bonuses: [["aim", 41]], name: "Dust Company cap", slot: "head" },
    { bonuses: [["aim", 36]], name: "Dust Company vest", slot: "body" },
    { bonuses: [["leadership", 28]], name: "Dust Company sash", slot: "belt" },
    { bonuses: [["aim", 24]], name: "Dust Company medal", slot: "neck" },
    { bonuses: [["dodge", 30]], name: "Dust Company boots", slot: "foot" },
  ],
  true
);

const LONG_ROAD = itemsOf(
  3,
  [
    { bonuses: [["dodge", 24]], name: "Long Road scarf", slot: "neck" },
    { bonuses: [["aim", 22]], name: "Long Road belt", slot: "belt" },
    {
      bonuses: [["speed", 0.35]],
      name: "Long Road mare",
      slot: "animal",
    },
    { bonuses: [["health", 18]], name: "Long Road saddlebag", slot: "yield" },
  ],
  false
);

const TALL_PINES = itemsOf(
  4,
  [
    { bonuses: [["dodge", 45]], name: "Tall Pines hood", slot: "head" },
    { bonuses: [["dodge", 40]], name: "Tall Pines jacket", slot: "body" },
    { bonuses: [["aim", 27]], name: "Tall Pines leggings", slot: "pants" },
    {
      bonuses: [["aim", 30]],
      damage: { max: 118, min: 70 },
      name: "Tall Pines hatchet",
      slot: "right_arm",
    },
  ],
  true
);

const setOf = (
  key: string,
  name: string,
  items: readonly CatalogItem[],
  stages: CatalogSet["stages"]
): CatalogSet => ({ items: items.map(({ id }) => id), key, name, stages });

export const CATALOG: Catalog = {
  items: [...RIDGE_WARDEN, ...DUST_COMPANY, ...LONG_ROAD, ...TALL_PINES],
  sets: [
    setOf("ridge-warden", "Ridge Warden", RIDGE_WARDEN, [
      [2, [["health", 30]]],
      [
        3,
        [
          ["dodge", 45],
          ["fortDefense", 8],
        ],
      ],
      [
        5,
        [
          ["aim", 60],
          ["fortResistance", 12],
        ],
      ],
    ]),
    setOf("dust-company", "Dust Company", DUST_COMPANY, [
      [2, [["aim", 35]]],
      [
        3,
        [
          ["aim", 55],
          ["fortOffense", 10],
        ],
      ],
      [
        5,
        [
          ["aim", 90],
          ["fortDamage", 14],
        ],
      ],
    ]),
    setOf("long-road", "Long Road", LONG_ROAD, [
      [2, [["dodge", 25]]],
      [
        4,
        [
          ["aim", 40],
          ["speed", 0.15],
        ],
      ],
    ]),
    setOf("tall-pines", "Tall Pines", TALL_PINES, [
      [2, [["dodge", 50]]],
      [
        4,
        [
          ["aim", 75],
          ["dodge", 40],
        ],
      ],
    ]),
  ],
};

const owned = (items: readonly CatalogItem[], indexes: readonly number[]) =>
  indexes.flatMap((index) => {
    const item = items[index];
    return item === undefined ? [] : [{ id: item.id, upgrade: 0 }];
  });

const WORN = [...owned(RIDGE_WARDEN, [0, 1, 2]), ...owned(LONG_ROAD, [2])].map(
  (item, index) => (index === 1 ? { ...item, upgrade: 2 } : item)
);

export const GEAR: Gear = {
  owned: [
    ...WORN,
    ...owned(RIDGE_WARDEN, [3, 4]),
    ...owned(DUST_COMPANY, [1, 2, 3]),
    ...owned(LONG_ROAD, [0, 1, 3]),
    ...owned(TALL_PINES, [3]),
  ],
  worn: WORN,
};

const TRAINED: Partial<Record<Skill, number>> = {
  aim: 184,
  dodge: 162,
  health: 240,
  hide: 48,
  leadership: 96,
  pitfall: 60,
};
const UNTRAINED = 12;

export const BUILD: Build = {
  characterClass: "soldier",
  duelLevel: 118,
  healthPerLevel: 10,
  healthPerPoint: 15,
  level: PLAYER_LEVEL,
  levelReductions: { all: 0 },
  sex: "female",
  skills: Object.fromEntries(
    SKILLS.map((skill) => [skill, TRAINED[skill] ?? UNTRAINED])
  ) as Record<Skill, number>,
};

export const STATS_CHOICES: FinderChoices = {
  goal: "stats",
  role: "tank",
  side: "defense",
  source: "mine",
  stats: [
    { stat: "aim", weight: 3 },
    { stat: "dodge", weight: 1 },
  ],
};
