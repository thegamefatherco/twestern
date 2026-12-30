import type { ReactNode } from "react";

import { useTheme } from "@/hooks/use-theme";

import { Spinner } from "./spinner";

export type StatusVariant =
  | "error"
  | "info"
  | "loading"
  | "success"
  | "warning";

const ICONS = { error: "✗", info: "ℹ", success: "✓", warning: "⚠" } as const;

export interface StatusMessageProps {
  children: ReactNode;
  variant?: StatusVariant;
}

export const StatusMessage = ({
  children,
  variant = "info",
}: StatusMessageProps) => {
  const theme = useTheme();
  return (
    <box flexDirection="row" gap={1}>
      {variant === "loading" ? (
        <Spinner />
      ) : (
        <text flexShrink={0} fg={theme.colors[variant]}>
          {ICONS[variant]}
        </text>
      )}
      <text fg={theme.colors.foreground}>{children}</text>
    </box>
  );
};
