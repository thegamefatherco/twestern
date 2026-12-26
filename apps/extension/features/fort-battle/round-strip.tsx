import { cn } from "@western/ui/lib/utils";

import type { RoundCoverage, TimelineSpan } from "./timeline.ts";

const COVERAGE_CLASSES: Readonly<Record<RoundCoverage, string>> = {
  complete: "bg-foreground/60",
  missing:
    "bg-[repeating-linear-gradient(135deg,var(--destructive)_0_2px,transparent_2px_5px)]",
  "no-shots": "bg-foreground/25",
};

/** Under the slider: which rounds are there. The same is said in words next to it. */
export const RoundStrip = ({ spans }: { spans: readonly TimelineSpan[] }) => (
  <div aria-hidden className="flex h-1.5 gap-px">
    {spans.map(({ coverage, first, last }) => (
      <div
        className={cn("min-w-0.5", COVERAGE_CLASSES[coverage])}
        key={first}
        style={{ flexGrow: last - first + 1 }}
      />
    ))}
  </div>
);
