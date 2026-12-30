import type { Theme } from "@/components/ui/types";

/** The extension's dark colors. The background is painted too, so that they also work in a light terminal. */
export const theme: Theme = {
  colors: {
    background: "#0C0C09",
    border: "#3F3F39",
    error: "#FF6467",
    focusRing: "#00BC7D",
    foreground: "#FBFBF9",
    info: "#51A2FF",
    muted: "#6B6B62",
    mutedForeground: "#ABAB9C",
    primary: "#00BC7D",
    success: "#00BC7D",
    warning: "#FFB900",
  },
};
