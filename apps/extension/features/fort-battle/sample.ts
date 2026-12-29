import type { FortBattleCharacter } from "@western/types/parent/window.d";

import type { WaitingPlayer } from "./battle.ts";
import type { LivePlayer } from "./messages.ts";

/** Made-up players and answers for the tests, in the shapes the game uses. */

export const WAITING_PLAYER: WaitingPlayer = {
  cell: 14,
  characterClass: "soldier",
  coords: { x: 100, y: 200 },
  damage: { max: 90, min: 40 },
  health: 900,
  id: 1,
  level: 100,
  maxHealth: 1000,
  name: "Ada",
  rank: 0,
  town: "Dry Gulch",
};

export const LIVE_PLAYER: LivePlayer = {
  biggestHit: null,
  cell: 14,
  characterClass: "soldier",
  damage: { max: 90, min: 40 },
  damageDealt: 0,
  health: 900,
  hits: 0,
  id: 1,
  isOnline: true,
  lastHit: null,
  leadership: 12.5,
  level: 100,
  maxHealth: 1000,
  misses: 0,
  name: "Ada",
  side: "attack",
  town: "Dry Gulch",
};

export const GAME_CHARACTER: FortBattleCharacter = {
  bonusinfo: {
    damagebonus: 1,
    defense: 30,
    leadbonus: 12.5,
    offense: 40,
    resistance: 5,
  },
  causeddamage: 120,
  characterclass: 3,
  characterid: 0,
  damage: { damagemax: 90, damagemin: 40 },
  destinycell: 14,
  health: 900,
  healthmax: 1000,
  level: 100,
  name: "Ada",
  online: 1,
  playerid: 7,
  position: 14,
  team: 1,
  town: "Dry Gulch",
  westPlayerId: 1,
};

export const RECRUIT_JSON = {
  class: "soldier",
  coords: { x: 100, y: 200 },
  currhealth: 900,
  idx: 14,
  level: 100,
  maxhealth: 1000,
  name: "Ada",
  player_id: 1,
  privilege: 0,
  townname: "Dry Gulch",
  weapon_damage: { max: 90, min: 40 },
};

export const RESULT_PLAYER_JSON = {
  dodgecount: 3,
  finishedhp: -20,
  hitcount: 10,
  misscount: 5,
  name: "Ada",
  onlinecount: 20,
  starthp: 1000,
  takendamage: 1000,
  totalcauseddamage: 700,
  townname: "",
  westid: 1,
};
