/** A made-up battle for the tests, as the game sends it when it is over. */

const LOG_TYPES = [
  "ROUNDSTART",
  "CHARTURN",
  "CHARTARGET",
  "CHARHEALTH",
  "CHARONLINE",
  "SHOOTAT",
  "KILLED",
  "HIT",
  "MOVED",
  "SOMETHING_NEW",
] as const;

type LogType = (typeof LOG_TYPES)[number];

const entry = (type: LogType, value: number): number[] => [
  LOG_TYPES.indexOf(type),
  value,
];

const turn = (
  playerId: number,
  { health, isOnline = true }: { health: number; isOnline?: boolean },
  ...entries: readonly number[][]
): number[] => [
  ...entry("CHARTURN", playerId),
  // Where the player wants to go. Nobody gets there in this battle.
  ...entry("CHARTARGET", 3),
  ...entry("CHARHEALTH", health),
  ...entry("CHARONLINE", isOnline ? 1 : 0),
  ...entries.flat(),
];

const playerJson = (
  id: number,
  cell: number,
  health: number,
  charclass: number
) => ({
  charclass,
  charlevel: 250,
  dodgecount: 0,
  finishedhp: 0,
  firstroundpos: cell,
  hitcount: 0,
  maxhp: 1000,
  misscount: 0,
  name: `Player ${id}`,
  onlinecount: 0,
  starthp: health,
  // Not always where the player stood when the battle began.
  startposidx: 7,
  takendamage: 0,
  totalcauseddamage: 0,
  townname: "",
  weaponmaxdmg: 90,
  weaponmindmg: 40,
  westid: id,
});

/** On a map of 4 by 3 cells. 11 and 12 defend, 21 and 22 attack. */
export const PAST_RESULT_JSON = {
  attackerlist: [playerJson(21, 10, 1000, 1), playerJson(22, 11, 200, 3)],
  battleid: 723,
  defenderlist: [playerJson(11, 0, 1000, 2), playerJson(12, 1, 500, 0)],
  log: [
    ...entry("ROUNDSTART", 2),
    // Trades places with 12, whose own turn doesn't mention it.
    ...turn(
      11,
      { health: 1000 },
      entry("SHOOTAT", 21),
      entry("HIT", 300),
      entry("MOVED", 1)
    ),
    ...turn(12, { health: 500, isOnline: false }, entry("SHOOTAT", 21)),
    ...turn(21, { health: 700 }, entry("SHOOTAT", 11), entry("HIT", 50)),
    ...turn(22, { health: 200 }, entry("SOMETHING_NEW", 5), entry("MOVED", 6)),
    ...entry("ROUNDSTART", 3),
    // More damage than 22 had health left.
    ...turn(11, { health: 950 }, entry("SHOOTAT", 22), entry("KILLED", 250)),
    // To the cell of 22, who is out by now.
    ...turn(
      12,
      { health: 500 },
      entry("SHOOTAT", 21),
      entry("HIT", 100),
      entry("MOVED", 6)
    ),
    ...turn(21, { health: 600 }, entry("MOVED", 9)),
  ],
  logtypes: [...LOG_TYPES],
  map: { height: 3, width: 4 },
};
