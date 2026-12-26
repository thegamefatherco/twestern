import type {
  FortBattleCharacter,
  FortBattleGameInfo,
} from "@western/types/parent/window.d";

import type { BattleSide } from "./battle.ts";
import type { LiveBattle, LivePlayer } from "./messages.ts";
import { statsOf } from "./shot-stats.ts";
import type { ShotCount } from "./shot-stats.ts";

const CLASS_NAMES: Readonly<Record<string, string>> = {
  "-1": "greenhorn",
  0: "adventurer",
  1: "duelist",
  2: "worker",
  3: "soldier",
};
const UNKNOWN_CLASS = "unknown";

export interface RoundClock {
  flagRounds: number;
  /** Real time, in milliseconds. */
  nextRoundAt: number;
  round: number;
}

export interface LiveBattleSource {
  /** The game's own list, which it keeps up to date itself. */
  characters: readonly FortBattleCharacter[];
  clock: RoundClock;
  fortId: number;
  maxFlagRounds: number | null;
  /** The player's id within the battle; spectators have one that no character has. */
  ownPlayerId: FortBattleGameInfo["playerid"];
  shots: ShotCount;
}

const sideOf = ({ team }: FortBattleCharacter): BattleSide =>
  team > 0 ? "attack" : "defense";

/** The game hides the other side's bonuses by sending zeros, and tells them apart the same way. */
const leadershipOf = ({ bonusinfo }: FortBattleCharacter): number | null => {
  const { defense, leadbonus, offense } = bonusinfo;
  return offense + defense + leadbonus === 0 ? null : leadbonus;
};

const readLivePlayer = (
  character: FortBattleCharacter,
  shots: ShotCount
): LivePlayer => ({
  ...statsOf(shots, character.westPlayerId),
  cell: character.position,
  characterClass:
    CLASS_NAMES[String(character.characterclass)] ?? UNKNOWN_CLASS,
  damage: {
    max: character.damage.damagemax,
    min: character.damage.damagemin,
  },
  damageDealt: character.causeddamage,
  // Two shots in one round can take off more than was left.
  health: Math.max(0, character.health),
  id: character.westPlayerId,
  // Unset until the server says so; the game treats that as offline too.
  isOnline: Boolean(character.online),
  leadership: leadershipOf(character),
  level: character.level,
  maxHealth: character.healthmax,
  name: character.name,
  side: sideOf(character),
  town: character.town === "" ? null : character.town,
});

/** Copies a battle in progress out of the game's objects. */
export const readLiveBattle = ({
  characters,
  clock,
  fortId,
  maxFlagRounds,
  ownPlayerId,
  shots,
}: LiveBattleSource): LiveBattle => {
  const own = characters.find(({ playerid }) => playerid === ownPlayerId);
  return {
    ...clock,
    countedFromRound: shots.fromRound,
    fortId,
    maxFlagRounds,
    ownSide: own === undefined ? null : sideOf(own),
    players: characters.map((character) => readLivePlayer(character, shots)),
    shots: [...shots.shots],
  };
};
