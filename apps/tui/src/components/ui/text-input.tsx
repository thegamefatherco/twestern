import { useState } from "react";

import { useTheme } from "@/hooks/use-theme";

const DEFAULT_WIDTH = 48;

export interface TextInputProps {
  /** What is wrong with the text that was sent last. */
  error?: string | null;
  initialValue?: string;
  onSubmit: (value: string) => void;
  placeholder?: string;
  width?: number;
}

/** One line of text, sent with Enter. OpenTUI's own field, so that pasting and the cursor work. */
export const TextInput = ({
  error = null,
  initialValue = "",
  onSubmit,
  placeholder,
  width = DEFAULT_WIDTH,
}: TextInputProps) => {
  const theme = useTheme();
  const [value, setValue] = useState(initialValue);
  return (
    <box flexDirection="column">
      <box
        borderColor={
          error === null ? theme.colors.focusRing : theme.colors.error
        }
        borderStyle="rounded"
        maxWidth="100%"
        paddingLeft={1}
        paddingRight={1}
        width={width}
      >
        <input
          focused
          onInput={setValue}
          onSubmit={() => {
            onSubmit(value);
          }}
          placeholder={placeholder}
          placeholderColor={theme.colors.muted}
          textColor={theme.colors.foreground}
          value={value}
        />
      </box>
      {error === null ? null : <text fg={theme.colors.error}>{error}</text>}
    </box>
  );
};
