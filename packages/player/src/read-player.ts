import type { Character } from "@western/types/parent/window.d";

import type { PlayerSnapshot } from "./snapshot-schema.ts";

export type ReadableCharacter = Pick<
  Character,
  | "charClass"
  | "deposit"
  | "duelLevel"
  | "energy"
  | "experience"
  | "getMaxExperience"
  | "getMinExperience"
  | "health"
  | "homeTown"
  | "level"
  | "maxEnergy"
  | "maxHealth"
  | "money"
  | "name"
  | "nuggets"
  | "playerId"
  | "position"
  | "upb"
  | "veteranPoints"
>;

/** The game sometimes keeps server values as strings, and unset ones as null. */
const toNumber = (value: unknown): number => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

/** Copies the player out of the game's `Character`, or gives null until the game has set it up. */
export const readPlayer = (
  character: ReadableCharacter,
  world: string
): PlayerSnapshot | null => {
  if (!character.playerId) {
    return null;
  }
  // `getMaxExperience4Level()` returns HTML at the level cap, so the range is worked out here.
  const levelStart = character.getMinExperience();
  const levelEnd = character.getMaxExperience();
  return {
    bonds: toNumber(character.upb),
    cash: toNumber(character.money),
    characterClass: String(character.charClass ?? ""),
    deposit: toNumber(character.deposit),
    duelLevel: toNumber(character.duelLevel),
    energy: {
      current: toNumber(character.energy),
      max: toNumber(character.maxEnergy),
    },
    experience:
      levelEnd > levelStart
        ? {
            current: toNumber(character.experience) - levelStart,
            max: levelEnd - levelStart,
          }
        : null,
    health: {
      current: toNumber(character.health),
      max: toNumber(character.maxHealth),
    },
    id: toNumber(character.playerId),
    level: toNumber(character.level),
    name: String(character.name),
    nuggets: toNumber(character.nuggets),
    position: {
      x: toNumber(character.position.x),
      y: toNumber(character.position.y),
    },
    townId: toNumber(character.homeTown.town_id) || null,
    veteranPoints: toNumber(character.veteranPoints),
    world,
  };
};
