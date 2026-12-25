/** The game's id for the window with past battles and their results. */
export const RESULTS_WINDOW_UID = "cemetery";

const BATTLE_WINDOW_UID = /^fortbattle-m?(?<fortId>\d+)$/u;

/** The game's id for a fort battle's window; a maneuver at the same fort has its own. */
export const battleWindowUid = (fortId: number, isManeuver: boolean): string =>
  `fortbattle-${isManeuver ? "m" : ""}${fortId}`;

/** The fort of a battle window, or null for any other window. */
export const fortIdOf = (uid: string): number | null => {
  const fortId = BATTLE_WINDOW_UID.exec(uid)?.groups?.fortId;
  return fortId === undefined ? null : Number(fortId);
};

/** Whether the overview has something to show for a window. */
export const isFortBattleWindow = (uid: string): boolean =>
  uid === RESULTS_WINDOW_UID || fortIdOf(uid) !== null;
