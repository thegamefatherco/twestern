import { GAME_PATH } from "@western/proxy/domains";

import { battleNameOf, shownStartOf } from "./state.ts";
import type { UpcomingBattle } from "./state.ts";

export const CALENDAR_TYPE = "text/calendar;charset=utf-8";

/** The game doesn't say how long a battle lasts. */
const EVENT_MS = 3_600_000;

/** The longest line the format allows, in bytes, without its line break. */
const MAX_LINE_BYTES = 75;
const LINE_BREAK = "\r\n";

const SPECIAL_CHARACTERS = /[\\;,]/gu;
const LINE_BREAKS = /\r\n|\r|\n/gu;

const encoder = new TextEncoder();

/** Names come from other players, so they can't be allowed to start a line of their own. */
const escapeText = (text: string): string =>
  text
    .replaceAll(SPECIAL_CHARACTERS, String.raw`\$&`)
    .replaceAll(LINE_BREAKS, String.raw`\n`);

/** Splits a long line; the next part starts with a space. Never splits a character. */
const foldLine = (line: string): string => {
  const parts: string[] = [];
  let part = "";
  let size = 0;
  for (const character of line) {
    const bytes = encoder.encode(character).length;
    if (size + bytes > MAX_LINE_BYTES) {
      parts.push(part);
      part = " ";
      size = 1;
    }
    part += character;
    size += bytes;
  }
  return [...parts, part].join(LINE_BREAK);
};

/** "20261228T183000Z" */
const formatTime = (time: number): string =>
  new Date(time).toISOString().replaceAll(/[-:]|\.\d+/gu, "");

const SIDE_TEXTS = { attack: "attacking", defense: "defending" } as const;

const eventLines = (
  battle: UpcomingBattle,
  { now, reminders, server }: CalendarOptions
): string[] => {
  const start = shownStartOf(battle);
  const side = battle.side === null ? "" : ` (${SIDE_TEXTS[battle.side]})`;
  const title = escapeText(`Fort battle: ${battleNameOf(battle)}${side}`);
  return [
    "BEGIN:VEVENT",
    // The same each time, so a calendar can tell that it already has the battle.
    `UID:fort-battle-${battle.fortId}-${formatTime(start)}@${server}`,
    `DTSTAMP:${formatTime(now)}`,
    `DTSTART:${formatTime(start)}`,
    `DTEND:${formatTime(start + EVENT_MS)}`,
    `SUMMARY:${title}`,
    `DESCRIPTION:${escapeText(`The West, ${server}`)}`,
    `URL:https://${server}${GAME_PATH}`,
    ...reminders.flatMap((minutes) => [
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${title}`,
      `TRIGGER:-PT${minutes}M`,
      "END:VALARM",
    ]),
    "END:VEVENT",
  ];
};

export interface CalendarOptions {
  /** Real time, in milliseconds. */
  now: number;
  /** Minutes before each battle. */
  reminders: readonly number[];
  /** The host of the battles' world. */
  server: string;
}

/** The battles as an iCalendar file (RFC 5545), which other calendars can import. */
export const toCalendar = (
  battles: readonly UpcomingBattle[],
  options: CalendarOptions
): string =>
  [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Western//Fort battles//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...battles.flatMap((battle) => eventLines(battle, options)),
    "END:VCALENDAR",
  ]
    .map((line) => foldLine(line) + LINE_BREAK)
    .join("");

/** "fort-251.ics", or "fort-battles.ics" for several. */
export const calendarFileName = (
  battles: readonly UpcomingBattle[]
): string => {
  const [first, ...others] = battles;
  return first !== undefined && others.length === 0
    ? `fort-${first.fortId}.ics`
    : "fort-battles.ics";
};
