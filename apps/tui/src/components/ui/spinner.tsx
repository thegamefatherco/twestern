import { useEffect, useState } from "react";

import { useTheme } from "@/hooks/use-theme";

const FRAMES = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
const INTERVAL_MS = 80;

export interface SpinnerProps {
  color?: string;
}

export const Spinner = ({ color }: SpinnerProps) => {
  const theme = useTheme();
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setFrame((current) => (current + 1) % FRAMES.length);
    }, INTERVAL_MS);
    return () => {
      clearInterval(timer);
    };
  }, []);

  return <text fg={color ?? theme.colors.primary}>{FRAMES[frame]}</text>;
};
