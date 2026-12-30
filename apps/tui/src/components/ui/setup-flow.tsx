import { Children, isValidElement } from "react";
import type { ReactNode } from "react";

import { useTheme } from "@/hooks/use-theme";

export type SetupFlowStepStatus = "active" | "done" | "error";

const ICONS: Record<SetupFlowStepStatus, string> = {
  active: "◆",
  done: "◇",
  error: "✗",
};

const SetupFlowRoot = ({ children }: { children: ReactNode }) => {
  const theme = useTheme();
  const steps = Children.toArray(children);
  return (
    <box flexDirection="column">
      {steps.map((step, index) => (
        <box
          flexDirection="column"
          key={isValidElement(step) ? (step.key ?? index) : index}
        >
          {step}
          {index < steps.length - 1 ? (
            <text fg={theme.colors.border}>│</text>
          ) : null}
        </box>
      ))}
    </box>
  );
};

export interface SetupFlowStepProps {
  children?: ReactNode;
  status: SetupFlowStepStatus;
  title: string;
}

/** A question or what came of it, with anything that belongs to it below. */
const SetupFlowStep = ({ children, status, title }: SetupFlowStepProps) => {
  const theme = useTheme();
  const color = {
    active: theme.colors.primary,
    done: theme.colors.mutedForeground,
    error: theme.colors.error,
  }[status];
  return (
    <box flexDirection="column">
      <box flexDirection="row" gap={1}>
        <text flexShrink={0} fg={color}>
          {ICONS[status]}
        </text>
        <text
          fg={
            status === "done"
              ? theme.colors.mutedForeground
              : theme.colors.foreground
          }
        >
          {status === "done" ? title : <b>{title}</b>}
        </text>
      </box>
      {children === undefined ? null : (
        <box flexDirection="column" paddingLeft={2}>
          {children}
        </box>
      )}
    </box>
  );
};

export const SetupFlow = Object.assign(SetupFlowRoot, { Step: SetupFlowStep });
