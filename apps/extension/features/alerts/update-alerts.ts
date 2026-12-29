import type { PlayerSnapshot } from "@western/player/snapshot-schema";

import type { TasksUpdate } from "../tasks/state.ts";
import { reminderTimeOf } from "../upcoming-battles/state.ts";
import type {
  BattlesUpdate,
  UpcomingBattle,
} from "../upcoming-battles/state.ts";
import { isValueRule } from "./rules.ts";
import type {
  AlertRule,
  BattleAlertRule,
  EventAlertRule,
  MotivationAlertRule,
  StatAlertKind,
  StatAlertRule,
} from "./rules.ts";

const PERCENT = 100;

export interface AlertState {
  /** Alerts already reported, until what they watch is back to normal. */
  firedKeys: string[];
  /** The highest level seen, and whose it is. */
  lastLevel: { level: number; playerId: number } | null;
}

/** An alert to notify about. */
export type Alert = { key: string; soundId?: string } & (
  | { kind: "empty-queue" }
  | { battle: UpcomingBattle; kind: "fort-battle-found" }
  | { battle: UpcomingBattle; kind: "fort-battle-starts"; now: number }
  | { jobName: string; kind: "motivation-below"; motivation: number }
  | { kind: "level-up"; level: number }
  | { kind: StatAlertKind; player: PlayerSnapshot; value: number }
);

export type AlertChange =
  /** `now` is real time, in milliseconds. */
  | { now: number; type: "battles"; update: BattlesUpdate }
  | { player: PlayerSnapshot; type: "player" }
  | { type: "tasks"; update: TasksUpdate };

export interface AlertsUpdate {
  alerts: Alert[];
  state: AlertState;
}

/** What one rule makes of a change. */
interface RuleResult {
  alerts: Alert[];
  firedKeys: string[];
}

const NOTHING: RuleResult = { alerts: [], firedKeys: [] };

export const EMPTY_ALERT_STATE: AlertState = { firedKeys: [], lastLevel: null };

interface Gauge {
  current: number;
  max: number;
}

/** Compared without dividing, so 57 of 100 is exactly 57%. Null while the maximum is unknown. */
const isBelow = ({ current, max }: Gauge, percent: number): boolean | null =>
  max > 0 ? current * PERCENT < percent * max : null;

const hasReached = (gauge: Gauge, percent: number): boolean | null => {
  const isUnder = isBelow(gauge, percent);
  return isUnder === null ? null : !isUnder;
};

/** Whether a stat is where the rule wants it, or null while the game hasn't said. */
const isStatMet = (
  { kind, value }: StatAlertRule,
  { cash, energy, health }: PlayerSnapshot
): boolean | null => {
  switch (kind) {
    case "cash-reaches": {
      return cash >= value;
    }
    case "energy-below": {
      return isBelow(energy, value);
    }
    case "energy-reaches": {
      return hasReached(energy, value);
    }
    case "health-below": {
      return isBelow(health, value);
    }
    case "health-reaches": {
      return hasReached(health, value);
    }
    default: {
      const unhandled: never = kind;
      throw new Error(`Unknown alert: ${String(unhandled)}`);
    }
  }
};

/** A rule the change says nothing about: what it already reported stays reported. */
const keepFired = (
  { id }: AlertRule,
  fired: ReadonlySet<string>
): RuleResult => ({
  alerts: [],
  firedKeys: [...fired].filter((key) => key === id || key.startsWith(`${id}:`)),
});

const checkStat = (
  rule: StatAlertRule,
  player: PlayerSnapshot,
  fired: ReadonlySet<string>
): RuleResult => {
  const { id: key, kind, value } = rule;
  const isMet = isStatMet(rule, player);
  if (isMet === null) {
    return keepFired(rule, fired);
  }
  if (!isMet) {
    return NOTHING;
  }
  return {
    alerts: fired.has(key) ? [] : [{ key, kind, player, value }],
    firedKeys: [key],
  };
};

/** Each job is reported on its own, and stays reported while it is low, even out of the queue. */
const checkMotivation = (
  rule: MotivationAlertRule,
  { finished, state: { motivations, tasks } }: TasksUpdate,
  fired: ReadonlySet<string>
): RuleResult => {
  const prefix = `${rule.id}:`;
  const isLow = (jobId: number | string): boolean => {
    const known = motivations[jobId];
    return known !== undefined && known.value < rule.value;
  };
  const firedKeys = new Set(
    [...fired].filter(
      (key) => key.startsWith(prefix) && isLow(key.slice(prefix.length))
    )
  );
  const alerts: Alert[] = [];
  for (const { job } of [...finished, ...tasks]) {
    if (job === undefined || !isLow(job.id)) {
      continue;
    }
    const key = `${prefix}${job.id}`;
    if (!firedKeys.has(key)) {
      firedKeys.add(key);
      alerts.push({
        jobName: job.name,
        key,
        kind: "motivation-below",
        motivation: motivations[job.id]?.value ?? 0,
      });
    }
  }
  return { alerts, firedKeys: [...firedKeys] };
};

