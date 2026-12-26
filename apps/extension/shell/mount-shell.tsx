import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import type { ShellMode } from "./shell-mode.ts";
import { ToolShell } from "./tool-shell.tsx";

import "./style.css";

/** Shows the tools in an extension page that has a `#root` element. */
export const mountShell = (mode: ShellMode): void => {
  const root = document.querySelector("#root");
  if (root === null) {
    throw new Error(`The page for the ${mode} has no #root element`);
  }
  createRoot(root).render(
    <StrictMode>
      <ToolShell mode={mode} />
    </StrictMode>
  );
};
