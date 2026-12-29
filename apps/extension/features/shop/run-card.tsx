import { Button } from "@western/ui/components/button";
import { Progress } from "@western/ui/components/progress";
import { Square } from "lucide-react";

import { Countdown } from "@/core/countdown";

import { batchEnds } from "./pacing.ts";
import { outcomeText } from "./shop-text.ts";
import type { StoredRun } from "./storage.ts";

const PERCENT = 100;

/** How much was bought, with a line where each batch ends. */
const RunProgress = ({
  run: { amount, batchSize, bought },
}: {
  run: StoredRun;
}) => (
  <div className="relative py-1">
    <Progress aria-label="Items bought" max={amount} value={bought} />
    {batchEnds(amount, batchSize).map((end) => (
      <span
        aria-hidden
        className="bg-foreground absolute inset-y-0 w-px -translate-x-1/2"
        key={end}
        style={{ left: `${(end / amount) * PERCENT}%` }}
      />
    ))}
  </div>
);

/** The order that runs, or how the last one ended. */
export const RunCard = ({
  isRunning,
  name,
  onStop,
  run,
}: {
  isRunning: boolean;
  /** The name of the item. */
  name: string;
  onStop: () => void;
  run: StoredRun;
}) => (
  <section
    aria-label="Your order"
    className="flex flex-col gap-2 border p-2 text-xs"
  >
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{name}</p>
        <p className="text-muted-foreground tabular-nums">
          {run.bought} of {run.amount} bought
        </p>
      </div>
      {isRunning ? (
        <Button onClick={onStop} size="sm" variant="outline">
          <Square aria-hidden data-icon="inline-start" />
          Stop
        </Button>
      ) : null}
    </div>
    <RunProgress run={run} />
    <p aria-live="polite" className="text-muted-foreground">
      {isRunning ? (
        run.nextAt === null ? (
          "Buying…"
        ) : (
          <>
            Next one in <Countdown endsAt={run.nextAt} />
          </>
        )
      ) : (
        outcomeText(run)
      )}
    </p>
    {run.message === null || run.message === "" ? null : (
      <p className="text-muted-foreground">The game says: {run.message}</p>
    )}
  </section>
);
