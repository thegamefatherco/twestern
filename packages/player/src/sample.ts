import type { PlayerSnapshot } from "./snapshot-schema.ts";

/** A made-up player, for the web app: only the extension can read the real one. */
export const SAMPLE_PLAYER: PlayerSnapshot = {
  bonds: 1240,
  cash: 3815,
  characterClass: "adventurer",
  deposit: 482_960,
  duelLevel: 74,
  energy: { current: 62, max: 100 },
  experience: { current: 18_420, max: 31_500 },
  health: { current: 1130, max: 2860 },
  id: 1,
  level: 87,
  name: "Dusty Sample",
  nuggets: 156,
  position: { x: 21_480, y: 9312 },
  townId: 42,
  veteranPoints: 310,
  world: "Sample world",
};
