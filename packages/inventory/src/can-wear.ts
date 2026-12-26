import type { Build, CatalogItem } from "./catalog.ts";

/** Characters without a class can't wear items for one sex. */
const NO_CLASS = "greenhorn";

/** Whether the character may put an item on: the game's `item.wearable()`. */
export const canWear = (item: CatalogItem, build: Build): boolean => {
  if (
    item.sex !== undefined &&
    (item.sex !== build.sex || build.characterClass === NO_CLASS)
  ) {
    return false;
  }
  if (
    item.characterClass !== undefined &&
    item.characterClass !== build.characterClass
  ) {
    return false;
  }
  if (item.duelLevel !== undefined && item.duelLevel > build.duelLevel) {
    return false;
  }
  const reduction =
    (build.levelReductions.all ?? 0) + (build.levelReductions[item.slot] ?? 0);
  return item.level - reduction <= build.level;
};
