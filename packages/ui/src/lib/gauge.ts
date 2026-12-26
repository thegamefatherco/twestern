import { formatNumber } from "@western/ui/lib/text";

const PERCENT = 100;

export interface GaugeValue {
  max: number;
  value: number;
}

/** "1,130 / 2,860", or shorter with another format. */
export const gaugeText = (
  { max, value }: GaugeValue,
  format: (value: number) => string = formatNumber
): string => `${format(value)} / ${format(max)}`;

/** How full it is, from 0 to 100; 0 while the maximum is unknown. */
export const gaugePercent = ({ max, value }: GaugeValue): number =>
  max > 0 ? Math.min(value / max, 1) * PERCENT : 0;
