import { useKeyboard } from "@opentui/react";
import { useState } from "react";

import { useTheme } from "@/hooks/use-theme";

export interface SelectOption<T extends string> {
  hint?: string;
  isDisabled?: boolean;
  label: string;
  value: T;
}

export interface SelectProps<T extends string> {
  onSubmit: (value: T) => void;
  options: readonly SelectOption<T>[];
}

/** A list to pick one from, with the arrow keys and Enter. Listens to the keyboard while it is shown. */
export const Select = <T extends string>({
  onSubmit,
  options,
}: SelectProps<T>) => {
  const theme = useTheme();
  const enabled = options.filter(({ isDisabled }) => isDisabled !== true);
  const [index, setIndex] = useState(0);
  const active = enabled[index];

  useKeyboard(({ name }) => {
    if (name === "up" || name === "k") {
      setIndex((current) => Math.max(0, current - 1));
    } else if (name === "down" || name === "j") {
      setIndex((current) => Math.min(enabled.length - 1, current + 1));
    } else if (name === "return" && active !== undefined) {
      onSubmit(active.value);
    }
  });

  return (
    <box flexDirection="column">
      {options.map(({ hint, isDisabled, label, value }) => {
        const isActive = value === active?.value;
        const color = isActive
          ? theme.colors.primary
          : isDisabled === true
            ? theme.colors.muted
            : theme.colors.foreground;
        return (
          <box flexDirection="row" gap={1} key={value}>
            <text flexShrink={0} fg={theme.colors.primary}>
              {isActive ? "›" : " "}
            </text>
            <box flexDirection="column" flexShrink={1}>
              <text fg={color}>{isActive ? <b>{label}</b> : label}</text>
              {hint === undefined ? null : (
                <text
                  fg={
                    isDisabled === true
                      ? theme.colors.muted
                      : theme.colors.mutedForeground
                  }
                >
                  {hint}
                </text>
              )}
            </box>
          </box>
        );
      })}
    </box>
  );
};
