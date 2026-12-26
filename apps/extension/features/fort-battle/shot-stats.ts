/**
 * Counts everyone's shots during a battle. The game only sends the shots of each round, never the
 * totals. Runs in the game's page: no zod here.
 */
import type {
  FortBattleCharacter,
  FortBattleRoundAction,
} from "@western/types/parent/window.d";

/** The game's "nobody", in place of a target. */
const NO_TARGET = 0xff_ff;
/** The game's damage for a shot after which the target passed out. */
const KNOCKOUT = 0xff_ff;

/** How a player has shot since the counting began. */
export interface ShotStats {
  /** `null` before the first hit, like `lastHit`. */
  biggestHit: number | null;
  hits: number;
  /** The damage of the last shot that wasn't a miss. */
  lastHit: number | null;
  misses: number;
}

/** One shot of a round, by the ids the panel knows the players by. */
export interface Shot {
  /** `null` for a miss; 0 for a hit on someone who had just passed out. */
  damage: number | null;
  shooterId: number;
  targetId: number;
}

/** What the counting needs to know about a player. */
interface Shooter {
  characterId: number;
  /** Our own copy: the game changes its own while it handles a round. */
  health: number;
  playerId: number;
  stats: ShotStats;
}

export interface ShotCount {
  /** The first round that is counted. */
  fromRound: number;
  /** In the game's order, which the rounds refer to. */
  shooters: readonly Shooter[];
  /** Those of the last round that was counted, in the game's order. */
  shots: readonly Shot[];
}

export const NO_SHOTS: ShotStats = {
  biggestHit: null,
  hits: 0,
  lastHit: null,
  misses: 0,
};

/** Starts with the players as they are after `round`; 0 before the first one. */
export const startCount = (
  characters: readonly FortBattleCharacter[],
  round: number
): ShotCount => ({
  fromRound: round + 1,
  shooters: characters.map(({ characterid, health, westPlayerId }) => ({
    characterId: characterid,
    health,
    playerId: westPlayerId,
    stats: NO_SHOTS,
  })),
  shots: [],
});

export const statsOf = (count: ShotCount, playerId: number): ShotStats =>
  count.shooters.find((shooter) => shooter.playerId === playerId)?.stats ??
  NO_SHOTS;

/**
 * Goes on after connecting again. Without the rounds in between, the totals would be too low, so
 * then the counting starts over.
 */
export const resumeCount = (
  earlier: { count: ShotCount; round: number } | undefined,
  characters: readonly FortBattleCharacter[],
  round: number
): ShotCount => {
  const fresh = startCount(characters, round);
  if (earlier?.round !== round) {
    return fresh;
  }
  return {
    fromRound: earlier.count.fromRound,
    shooters: fresh.shooters.map((shooter) => ({
      ...shooter,
      stats: statsOf(earlier.count, shooter.playerId),
    })),
    shots: earlier.count.shots,
  };
};

const withShot = (stats: ShotStats, damage: number): ShotStats =>
  damage === 0
    ? { ...stats, misses: stats.misses + 1 }
    : {
        ...stats,
        biggestHit: Math.max(stats.biggestHit ?? 0, damage),
        hits: stats.hits + 1,
        lastHit: damage,
      };

/** Adds one round, in the same order as the game: whoever passed out before their turn doesn't shoot. */
export const countRound = (
  { fromRound, shooters }: ShotCount,
  actions: readonly FortBattleRoundAction[]
): ShotCount => {
  const next = shooters.map((shooter) => ({ ...shooter }));
  const byCharacterId = new Map(
    next.map((shooter) => [shooter.characterId, shooter])
  );
  const shots: Shot[] = [];
  for (const [index, { shotat, shotdmg }] of actions.entries()) {
    const shooter = next[index];
    const target = shotat === NO_TARGET ? undefined : byCharacterId.get(shotat);
    if (shooter === undefined || shooter.health <= 0 || target === undefined) {
      continue;
    }
    const isKnockout = shotdmg === KNOCKOUT;
    // The game doesn't say how hard a knockout hit, and counts the health that was left.
    const damage = isKnockout ? Math.max(0, target.health) : shotdmg;
    target.health = isKnockout ? 0 : target.health - shotdmg;
    // Two shots can knock out the same player: the second one hit, but took nothing off.
    shooter.stats =
      isKnockout && damage === 0
        ? { ...shooter.stats, hits: shooter.stats.hits + 1 }
        : withShot(shooter.stats, damage);
    shots.push({
      damage: shotdmg === 0 ? null : damage,
      shooterId: shooter.playerId,
      targetId: target.playerId,
    });
  }
  return { fromRound, shooters: next, shots };
};

/** The share of shots that hit, from 0 to 1; `null` without shots. */
export const hitRate = ({
  hits,
  misses,
}: Pick<ShotStats, "hits" | "misses">): number | null =>
  hits + misses === 0 ? null : hits / (hits + misses);
