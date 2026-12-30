import type { ReactNode } from "react";

import { useTheme } from "@/hooks/use-theme";

export interface AppShellProps {
  children: ReactNode;
  /** What the keys do, such as "q quit". */
  hints: readonly string[];
  /** Next to the title. */
  version: string;
}

/** The title, the page and the keys that work on it. */
export const AppShell = ({ children, hints, version }: AppShellProps) => {
  const theme = useTheme();
  return (
    <box flexDirection="column" flexGrow={1} gap={1} padding={1}>
      <box alignItems="flex-end" flexDirection="row" flexShrink={0} gap={2}>
        <ascii-font color={theme.colors.primary} font="tiny" text="WESTERN" />
        <text fg={theme.colors.mutedForeground}>{`relay ${version}`}</text>
      </box>
      <box flexDirection="column" flexGrow={1} gap={1}>
        {children}
      </box>
      <text flexShrink={0} fg={theme.colors.muted}>
        {hints.join("  ·  ")}
      </text>
    </box>
  );
};
