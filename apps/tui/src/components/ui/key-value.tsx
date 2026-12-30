import type { ReactNode } from "react";

import { useTheme } from "@/hooks/use-theme";

export interface KeyValueItem {
  key: string;
  /** Text, or an element that brings its own `<text>`. */
  value: ReactNode;
}

export interface KeyValueProps {
  items: readonly KeyValueItem[];
}

export const KeyValue = ({ items }: KeyValueProps) => {
  const theme = useTheme();
  const keyWidth = Math.max(0, ...items.map(({ key }) => key.length));
  return (
    <box flexDirection="column">
      {items.map(({ key, value }) => (
        <box flexDirection="row" gap={2} key={key}>
          <text flexShrink={0} fg={theme.colors.mutedForeground}>
            {key.padEnd(keyWidth)}
          </text>
          {typeof value === "string" || typeof value === "number" ? (
            <text fg={theme.colors.foreground}>{value}</text>
          ) : (
            value
          )}
        </box>
      ))}
    </box>
  );
};
