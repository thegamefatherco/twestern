import { formatNumber } from "@western/ui/lib/text";

/** Alerts for one moment, so there is nothing to set. */
export type EventAlertKind = "empty-queue" | "fort-battle-found" | "level-up";

export type StatAlertKind =
  | "cash-reaches"
  | "energy-below"
  | "energy-reaches"
  | "health-below"
  | "health-reaches";

/** Alerts that compare something with a value the user picks. */
export type ValueAlertKind =
  | StatAlertKind
  | "fort-battle-starts"
  | "motivation-below";

export type AlertKind = EventAlertKind | ValueAlertKind;

interface AlertRuleBase {
  id: string;
  isOn: boolean;
  /** One of the user's sounds; without one, the browser's own sound is used. */
  soundId?: string;
}

export interface EventAlertRule extends AlertRuleBase {
  kind: EventAlertKind;
}

export interface StatAlertRule extends AlertRuleBase {
  kind: StatAlertKind;
  /** Dollars for cash, percent for the rest. */
  value: number;
}

export interface MotivationAlertRule extends AlertRuleBase {
  kind: "motivation-below";
  /** Percent. */
  value: number;
}

export interface BattleAlertRule extends AlertRuleBase {
  kind: "fort-battle-starts";
  /** Minutes before the start. */
  value: number;
}

export type ValueAlertRule =
  | BattleAlertRule
  | MotivationAlertRule
  | StatAlertRule;

/** One alert in a world's list. */
export type AlertRule = EventAlertRule | ValueAlertRule;

interface AlertKindInfo {
  hint: string;
  label: string;
}

interface ValueAlertKindInfo extends AlertKindInfo {
  defaultValue: number;
  max: number;
  unit: "$" | "%" | "min";
}

export const MIN_VALUE = 1;
const MAX_PERCENT = 100;
const MINUTES_PER_DAY = 1440;

export const EVENT_ALERTS: Record<EventAlertKind, AlertKindInfo> = {
  "empty-queue": {
    hint: "When the last task ends or is cancelled.",
    label: "Queue is empty",
  },
  "fort-battle-found": {
    hint: "When Western first sees a battle you joined.",
    label: "New fort battle",
  },
  "level-up": {
    hint: "When your character gains a level.",
    label: "Level up",
  },
};

export const VALUE_ALERTS: Record<ValueAlertKind, ValueAlertKindInfo> = {
  "cash-reaches": {
    defaultValue: 1000,
    hint: "Cash on hand, without the bank.",
    label: "Cash reaches",
    max: Number.MAX_SAFE_INTEGER,
    unit: "$",
  },
  "energy-below": {
    defaultValue: 10,
    hint: "Part of your maximum energy.",
    label: "Energy is below",
    max: MAX_PERCENT,
    unit: "%",
  },
  "energy-reaches": {
    defaultValue: 100,
    hint: "Part of your maximum energy; 100% is full.",
    label: "Energy reaches",
    max: MAX_PERCENT,
    unit: "%",
  },
  "fort-battle-starts": {
    defaultValue: 60,
    hint: "Minutes before a battle you joined. Add several to be reminded more than once.",
    label: "Fort battle starts in",
    max: MINUTES_PER_DAY,
    unit: "min",
  },
  "health-below": {
    defaultValue: 30,
    hint: "Part of your maximum health.",
    label: "Health is below",
    max: MAX_PERCENT,
    unit: "%",
  },
  "health-reaches": {
    defaultValue: 100,
    hint: "Part of your maximum health; 100% is full.",
    label: "Health reaches",
    max: MAX_PERCENT,
    unit: "%",
  },
  "motivation-below": {
    defaultValue: 75,
    hint: "For each job in your queue. It is known once the game, or a script such as The West Inventory Reloaded, has loaded the jobs list.",
    label: "Motivation is below",
    max: MAX_PERCENT,
    unit: "%",
  },
};

/** The "Add alert" menu, in order. */
export const ALERT_KINDS: readonly AlertKind[] = [
  "empty-queue",
  "motivation-below",
  "fort-battle-starts",
  "fort-battle-found",
  "cash-reaches",
  "health-below",
  "health-reaches",
  "energy-below",
  "energy-reaches",
  "level-up",
];

export const isEventKind = (kind: AlertKind): kind is EventAlertKind =>
  kind in EVENT_ALERTS;

export const isValueRule = (rule: AlertRule): rule is ValueAlertRule =>
  !isEventKind(rule.kind);

export const infoOf = (kind: AlertKind): AlertKindInfo =>
  isEventKind(kind) ? EVENT_ALERTS[kind] : VALUE_ALERTS[kind];

/** The number typed for a kind of alert, or null when it can't be used. */
export const parseValue = (
  kind: ValueAlertKind,
  text: string
): number | null => {
  const value = Number(text);
  const isValid =
    Number.isInteger(value) &&
    value >= MIN_VALUE &&
    value <= VALUE_ALERTS[kind].max;
  return isValid ? value : null;
};

/** "$1,000", "30%" or "60 min". */
export const formatValue = (kind: ValueAlertKind, value: number): string => {
  const number = formatNumber(value);
  const { unit } = VALUE_ALERTS[kind];
  switch (unit) {
    case "$": {
      return `$${number}`;
    }
    case "%": {
      return `${number}%`;
    }
    case "min": {
      return `${number} min`;
    }
    default: {
      const unhandled: never = unit;
      throw new Error(`Unknown unit: ${String(unhandled)}`);
    }
  }
};

/** "Cash reaches $1,000", or only the label when there is no value. */
export const describeRule = (rule: AlertRule): string =>
  isValueRule(rule)
    ? `${VALUE_ALERTS[rule.kind].label} ${formatValue(rule.kind, rule.value)}`
    : EVENT_ALERTS[rule.kind].label;
