import { Button } from "@western/ui/components/button";
import { EmptyState } from "@western/ui/components/empty-state";
import { formatNumber } from "@western/ui/lib/text";
import { Bell, ListTodo } from "lucide-react";

import { Countdown } from "@/core/countdown";
import { formatDuration } from "@/core/format-duration";
import { useOpenTool } from "@/shell/tool-navigation";
import { useServerItem } from "@/shell/use-server-item";

import type { GameTask } from "./messages.ts";
import type { TasksState } from "./state.ts";
import { tasksItem } from "./storage.ts";

const ICON_SIZE = 40;
/** Jobs can take 15 seconds, and a full queue can run past midnight. */
const TIME = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  weekday: "short",
});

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
          {formatNumber(task.job.skillPoints)} · Motivation:{" "}
          {motivation === undefined ? "Unknown" : `≈ ${motivation}%`}
        </span>
      )}
    </div>
    {isCurrent ? (
      <span className="ml-auto text-sm font-medium">
        <Countdown endsAt={task.endsAt} />
      </span>
    ) : null}
  </li>
);

const NoTasks = ({ isKnown }: { isKnown: boolean }) => (
  <EmptyState
    description={
      isKnown
        ? "Start something in the game and it shows up here."
        : "Open a world in The West, or reload its page if it is already open."
    }
    icon={ListTodo}
    title={isKnown ? "The queue is empty" : "No tasks yet"}
  />
);

const TaskList = ({ state }: { state: TasksState | null }) => {
  if (state === null || state.tasks.length === 0) {
    return <NoTasks isKnown={state !== null} />;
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
  const state = useServerItem(tasksItem);
  // Nothing to show yet: an empty state here would flash before the tasks.
  if (state === undefined) {
    return null;
  }
  return (
    <div className="flex flex-col gap-4 p-3">
      <TaskList state={state} />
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
