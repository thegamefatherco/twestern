import type {
  Bag,
  Character,
  CharacterSkills,
  Wear,
} from "@western/types/parent/window.d";

import { SKILLS, isSlot, ownedItemOf } from "./catalog.ts";
import type { Build, Gear, Skill } from "./catalog.ts";

/** The game sometimes keeps server values as strings, and unset ones as null. */
const toNumber = (value: unknown): number => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

/** Copies what the character owns and wears. Things that can't be worn are left out. */
export const readGear = (
  bag: Pick<Bag, "items_by_id">,
  wear: Pick<Wear, "wear">
): Gear => {
  const worn = Object.values(wear.wear).map((item) => item.getId());
  const inBag = Object.values(bag.items_by_id)
    .filter(({ obj }) => isSlot(obj.type) && !obj.usebonus && !obj.action)
    .map((item) => item.getId());
  return {
    owned: [...new Set([...worn, ...inBag])].map(ownedItemOf),
    worn: worn.map(ownedItemOf),
  };
};

/** Copies the character without equipment, or gives null until the game has set it up. */
export const readBuild = (
  character: Character,
  { skills }: Pick<CharacterSkills, "skills">
): Build | null => {
  if (!character.playerId || skills.leadership === undefined) {
    return null;
  }
  const perLevel = toNumber(character.lifePointPerHealthSkill);
  return {
    characterClass: String(character.charClass ?? ""),
    duelLevel: toNumber(character.duelLevel),
    healthPerLevel: perLevel,
    healthPerPoint: perLevel + toNumber(character.lifePointPerHealthSkillBonus),
    level: toNumber(character.level),
    levelReductions: Object.fromEntries(
      Object.entries(character.itemLevelRequirementDecrease).map(
        ([slot, levels]) => [slot, toNumber(levels)]
      )
    ),
    sex: String(character.charSex ?? ""),
    skills: Object.fromEntries(
      SKILLS.map((skill) => [skill, toNumber(skills[skill]?.getPoints())])
    ) as Record<Skill, number>,
  };
};
