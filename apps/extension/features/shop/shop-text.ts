import type { PlayerSnapshot } from "@western/player/snapshot-schema";
import { formatNumber } from "@western/ui/lib/text";

import { isAmount } from "./order.ts";
import type { ShopCurrency } from "./order.ts";
import { estimateDuration } from "./pacing.ts";
import type { Pacing } from "./pacing.ts";
import type { RunOutcome } from "./purchase.ts";
import type { ShopOffer } from "./read-shop.ts";
import type { StoredRun } from "./storage.ts";

const MS_PER_MINUTE = 60_000;
const MINUTES_PER_HOUR = 60;

/**
 * How late the game's page can be with its news: it waits up to 30 seconds for the game, and
 * browsers slow down the timers of tabs in the background.
 */
const STALE_MS = 120_000;

export const CURRENCY_NAMES: Readonly<Record<ShopCurrency, string>> = {
  bonds: "Bonds",
  dollar: "Cash",
  veteran: "Veteran points",
};

/** "$1,200", "1,200 bonds" or "1,200 veteran points". */
export const formatPrice = (currency: ShopCurrency, price: number): string =>
  currency === "dollar"
    ? `$${formatNumber(price)}`
    : `${formatNumber(price)} ${CURRENCY_NAMES[currency].toLowerCase()}`;

/** What the player can spend. The shop also takes cash from the bank. */
export const balanceOf = (
  { bonds, cash, deposit, veteranPoints }: PlayerSnapshot,
  currency: ShopCurrency
): number => {
  switch (currency) {
    case "bonds": {
      return bonds;
    }
    case "dollar": {
      return cash + deposit;
    }
    case "veteran": {
      return veteranPoints;
    }
    default: {
      const unhandled: never = currency;
      throw new Error(`Unknown currency: ${String(unhandled)}`);
    }
  }
};

/** The amount that was typed, or null when it can't be bought. */
export const parseAmount = (text: string): number | null => {
  const amount = text.trim() === "" ? Number.NaN : Number(text);
  return isAmount(amount) ? amount : null;
};

/** "less than a minute", "about 4 min" or "about 2 h 5 min". */
export const durationText = (amount: number, pacing: Pacing): string => {
  const total = Math.round(estimateDuration(amount, pacing) / MS_PER_MINUTE);
  if (total === 0) {
    return "less than a minute";
  }
  const hours = Math.floor(total / MINUTES_PER_HOUR);
  const minutes = total % MINUTES_PER_HOUR;
  return [
    "about",
    ...(hours === 0 ? [] : [`${hours} h`]),
    ...(minutes === 0 ? [] : [`${minutes} min`]),
  ].join(" ");
};

export const findOffers = (
  offers: readonly ShopOffer[],
  search: string
): ShopOffer[] => {
  const wanted = search.trim().toLowerCase();
  return offers.filter(({ name }) => name.toLowerCase().includes(wanted));
};

/** Whether the game's page still works on an order. It says nothing when its tab is closed. */
export const isRunning = (run: StoredRun | null, now: number): boolean =>
  run !== null &&
  run.outcome === null &&
  // During a pause there is no news until its end.
  now - Math.max(run.updatedAt, run.nextAt ?? 0) < STALE_MS;

const OUTCOME_TEXTS: Readonly<Record<RunOutcome, string>> = {
  done: "Done.",
  failed:
    "Stopped: the game's answer couldn't be read. Check your inventory before you buy more: the last item may have been bought.",
  "no-answer":
    "Stopped: the game didn't answer. Check your inventory before you buy more: the last item may have been bought.",
  refused: "Stopped: the game refused.",
  stopped: "Stopped.",
  unavailable:
    "The shop doesn't have this item. Open the Union Pacific shop in the game, then try again.",
};

/** How an order ended, for one that isn't running. */
export const outcomeText = ({ outcome }: StoredRun): string =>
  outcome === null
    ? "Stopped: the game's tab was closed or stopped answering. Check your inventory before you buy more."
    : OUTCOME_TEXTS[outcome];
