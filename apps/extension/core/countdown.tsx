import { useEffect, useState } from "react";

import { formatDuration } from "./format-duration.ts";

const TICK_MS = 1000;
const MS_PER_SECOND = 1000;

/** The time left until a moment in real time, in milliseconds; it stops at zero. */
export const Countdown = ({ endsAt }: { endsAt: number }) => {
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
    <span className="tabular-nums">
      {formatDuration((endsAt - now) / MS_PER_SECOND)}
    </span>
  );
};
