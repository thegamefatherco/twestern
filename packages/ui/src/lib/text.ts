/** Words and numbers as the user reads them. No React and no DOM: the extension's background uses it too. */

const NUMBER = new Intl.NumberFormat("en");

/** "1,240" */
export const formatNumber = (value: number): string => NUMBER.format(value);

/** "soldier" as "Soldier", such as for the game's keys. */
export const capitalize = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1);
