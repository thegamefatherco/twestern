import type { Item, ItemBonus, ItemSet } from "@western/types/parent/window.d";

import { ROUNDINGS, isBonusKey, isSlot } from "./catalog.ts";
import type {
  Bonus,
  BonusKey,
  Catalog,
  CatalogItem,
  CatalogSet,
  Rounding,
} from "./catalog.ts";

/*
 * Copies the game's items and sets into the compact catalog. Runs in the game's page, so it
 * doesn't check much: the background does.
 */

type GameItem = Pick<
  Item,
  | "action"
  | "auctionable"
  | "bonus"
  | "characterClass"
  | "characterSex"
  | "damage"
  | "duelLevel"
  | "image"
  | "item_base_id"
  | "level"
  | "name"
  | "speed"
  | "type"
  | "usebonus"
>;

type GameSet = Pick<ItemSet, "bonus" | "items" | "key" | "name">;

const FORT_KEYS: Readonly<Record<string, BonusKey>> = {
  damage: "fortDamage",
  defense: "fortDefense",
  offense: "fortOffense",
  resistance: "fortResistance",
};

const FORT_SECTOR_KEYS: Readonly<Record<string, BonusKey>> = {
  damage: "fortDamageSector",
  defense: "fortDefenseSector",
  offense: "fortOffenseSector",
  resistance: "fortResistanceSector",
};

const ALL_JOBS = "all";

/** What a bonus raises, or null for one the finder doesn't know, such as for a single job. */
const bonusKeyOf = ({
  isSector,
  job,
  name = "",
  type,
}: ItemBonus): BonusKey | null => {
  switch (type) {
    case "attribute":
    case "skill": {
      return isBonusKey(name) ? name : null;
    }
    case "fortbattle": {
      return (isSector ? FORT_SECTOR_KEYS : FORT_KEYS)[name] ?? null;
    }
    case "job": {
      return job === ALL_JOBS ? "work" : null;
    }
    default: {
      return isBonusKey(type) ? type : null;
    }
  }
};

const isRounding = (method: string | undefined): method is Rounding =>
  method !== undefined && (ROUNDINGS as readonly string[]).includes(method);

const readBonus = (entry: ItemBonus): Bonus | null => {
  const bonus =
    entry.type === "character" && entry.bonus !== undefined
      ? entry.bonus
      : entry;
  const key = bonusKeyOf(bonus);
  if (key === null || typeof bonus.value !== "number") {
    return null;
  }
  return bonus !== entry && isRounding(entry.roundingMethod)
    ? [key, bonus.value, entry.roundingMethod]
    : [key, bonus.value];
};

const readBonuses = (entries: readonly ItemBonus[]): Bonus[] =>
  entries.flatMap((entry) => {
    const bonus = readBonus(entry);
    return bonus === null ? [] : [bonus];
  });

/** The game has an empty list in place of an object without keys. */
const pointsOf = (
  values: Readonly<Record<string, number>> | readonly never[],
  keyOf: (name: string) => BonusKey | null | undefined
): CatalogItem["points"] =>
  Object.entries(values).flatMap(([name, value]): CatalogItem["points"] => {
    const key = keyOf(name);
    return key && value ? [[key, value]] : [];
  });

const nameToKey = (name: string): BonusKey | null =>
  isBonusKey(name) ? name : null;

const readItem = (item: GameItem): CatalogItem | null => {
  // Things to use up, such as buffs, share a slot's type with products to wear.
  if (!isSlot(item.type) || item.usebonus || item.action) {
    return null;
  }
  const read: CatalogItem = {
    bonuses: readBonuses(item.bonus.item),
    iconUrl: item.image,
    id: item.item_base_id,
    level: item.level ?? 0,
    name: item.name,
    points: [
      ...pointsOf(item.bonus.attributes, nameToKey),
      ...pointsOf(item.bonus.skills, nameToKey),
      ...pointsOf(item.bonus.fortbattle, (name) => FORT_KEYS[name]),
      ...pointsOf(
        item.bonus.fortbattlesector,
        (name) => FORT_SECTOR_KEYS[name]
      ),
    ],
    slot: item.type,
  };
  if (item.auctionable) {
    read.isTradable = true;
  }
  if (item.characterClass) {
    read.characterClass = item.characterClass;
  }
  if (item.characterSex) {
    read.sex = item.characterSex;
  }
  if (item.damage) {
    read.damage = { max: item.damage.damage_max, min: item.damage.damage_min };
  }
  if (item.duelLevel) {
    read.duelLevel = item.duelLevel;
  }
  // 1 is the normal speed.
  if (item.speed && item.speed !== 1) {
    read.travelTime = item.speed;
  }
  return read;
};

const readSet = ({ bonus, items, key, name }: GameSet): CatalogSet => ({
  items,
  key,
  name,
  stages: Object.entries(bonus).map(([count, entries]) => [
    Number(count),
    readBonuses(entries),
  ]),
});

const hasEffect = (item: CatalogItem): boolean =>
  item.bonuses.length > 0 ||
  item.points.length > 0 ||
  item.damage !== undefined ||
  item.travelTime !== undefined;

/** Items that add nothing are left out, unless a set needs them. */
export const readCatalog = (
  gameItems: Iterable<GameItem>,
  gameSets: Iterable<GameSet>
): Catalog => {
  const sets = [...gameSets]
    .map(readSet)
    .filter(({ stages }) => stages.some(([, bonuses]) => bonuses.length > 0));
  const inSets = new Set(sets.flatMap((set) => set.items));
  const items = [...gameItems].flatMap((gameItem) => {
    const item = readItem(gameItem);
    return item !== null && (hasEffect(item) || inSets.has(item.id))
      ? [item]
      : [];
  });
  return { items, sets };
};
