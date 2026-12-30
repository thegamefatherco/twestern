import { useTheme } from "@/hooks/use-theme";

const LEVELS = ["⣀", "⣄", "⣤", "⣦", "⣶", "⣷", "⣿"];

export interface SparklineProps {
  data: readonly number[];
}

/** One character for each value, from 0 to the largest. */
export const Sparkline = ({ data }: SparklineProps) => {
  const theme = useTheme();
  const max = Math.max(...data, 1);
  const line = data
    .map((value) => LEVELS[Math.ceil((value / max) * (LEVELS.length - 1))])
    .join("");
  return <text fg={theme.colors.primary}>{line}</text>;
};
