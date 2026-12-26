import { formatNumber } from "@western/ui/lib/text";

const PERCENT = 100;

export interface GaugeValue {
  max: number;
  value: number;
}

/** "1,130 / 2,860" */
export const gaugeText = ({ max, value }: GaugeValue): string =>
  `${formatNumber(value)} / ${formatNumber(max)}`;

/** How full it is, from 0 to 100; 0 while the maximum is unknown. */
export const gaugePercent = ({ max, value }: GaugeValue): number =>
  max > 0 ? Math.min(value / max, 1) * PERCENT : 0;
