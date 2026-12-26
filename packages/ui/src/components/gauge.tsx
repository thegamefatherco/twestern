import { Progress, ProgressLabel } from "@western/ui/components/progress";
import { gaugePercent, gaugeText } from "@western/ui/lib/gauge";
import type { GaugeValue } from "@western/ui/lib/gauge";
import { cn } from "@western/ui/lib/utils";
import type { ReactNode } from "react";

/** A labeled bar with its value and maximum in numbers, such as a player's health. */
export const Gauge = ({
  className,
  format,
  label,
  max,
  value,
}: GaugeValue & {
  className?: string;
  /** How to write the two numbers; in full by default. */
  format?: (value: number) => string;
  label: ReactNode;
}) => {
  const text = gaugeText({ max, value }, format);
  return (
    <Progress
      className={cn("gap-x-3 gap-y-1.5", className)}
      getAriaValueText={() => text}
      value={gaugePercent({ max, value })}
    >
      <ProgressLabel>{label}</ProgressLabel>
      <span
        aria-hidden
        className="text-muted-foreground ml-auto text-xs tabular-nums"
      >
        {text}
      </span>
    </Progress>
  );
};
