import { formatNumber } from "@western/ui/lib/text";

import {
  battleNameOf,
  minutesUntil,
  shownStartOf,
} from "../upcoming-battles/state.ts";
import type { UpcomingBattle } from "../upcoming-battles/state.ts";
import { formatValue } from "./rules.ts";
import type { Alert } from "./update-alerts.ts";

export interface AlertText {
  message: string;
  title: string;
}

const gaugeText = (
  name: string,
  { current, max }: { current: number; max: number }
): string => `${name}: ${formatNumber(current)} of ${formatNumber(max)}.`;

const START = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

const battleText = (battle: UpcomingBattle): string =>
  `${battleNameOf(battle)}: ${START.format(shownStartOf(battle))}.`;

/** The words of an alert's notification. */
export const textOf = (alert: Alert): AlertText => {
  switch (alert.kind) {
    case "cash-reaches": {
      return {
        message: `You have ${formatValue(alert.kind, alert.player.cash)} on hand.`,
        title: `Cash reached ${formatValue(alert.kind, alert.value)}`,
      };
    }
    case "empty-queue": {
      return {
        message: "Your character has nothing to do.",
        title: "Queue is empty",
      };
    }
    case "energy-below": {
      return {
        message: gaugeText("Energy", alert.player.energy),
        title: `Energy is below ${formatValue(alert.kind, alert.value)}`,
      };
    }
    case "energy-reaches": {
      return {
        message: gaugeText("Energy", alert.player.energy),
        title: `Energy reached ${formatValue(alert.kind, alert.value)}`,
      };
    }
    case "fort-battle-found": {
      return { message: battleText(alert.battle), title: "New fort battle" };
    }
    case "fort-battle-starts": {
      // The time that is really left: the computer may have been asleep.
      const minutes = minutesUntil(alert.battle, alert.now);
      return {
        message: battleText(alert.battle),
        title: `Fort battle starts in ${formatValue(alert.kind, minutes)}`,
      };
    }
    case "health-below": {
      return {
        message: gaugeText("Health", alert.player.health),
        title: `Health is below ${formatValue(alert.kind, alert.value)}`,
      };
    }
    case "health-reaches": {
      return {
        message: gaugeText("Health", alert.player.health),
        title: `Health reached ${formatValue(alert.kind, alert.value)}`,
      };
    }
    case "level-up": {
      return {
        message: `Your character reached level ${alert.level}.`,
        title: "Level up",
      };
    }
    case "motivation-below": {
      return {
        message: `${alert.jobName}: about ${alert.motivation}% left.`,
        title: "Motivation is low",
      };
    }
    default: {
      const unhandled: never = alert;
      throw new Error(`Unknown alert: ${JSON.stringify(unhandled)}`);
    }
  }
};
