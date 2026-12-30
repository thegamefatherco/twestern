import { createContext, use } from "react";

import type { Theme } from "@/components/ui/types";
import { theme } from "@/lib/theme";

export const ThemeContext = createContext<Theme>(theme);

export const useTheme = (): Theme => use(ThemeContext);