/**
 * Each battle is reported on its own. The start is part of the key, so a battle that is moved is
 * reported again.
 */
const checkBattleStart = (
  rule: BattleAlertRule,
  { now, update }: Extract<AlertChange, { type: "battles" }>,
  fired: ReadonlySet<string>
): RuleResult => {
  const due = update.state
    .filter(
      (battle) =>
        battle.startsAt > now && reminderTimeOf(battle, rule.value) <= now
    )
    .map((battle) => ({
      battle,
      key: `${rule.id}:${battle.fortId}:${battle.startsAt}`,
    }));
  return {
    alerts: due
      .filter(({ key }) => !fired.has(key))
      .map(({ battle, key }) => ({ battle, key, kind: rule.kind, now })),
    firedKeys: due.map(({ key }) => key),
  };
};

/** Events are over at once, so nothing marks them as reported. */
const checkEvent = (
  { id: key, kind }: EventAlertRule,
  change: AlertChange,
  isLevelUp: boolean
): RuleResult => {
  switch (change.type) {
    case "battles": {
      return kind === "fort-battle-found"
        ? {
            alerts: change.update.added.map((battle) => ({
              battle,
              key: `${key}:${battle.fortId}`,
              kind,
            })),
            firedKeys: [],
          }
        : NOTHING;
    }
    case "player": {
      return kind === "level-up" && isLevelUp
        ? { alerts: [{ key, kind, level: change.player.level }], firedKeys: [] }
        : NOTHING;
    }
    case "tasks": {
      return kind === "empty-queue" && change.update.isQueueEmptied
        ? { alerts: [{ key, kind }], firedKeys: [] }
        : NOTHING;
    }
    default: {
      const unhandled: never = change;
      throw new Error(`Unknown change: ${JSON.stringify(unhandled)}`);
    }
  }
};

const checkRule = (
  rule: AlertRule,
  change: AlertChange,
  fired: ReadonlySet<string>,
  isLevelUp: boolean
): RuleResult => {
  if (!isValueRule(rule)) {
    return checkEvent(rule, change, isLevelUp);
  }
  if (rule.kind === "fort-battle-starts") {
    return change.type === "battles"
      ? checkBattleStart(rule, change, fired)
      : keepFired(rule, fired);
  }
  if (rule.kind === "motivation-below") {
    return change.type === "tasks"
      ? checkMotivation(rule, change.update, fired)
      : keepFired(rule, fired);
  }
  if (change.type === "player") {
    return checkStat(rule, change.player, fired);
  }
  return keepFired(rule, fired);
};

/** Levels never drop: a lower one comes from a game tab that is out of date. */
const nextLevel = (
  last: AlertState["lastLevel"],
  { id: playerId, level }: PlayerSnapshot
): AlertState["lastLevel"] =>
  last?.playerId === playerId && last.level >= level
    ? last
    : { level, playerId };

/** Works out what to notify about on one server, and what counts as reported from now on. */
export const updateAlerts = (
  { firedKeys, lastLevel }: AlertState,
  rules: readonly AlertRule[],
  change: AlertChange
): AlertsUpdate => {
  const level =
    change.type === "player" ? nextLevel(lastLevel, change.player) : lastLevel;
  const isLevelUp =
    lastLevel !== null &&
    level?.playerId === lastLevel.playerId &&
    level.level > lastLevel.level;
  const fired = new Set(firedKeys);
  // Rules that are off or deleted lose their marks, so turning one on again reports afresh.
  const results = rules
    .filter(({ isOn }) => isOn)
    .map((rule) => {
      const result = checkRule(rule, change, fired, isLevelUp);
      return {
        ...result,
        alerts: result.alerts.map((alert) => ({
          ...alert,
          soundId: rule.soundId,
        })),
      };
    });
  return {
    alerts: results.flatMap(({ alerts }) => alerts),
    state: {
      firedKeys: results.flatMap((result) => result.firedKeys),
      lastLevel: level,
    },
  };
};
