import { readCatalog } from "@western/inventory/read-catalog";
import { readBuild, readGear } from "@western/inventory/read-gear";

import { createDelayedSend, onGameLoaded } from "../../core/game-page.ts";
import type { PageCollector } from "../types.ts";

/** The game gives these again to whoever listens later, so none is missed. */
const CATALOG_SIGNALS = ["itemmanager_loaded", "itemsetmanager_loaded"];

/** Signals the game fires when the bag, what is worn or the character changes. */
const GEAR_SIGNALS = [
  "bag_add",
  "bag_remove",
  "char_skills_changed",
  "character_level_up",
  "inventory_loaded",
  "wear_add",
  "wear_remove",
];
/** Changing clothes fires a signal for each item, and the skills follow. */
const GEAR_DELAY_MS = 500;

/** Sends the market's items once, and the character's own whenever they change. */
export const collectItems: PageCollector = (post) => {
  onGameLoaded((game) => {
    const { EventHandler } = game;
    if (EventHandler === undefined) {
      return;
    }
    let isCatalogSent = false;
    const sendCatalog = (): void => {
      const { ItemManager, west } = game;
      const sets = west?.storage?.ItemSetManager;
      if (
        isCatalogSent ||
        ItemManager === undefined ||
        sets === undefined ||
        !ItemManager.isLoaded() ||
        !sets.isLoaded()
      ) {
        return;
      }
      isCatalogSent = true;
      const catalog = readCatalog(
        Object.values(ItemManager.getAll()),
        sets.getAll()
      );
      post({ catalog, type: "item-catalog" });
    };
    const sendGear = (): void => {
      const { Bag, Character, CharacterSkills, Wear } = game;
      if (
        Bag === undefined ||
        Character === undefined ||
        CharacterSkills === undefined ||
        Wear === undefined ||
        // Until then the bag looks empty.
        !Bag.loaded
      ) {
        return;
      }
      const build = readBuild(Character, CharacterSkills);
      if (build !== null) {
        post({ build, gear: readGear(Bag, Wear), type: "gear" });
      }
    };
    const sendGearSoon = createDelayedSend(sendGear, GEAR_DELAY_MS);
    EventHandler.listen(CATALOG_SIGNALS, sendCatalog);
    EventHandler.listen(GEAR_SIGNALS, sendGearSoon);
    sendCatalog();
    sendGearSoon();
  });
};
