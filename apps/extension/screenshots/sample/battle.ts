import fixture from "../../../../fixtures/fort-251-2026-12-26-1621.json";
import type {
  BattleResults,
  BattleSide,
  FortMap,
  WaitingPlayer,
} from "../../features/fort-battle/battle.ts";
import type {
  LiveBattle,
  LivePlayer,
} from "../../features/fort-battle/messages.ts";
import type { BattleRound } from "../../features/fort-battle/replay.ts";
import {
  continueBattle,
  startBattle,
} from "../../features/fort-battle/saved-battle.ts";
import type { SavedBattle } from "../../features/fort-battle/saved-battle.ts";
import type { Shot } from "../../features/fort-battle/shot-stats.ts";
import { createRandom } from "./random.ts";
import {
  FORT_ID,
  NOW,
  PLAYER_ID,
  PLAYER_LEVEL,
  PLAYER_NAME,
  SERVER,
  hours,
  minutes,
  seconds,
} from "./world.ts";

/** A made-up battle. Only the grid is from the game: the players in that file aren't used. */
export const FORT_MAP: FortMap = {
  cells: fixture.map.cells,
  height: fixture.map.height,
  labels: fixture.map.labels as Record<string, string>,
  width: fixture.map.width,
};

const FIRST_NAMES =
  "Ada Amos Birdie Boone Clara Cyrus Della Dutch Effie Elias Fern Gideon Hattie Hank Ida Ike Josie Jubal Kit Lem Mabel Moss Opal Otis Pearl Quill Rosa Rufus Sadie Silas".split(
    " "
  );
const LAST_NAMES =
  "Ashby Briar Coldwater Dunn Everhart Fallow Grady Harrow Ironwood Juniper Kestrel Larkin Merritt Nightingale Oakes Pruitt Quarry Rainey Sorrel Thatcher Underhill Vane Whitlock Yarrow".split(
    " "
  );
const TOWNS: Readonly<Record<BattleSide, readonly string[]>> = {
  attack: ["Copper Bend", "Salt Hollow", "Three Crows"],
  defense: ["Cinder Ridge", "Willow Ford", "Last Lantern"],
};

const PLAYERS_PER_SIDE = 40;
const LAST_ROUND = 45;
/** The round the battle is at in the pictures of it. */
export const LIVE_ROUND = 28;
const MAX_FLAG_ROUNDS = 5;
const SHOT_RANGE = 11;
const MOVE_RANGE = 4;
const ATTACK_SECTORS = /^(?:E[1-5]|N[1-3]|S[1-8]|V[1-5])$/u;
/** The rows the fighting is mostly in: the attackers come from the west and the south. */
const ATTACK_START = /^(?:N1|S[1-6]|V[1-5])$/u;
const DEFENSE_START = /^(?:E6|N[4-6]|S9|S1[0-2]|T[ADMS]|V[67])$/u;

const cellCount = FORT_MAP.cells.length;
const xOf = (cell: number): number => cell % FORT_MAP.width;
const yOf = (cell: number): number => Math.floor(cell / FORT_MAP.width);
const distanceOf = (a: number, b: number): number =>
  Math.hypot(xOf(a) - xOf(b), yOf(a) - yOf(b));
const sectorOf = (cell: number): string => FORT_MAP.cells[cell] ?? "";
const labelOf = (cell: number): string => FORT_MAP.labels[sectorOf(cell)] ?? "";
const FLAG_CELL =
  Array.from({ length: cellCount }, (_, cell) => cell).find(
    (cell) => labelOf(cell) === "CP"
  ) ?? 0;

const random = createRandom(2027);
const pick = <T>(from: readonly T[]): T => {
  const picked = from[Math.floor(random() * from.length)];
  if (picked === undefined) {
    throw new Error("Nothing to pick from");
  }
  return picked;
};
const between = (min: number, max: number): number =>
  Math.round(min + random() * (max - min));

type Fighter = LivePlayer & { aim: number; isTank: boolean };

const startCells = (side: BattleSide): number[] => {
  const pattern = side === "attack" ? ATTACK_START : DEFENSE_START;
  return Array.from({ length: cellCount }, (_, cell) => cell)
    .filter((cell) => pattern.test(labelOf(cell)))
    .map((cell) => ({ cell, order: random() }))
    .toSorted((a, b) => a.order - b.order)
    .slice(0, PLAYERS_PER_SIDE)
    .map(({ cell }) => cell);
};

const nameOf = (index: number): string =>
  `${FIRST_NAMES[index % FIRST_NAMES.length]} ${LAST_NAMES[(index * 7) % LAST_NAMES.length]}`;

