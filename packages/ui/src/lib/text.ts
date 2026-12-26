/** Words and numbers as the user reads them. No React and no DOM: the extension's background uses it too. */

const NUMBER = new Intl.NumberFormat("en");

/** "1,240" */
export const formatNumber = (value: number): string => NUMBER.format(value);

const COMPACT_NUMBER = new Intl.NumberFormat("en", {
  maximumSignificantDigits: 3,
  notation: "compact",
});

/** "950", "1.24k" or "1.2M": at most three digits, for where there is little room. */
export const formatCompact = (value: number): string =>
  COMPACT_NUMBER.format(value).replace("K", "k");

/** "soldier" as "Soldier", such as for the game's keys. */
export const capitalize = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1);
