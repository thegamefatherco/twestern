import { Button } from "@western/ui/components/button";
import { CalendarPlus } from "lucide-react";
import { useId } from "react";

import { Countdown } from "@/core/countdown";
import { downloadFile } from "@/core/download-file";

import type { AlertRule } from "../alerts/rules.ts";
import type { BattleSide } from "../fort-battle/battle.ts";
import { CALENDAR_TYPE, calendarFileName, toCalendar } from "./calendar.ts";
import { battleNameOf, reminderMinutesOf, shownStartOf } from "./state.ts";
import type { UpcomingBattle } from "./state.ts";

const DATE_FORMAT = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

const SIDE_TEXTS: Readonly<Record<BattleSide, string>> = {
  attack: "Attacking",
  defense: "Defending",
};

const BattleRow = ({
  battle,
  onExport,
}: {
  battle: UpcomingBattle;
  onExport: () => void;
}) => {
  const name = battleNameOf(battle);
  return (
    <li className="flex flex-wrap items-center gap-2 border p-2 text-xs">
      <div className="min-w-0 flex-1 basis-40">
        <p className="truncate font-medium">{name}</p>
        <p className="text-muted-foreground">
          {DATE_FORMAT.format(shownStartOf(battle))}
        </p>
        <p className="text-muted-foreground">
          {battle.side === null ? null : `${SIDE_TEXTS[battle.side]} · `}
          <Countdown endsAt={battle.startsAt} />
        </p>
      </div>
      <Button
        aria-label={`Add to calendar: ${name}`}
        onClick={onExport}
        size="sm"
        variant="outline"
      >
        <CalendarPlus aria-hidden data-icon="inline-start" />
        Add to calendar
      </Button>
    </li>
  );
};

/** The fort battles the player joined, to take to a calendar. */
export const BattleList = ({
  battles,
  rules,
  server,
}: {
  battles: readonly UpcomingBattle[];
  /** The world's alerts: those for a battle's start become the calendar's reminders. */
  rules: readonly AlertRule[];
  server: string;
}) => {
  const headingId = useId();
  const exportBattles = (exported: readonly UpcomingBattle[]): void => {
    const text = toCalendar(exported, {
      now: Date.now(),
      reminders: reminderMinutesOf(rules),
      server,
    });
    downloadFile(calendarFileName(exported), text, CALENDAR_TYPE);
  };
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h2 className="text-xs font-medium" id={headingId}>
        Your fort battles
      </h2>
      {battles.length === 0 ? (
        <p className="text-muted-foreground text-xs">
          Join a fort battle in the game, and it shows up here.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {battles.map((battle) => (
            <BattleRow
              battle={battle}
              key={battle.fortId}
              onExport={() => {
                exportBattles([battle]);
              }}
            />
          ))}
        </ul>
      )}
      {battles.length > 1 ? (
        <Button
          className="self-start"
          onClick={() => {
            exportBattles(battles);
          }}
          size="sm"
          variant="outline"
        >
          <CalendarPlus aria-hidden data-icon="inline-start" />
          Export all
        </Button>
      ) : null}
    </section>
  );
};
