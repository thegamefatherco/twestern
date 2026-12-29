import { expect, test } from "bun:test";

import { calendarFileName, toCalendar } from "./calendar.ts";
import type { UpcomingBattle } from "./state.ts";

const OPTIONS = {
  now: Date.UTC(2026, 11, 28, 9, 5, 7),
  reminders: [60, 10],
  server: "ro16.the-west.ro",
};

const battle = (change: Partial<UpcomingBattle> = {}): UpcomingBattle => ({
  fortId: 251,
  name: "Alamo",
  side: "defense",
  startsAt: Date.UTC(2026, 11, 28, 18, 29, 59, 400),
  ...change,
});

const CONTINUATION = /\r\n /gu;
const linesOf = (text: string): string[] =>
  text.replaceAll(CONTINUATION, "").split("\r\n");

test("writes a battle with its reminders", () => {
  expect(linesOf(toCalendar([battle()], OPTIONS))).toEqual([
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Western//Fort battles//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    "UID:fort-battle-251-20261228T183000Z@ro16.the-west.ro",
    "DTSTAMP:20261228T090507Z",
    "DTSTART:20261228T183000Z",
    "DTEND:20261228T193000Z",
    "SUMMARY:Fort battle: Alamo (defending)",
    String.raw`DESCRIPTION:The West\, ro16.the-west.ro`,
    "URL:https://ro16.the-west.ro/game.php",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:Fort battle: Alamo (defending)",
    "TRIGGER:-PT60M",
    "END:VALARM",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "DESCRIPTION:Fort battle: Alamo (defending)",
    "TRIGGER:-PT10M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]);
});

test("a fort's name can't add lines of its own", () => {
  const name = "A;B,C\\D\r\nEND:VEVENT\nX";
  const lines = linesOf(toCalendar([battle({ name, side: null })], OPTIONS));
  expect(lines).toContain(
    String.raw`SUMMARY:Fort battle: A\;B\,C\\D\nEND:VEVENT\nX`
  );
  expect(lines.filter((line) => line === "END:VEVENT")).toHaveLength(1);
});

test("folds long lines at 75 bytes, without splitting a character", () => {
  const name = "Ștefan cel Mare 🏰 ".repeat(8).trim();
  const text = toCalendar([battle({ name, side: null })], OPTIONS);
  for (const line of text.split("\r\n")) {
    expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  }
  expect(text).not.toContain("\u{FFFD}");
  expect(linesOf(text)).toContain(`SUMMARY:Fort battle: ${name}`);
});

test("names the file after its battle", () => {
  expect(calendarFileName([battle()])).toBe("fort-251.ics");
  expect(calendarFileName([battle(), battle({ fortId: 1 })])).toBe(
    "fort-battles.ics"
  );
});