const createFighters = (side: BattleSide): Fighter[] =>
  startCells(side).map((cell, index): Fighter => {
    const id = (side === "defense" ? 0 : PLAYERS_PER_SIDE) + index + 1;
    const isTank = index % 3 === 0;
    const isOwn = id === PLAYER_ID;
    const maxHealth = isTank ? between(13_000, 19_000) : between(6000, 10_500);
    return {
      aim: isTank ? 0.42 + random() * 0.1 : 0.55 + random() * 0.2,
      biggestHit: null,
      cell,
      characterClass: isOwn
        ? "soldier"
        : pick(
            isTank
              ? ["worker", "soldier", "soldier", "adventurer"]
              : ["duelist", "duelist", "adventurer", "soldier", "worker"]
          ),
      damage: isTank ? { max: 290, min: 150 } : { max: 640, min: 340 },
      damageDealt: 0,
      health: maxHealth,
      hits: 0,
      id,
      isOnline: true,
      isTank,
      lastHit: null,
      leadership: side === "defense" ? between(8, 46) : null,
      level: isOwn ? PLAYER_LEVEL : between(84, 150),
      maxHealth,
      misses: 0,
      name: isOwn ? PLAYER_NAME : nameOf(id),
      side,
      town: TOWNS[side][index % 3] ?? null,
    };
  });

const isStanding = ({ health }: Fighter): boolean => health > 0;

const shoot = (fighters: readonly Fighter[], shooter: Fighter): Shot | null => {
  const targets = fighters.filter(
    (other) =>
      other.side !== shooter.side &&
      isStanding(other) &&
      distanceOf(other.cell, shooter.cell) <= SHOT_RANGE
  );
  if (targets.length === 0) {
    return null;
  }
  // Tanks stand in front, so they are shot at more.
  const target = pick([...targets, ...targets.filter(({ isTank }) => isTank)]);
  if (random() > shooter.aim) {
    shooter.misses += 1;
    return { damage: null, shooterId: shooter.id, targetId: target.id };
  }
  const damage = Math.min(
    target.health,
    between(shooter.damage.min, shooter.damage.max)
  );
  target.health -= damage;
  shooter.damageDealt += damage;
  shooter.hits += 1;
  shooter.lastHit = damage;
  shooter.biggestHit = Math.max(shooter.biggestHit ?? 0, damage);
  return { damage, shooterId: shooter.id, targetId: target.id };
};

/** Attackers push towards the flag; defenders stay behind the walls. */
const move = (fighters: readonly Fighter[], fighter: Fighter): void => {
  if (random() > (fighter.side === "attack" ? 0.2 : 0.1)) {
    return;
  }
  const standing = fighters.filter(isStanding);
  const taken = new Set(standing.map(({ cell }) => cell));
  const held = new Set(
    standing
      .filter(({ side }) => side !== fighter.side)
      .map(({ cell }) => sectorOf(cell))
  );
  const cells = Array.from({ length: cellCount }, (_, cell) => cell).filter(
    (cell) =>
      !taken.has(cell) &&
      !held.has(sectorOf(cell)) &&
      distanceOf(cell, fighter.cell) <= MOVE_RANGE &&
      (fighter.side === "attack"
        ? distanceOf(cell, FLAG_CELL) < distanceOf(fighter.cell, FLAG_CELL)
        : !ATTACK_SECTORS.test(labelOf(cell)))
  );
  if (cells.length > 0) {
    fighter.cell = pick(cells);
  }
};

const toPlayer = (fighter: Fighter): LivePlayer => {
  const { aim: _, isTank: __, ...player } = fighter;
  return player;
};

const fight = (): BattleRound[] => {
  const fighters = [...createFighters("defense"), ...createFighters("attack")];
  const roundOf = (round: number, shots: Shot[]): BattleRound => ({
    countedFromRound: 1,
    flagRounds: 0,
    fortId: FORT_ID,
    maxFlagRounds: MAX_FLAG_ROUNDS,
    ownSide: "defense",
    players: fighters.map(toPlayer),
    round,
    shots,
  });
  const rounds = [roundOf(0, [])];
  for (let round = 1; round <= LAST_ROUND; round += 1) {
    const shots: Shot[] = [];
    for (const fighter of fighters) {
      if (isStanding(fighter)) {
        const shot = shoot(fighters, fighter);
        if (shot !== null) {
          shots.push(shot);
        }
        move(fighters, fighter);
      }
    }
    for (const fighter of fighters) {
      // Somebody always loses their connection.
      if (fighter.id % 13 === 0) {
        fighter.isOnline = round < 20;
      }
    }
    rounds.push(roundOf(round, shots));
  }
  return rounds;
};

const ROUNDS = fight();

const roundAt = (round: number): BattleRound => {
  const found = ROUNDS[round];
  if (found === undefined) {
    throw new Error(`The battle has no round ${round}`);
  }
  return found;
};

