/** What all the made-up data has in common. */

/** Looks like a world of the .net market, but there is none with this number. */
export const SERVER = "en99.the-west.net";
export const MARKET = "the-west.net";
export const WORLD_NAME = "Dry Creek";
export const PLAYER_ID = 1;
export const PLAYER_NAME = "Nell Calloway";
export const PLAYER_LEVEL = 142;
export const FORT_ID = 87;

/** The browser's time zone, so that the pictures don't depend on whoever takes them. */
export const TIME_ZONE = "Europe/Berlin";
/** The time in all pictures: a Friday evening in that zone. */
export const NOW = Date.UTC(2027, 0, 15, 18, 12, 0);

const MS_PER_SECOND = 1000;
export const seconds = (count: number): number => count * MS_PER_SECOND;
export const minutes = (count: number): number => seconds(count * 60);
export const hours = (count: number): number => minutes(count * 60);
