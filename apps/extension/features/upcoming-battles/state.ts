import type { AlertRule } from "../alerts/rules.ts";
import type { BattleSide } from "../fort-battle/battle.ts";

const MS_PER_MINUTE = 60_000;

/**
 * The chat and the battle's window give the start in different ways, a second or so apart. A
 * bigger difference means that the battle was moved.
 */
const START_TOLERANCE_MS = MS_PER_MINUTE;

/** A fort battle the player joined, before it starts. */
export interface UpcomingBattle {
  fortId: number;
  /** `null` while only the battle's window was seen, which doesn't have it. */
  name: string | null;
  side: BattleSide | null;
  /** Real time, in milliseconds. */
  startsAt: number;
}

export type BattlesChange =
  | { battles: readonly UpcomingBattle[]; type: "seen" }
  /** The battle is over, or the player isn't in it. */
  | { fortId: number; type: "gone" }
  | { type: "time" };

export interface BattlesUpdate {
  /** Battles that weren't known before, or that were moved. */
  added: UpcomingBattle[];
  /** By start. */
  state: UpcomingBattle[];
}

/** "Fort Alamo", or "Fort 251" while the name isn't known. */
export const battleNameOf = ({ fortId, name }: UpcomingBattle): string =>
  name ?? `Fort ${fortId}`;

/** The start on the whole minute: the times worked out here can be a second off. */
export const shownStartOf = ({ startsAt }: UpcomingBattle): number =>
  Math.round(startsAt / MS_PER_MINUTE) * MS_PER_MINUTE;

/** At least 1, so that it never says that a battle starts in 0 minutes. */
export const minutesUntil = (
  { startsAt }: UpcomingBattle,
  now: number
): number => Math.max(1, Math.round((startsAt - now) / MS_PER_MINUTE));

export const reminderTimeOf = (
  { startsAt }: UpcomingBattle,
  minutesBefore: number
): number => startsAt - minutesBefore * MS_PER_MINUTE;

const isSameStart = (a: UpcomingBattle, b: UpcomingBattle): boolean =>
  Math.abs(a.startsAt - b.startsAt) <= START_TOLERANCE_MS;

/** Adds what a source says to what is known: each leaves something out. */
const merge = (
  known: UpcomingBattle | undefined,
  seen: UpcomingBattle
): UpcomingBattle => ({
  ...seen,
  name: seen.name ?? known?.name ?? null,
  side: seen.side ?? known?.side ?? null,
  // Alerts are marked as sent by the start, so it has to stay the same.
  startsAt:
    known !== undefined && isSameStart(known, seen)
      ? known.startsAt
      : seen.startsAt,
});

/** Works out the next battles of a world. A fort has one battle at a time. */
export const updateBattles = (
  state: readonly UpcomingBattle[],
  change: BattlesChange,
  now: number
): BattlesUpdate => {
  const battles = new Map(state.map((battle) => [battle.fortId, battle]));
  const added = new Map<number, UpcomingBattle>();
  if (change.type === "gone") {
    battles.delete(change.fortId);
  }
  if (change.type === "seen") {
    for (const seen of change.battles) {
      const known = battles.get(seen.fortId);
      const battle = merge(known, seen);
      battles.set(battle.fortId, battle);
      if (known?.startsAt !== battle.startsAt) {
        added.set(battle.fortId, battle);
      }
    }
  }
  const isUpcoming = ({ startsAt }: UpcomingBattle): boolean => startsAt > now;
  return {
    added: [...added.values()].filter(isUpcoming),
    state: [...battles.values()]
      .filter(isUpcoming)
      .toSorted((a, b) => a.startsAt - b.startsAt),
  };
};

/** How long before a battle the alerts that are on remind the user, in minutes. */
export const reminderMinutesOf = (rules: readonly AlertRule[]): number[] => [
  ...new Set(
    rules.flatMap((rule) =>
      rule.kind === "fort-battle-starts" && rule.isOn ? [rule.value] : []
    )
  ),
];

/** When something is due next, a reminder or a start; `null` without battles. */
export const nextWake = (
  battles: readonly UpcomingBattle[],
  rules: readonly AlertRule[],
  now: number
): number | null => {
  const reminders = reminderMinutesOf(rules);
  const times = battles
    .flatMap((battle) => [
      battle.startsAt,
      ...reminders.map((minutes) => reminderTimeOf(battle, minutes)),
    ])
    .filter((time) => time > now);
  return times.length === 0 ? null : Math.min(...times);
};