/** Saves the battle as the background does: round by round, without those that were missed. */
const record = (
  id: string,
  {
    endedAt,
    fortId = FORT_ID,
    isMissed = () => false,
    until,
  }: {
    endedAt: number;
    fortId?: number;
    isMissed?: (round: number) => boolean;
    until: number;
  }
): SavedBattle => {
  let saved: SavedBattle | null = null;
  let hasGap = false;
  for (const battle of ROUNDS.slice(0, until + 1)) {
    if (isMissed(battle.round)) {
      hasGap = true;
      continue;
    }
    const incoming = {
      at: endedAt - minutes(until - battle.round),
      // The game doesn't send the shots of the round before the window was opened.
      battle: { ...battle, fortId, shots: hasGap ? [] : battle.shots },
      map: FORT_MAP,
      server: SERVER,
    };
    hasGap = false;
    saved =
      saved === null
        ? startBattle(id, incoming)
        : continueBattle(saved, incoming);
    if (saved === null) {
      throw new Error("The rounds aren't of the same battle");
    }
  }
  if (saved === null) {
    throw new Error("The battle has no rounds");
  }
  return until === LAST_ROUND
    ? { ...saved, replay: { ...saved.replay, isFinished: true } }
    : saved;
};

export const LIVE_BATTLE_ID = "live";
export const FINISHED_BATTLE_ID = "finished";
export const GAP_BATTLE_ID = "gap";

const FIRST_MISSED = 12;
const LAST_MISSED = 17;

export const SAVED_BATTLES: SavedBattle[] = [
  record(LIVE_BATTLE_ID, { endedAt: NOW, until: LIVE_ROUND }),
  record(FINISHED_BATTLE_ID, {
    endedAt: NOW - hours(23),
    fortId: 142,
    until: LAST_ROUND,
  }),
  record(GAP_BATTLE_ID, {
    endedAt: NOW - hours(71),
    fortId: 63,
    isMissed: (round) => round >= FIRST_MISSED && round <= LAST_MISSED,
    until: LAST_ROUND,
  }),
];

export const LIVE_BATTLE: LiveBattle = {
  ...roundAt(LIVE_ROUND),
  flagRounds: 0,
  nextRoundAt: NOW + seconds(38),
};

const finalPlayers = roundAt(LAST_ROUND).players;
const allShots = ROUNDS.flatMap(({ shots }) => shots);

export const RESULTS: BattleResults = {
  outcome: "FINALROUND",
  players: finalPlayers.map((player) => {
    const taken = allShots.filter(({ targetId }) => targetId === player.id);
    return {
      damageDealt: player.damageDealt,
      damageTaken: player.maxHealth - player.health,
      dodges: taken.filter(({ damage }) => damage === null).length,
      endHealth: player.health,
      hits: player.hits,
      id: player.id,
      misses: player.misses,
      name: player.name,
      roundsOnline: player.isOnline ? LAST_ROUND : 19,
      side: player.side,
      startHealth: player.maxHealth,
      town: player.town,
    };
  }),
};

export const FORT_PLACE = { x: 23_410, y: 8122 };

/** Those on the player's side before the battle. Some are still on their way, or hurt. */
export const WAITING_PLAYERS: WaitingPlayer[] = roundAt(0)
  .players.filter(({ side }) => side === "defense")
  .map(
    (
      { cell, characterClass, damage, id, level, maxHealth, name, town },
      index
    ) => ({
      cell: index % 11 === 6 ? null : cell,
      characterClass,
      coords:
        index % 9 === 4
          ? {
              x: FORT_PLACE.x + (index % 2 === 0 ? 300 : 4000),
              y: FORT_PLACE.y,
            }
          : FORT_PLACE,
      damage,
      health: Math.round(maxHealth * (index % 10 === 7 ? 0.38 : 1)),
      id,
      level,
      maxHealth,
      name,
      rank: id === PLAYER_ID ? 3 : index % 8 === 0 ? 2 : index % 2,
      town,
    })
  );

const isDefender = ({ health, side }: LivePlayer): boolean =>
  side === "defense" && health > 0;

/** Defenders and free cells near them, for the plans of the team. */
export const NEXT_MOVES: { cell: number; playerId: number }[] = (() => {
  const taken = new Set(
    LIVE_BATTLE.players
      .filter(({ health }) => health > 0)
      .map(({ cell }) => cell)
  );
  const enemySectors = new Set(
    LIVE_BATTLE.players
      .filter(({ health, side }) => side === "attack" && health > 0)
      .map(({ cell }) => sectorOf(cell))
  );
  return LIVE_BATTLE.players.filter(isDefender).flatMap(({ cell, id }) => {
    const free = Array.from({ length: cellCount }, (_, other) => other).filter(
      (other) =>
        !taken.has(other) &&
        !enemySectors.has(sectorOf(other)) &&
        !ATTACK_SECTORS.test(labelOf(other)) &&
        distanceOf(cell, other) >= 2 &&
        distanceOf(cell, other) <= MOVE_RANGE
    );
    if (free.length === 0) {
      return [];
    }
    const next = pick(free);
    taken.add(next);
    return [{ cell: next, playerId: id }];
  });
})();
