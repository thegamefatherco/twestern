export interface ColorTokens {
  background: string;
  border: string;
  error: string;
  focusRing: string;
  foreground: string;
  info: string;
  muted: string;
  mutedForeground: string;
  primary: string;
  success: string;
  warning: string;
}

export interface Theme {
  colors: ColorTokens;
}
