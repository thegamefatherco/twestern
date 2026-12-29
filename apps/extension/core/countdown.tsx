import { formatDuration } from "./format-duration.ts";
import { useNow } from "./use-now.ts";

const MS_PER_SECOND = 1000;

/** The time left until a moment in real time, in milliseconds; it stops at zero. */
export const Countdown = ({ endsAt }: { endsAt: number }) => {
  const now = useNow();
  return (
    <span className="tabular-nums">
      {formatDuration((endsAt - now) / MS_PER_SECOND)}
    </span>
  );
};
