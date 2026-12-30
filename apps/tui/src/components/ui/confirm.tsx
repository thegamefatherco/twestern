import { useKeyboard } from "@opentui/react";
import { useState } from "react";

import { useTheme } from "@/hooks/use-theme";

export interface ConfirmProps {
  cancelLabel?: string;
  confirmLabel?: string;
  message: string;
  onCancel: () => void;
  onConfirm: () => void;
}

/** A question with two answers. "No" comes first. */
export const Confirm = ({
  cancelLabel = "No",
  confirmLabel = "Yes",
  message,
  onCancel,
  onConfirm,
}: ConfirmProps) => {
  const theme = useTheme();
  const [isYes, setIsYes] = useState(false);

  useKeyboard(({ name }) => {
    if (name === "left" || name === "right" || name === "tab") {
      setIsYes((current) => !current);
    } else if (name === "y" || (name === "return" && isYes)) {
      onConfirm();
    } else if (name === "n" || name === "escape" || name === "return") {
      onCancel();
    }
  });

  return (
    <box flexDirection="column">
      <text fg={theme.colors.warning}>{message}</text>
      <box flexDirection="row" gap={3}>
        {[
          { isActive: !isYes, label: cancelLabel },
          { isActive: isYes, label: confirmLabel },
        ].map(({ isActive, label }) => (
          <text
            fg={isActive ? theme.colors.primary : theme.colors.mutedForeground}
            key={label}
          >
            {isActive ? <b>{`› ${label}`}</b> : `  ${label}`}
          </text>
        ))}
      </box>
    </box>
  );
};
