import { createContext, use } from "react";

/** Switches the shell to the tool with an id; the shell provides it to the tool it shows. */
export const ToolNavigation = createContext<(toolId: string) => void>(() => {
  // Outside the shell there is nothing to switch.
});

/** Lets a tool open another one, such as a link from one screen to the next. */
export const useOpenTool = (): ((toolId: string) => void) =>
  use(ToolNavigation);
