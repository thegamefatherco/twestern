import { Button } from "@western/ui/components/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@western/ui/components/empty";
import { Bell, ListTodo } from "lucide-react";
import { useEffect, useState } from "react";

import { useStorageItem } from "@/core/use-storage-item";
import { useGameServer } from "@/shell/game-server";
import { useOpenTool } from "@/shell/tool-navigation";

import { formatDuration } from "./format-duration.ts";
import type { GameTask } from "./messages.ts";
import type { TasksState } from "./state.ts";
import { tasksItem } from "./storage.ts";

const TICK_MS = 1000;
const ICON_SIZE = 40;
const MS_PER_SECOND = 1000;
const NUMBER = new Intl.NumberFormat("en");
/** Jobs can take 15 seconds, and a full queue can run past midnight. */
const TIME = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  weekday: "short",
});

const Countdown = ({ endsAt }: { endsAt: number }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, TICK_MS);
    return () => {
      clearInterval(timer);
    };
  }, []);
  return (
    <span className="ml-auto text-sm font-medium tabular-nums">
      {formatDuration((endsAt - now) / MS_PER_SECOND)}
    </span>
  );
};

const TaskRow = ({
  isCurrent,
  motivation,
  task,
}: {
  isCurrent: boolean;
  motivation: number | undefined;
  task: GameTask;
}) => (
  <li className="flex items-center gap-3 border p-2">
    <img
      alt=""
      className="size-10 shrink-0 object-contain"
      height={ICON_SIZE}
      src={task.iconUrl}
      width={ICON_SIZE}
    />
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="text-sm font-medium">
        {task.job?.name ?? task.title}
      </span>
      <span className="text-muted-foreground text-xs">
        {TIME.formatRange(task.startsAt, task.endsAt)}
      </span>
      {task.travelTime > 0 ? (
        <span className="text-muted-foreground text-xs">
          Travel first: {formatDuration(task.travelTime)}
        </span>
      ) : null}
      {task.job === undefined ? null : (
        <span className="text-muted-foreground text-xs">
          Work: {formatDuration(task.job.duration)} · Skill points:{" "}
          {NUMBER.format(task.job.skillPoints)} · Motivation:{" "}
          {motivation === undefined ? "Unknown" : `≈ ${motivation}%`}
        </span>
      )}
    </div>
    {isCurrent ? <Countdown endsAt={task.endsAt} /> : null}
  </li>
);

const NoTasks = ({ isKnown }: { isKnown: boolean }) => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <ListTodo aria-hidden />
      </EmptyMedia>
      <EmptyTitle>{isKnown ? "The queue is empty" : "No tasks yet"}</EmptyTitle>
      <EmptyDescription>
        {isKnown
          ? "Start something in the game and it shows up here."
          : "Open a world in The West, or reload its page if it is already open."}
      </EmptyDescription>
    </EmptyHeader>
  </Empty>
);

const TaskList = ({ state }: { state: TasksState | undefined }) => {
  if (state === undefined || state.tasks.length === 0) {
    return <NoTasks isKnown={state !== undefined} />;
  }
  return (
    <ol className="flex flex-col gap-2">
      {state.tasks.map((task, position) => (
        <TaskRow
          isCurrent={position === 0}
          key={task.queueId}
          motivation={
            task.job === undefined
              ? undefined
              : state.motivations[task.job.id]?.value
          }
          task={task}
        />
      ))}
    </ol>
  );
};

export const TasksTool = () => {
  const openTool = useOpenTool();
  const server = useGameServer();
  const servers = useStorageItem(tasksItem);
  // Nothing to show yet: an empty state here would flash before the tasks.
  if (servers === undefined) {
    return null;
  }
  return (
    <div className="flex flex-col gap-4 p-3">
      <TaskList state={server === null ? undefined : servers[server]} />
      <Button
        className="self-start"
        onClick={() => {
          openTool("alerts");
        }}
        size="sm"
        variant="outline"
      >
        <Bell aria-hidden data-icon="inline-start" />
        Set up alerts
      </Button>
    </div>
  );
};
