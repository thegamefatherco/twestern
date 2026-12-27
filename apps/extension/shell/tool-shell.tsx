import { Button } from "@western/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@western/ui/components/dropdown-menu";
import { ChevronDown, ExternalLink, LoaderCircle } from "lucide-react";
import { Suspense, useEffect, useState } from "react";

import { TOOLS, toolById } from "@/features/tools";
import type { Tool } from "@/features/types";

import { GameServerProvider, useGameServer } from "./game-server.tsx";
import type { ShellMode } from "./shell-mode.ts";
import { ToolNavigation } from "./tool-navigation.ts";
import {
  loadToolId,
  openToolInTab,
  saveToolId,
  toolIdFromHash,
} from "./tool-selection.ts";

const APP_NAME = "Western";

const Loading = () => (
  <div className="text-muted-foreground flex items-center justify-center gap-2 p-8 text-xs">
    <LoaderCircle
      aria-hidden
      className="size-4 animate-spin motion-reduce:animate-none"
    />
    Loading…
  </div>
);

const ToolMenu = ({
  onSelect,
  tool,
}: {
  onSelect: (toolId: string) => void;
  tool: Tool;
}) => (
  <DropdownMenu>
    <DropdownMenuTrigger
      render={<Button className="font-semibold" size="sm" variant="ghost" />}
    >
      {tool.label}
      <ChevronDown aria-hidden data-icon="inline-end" />
    </DropdownMenuTrigger>
    <DropdownMenuContent className="w-72">
      <DropdownMenuGroup>
        <DropdownMenuLabel>{APP_NAME}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          onValueChange={(value: string) => {
            onSelect(toolById(value).id);
          }}
          value={tool.id}
        >
          {TOOLS.map((entry) => (
            <DropdownMenuRadioItem key={entry.id} value={entry.id}>
              <span className="grid gap-0.5">
                <span className="font-medium">{entry.label}</span>
                <span className="text-muted-foreground">
                  {entry.description}
                </span>
              </span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuGroup>
    </DropdownMenuContent>
  </DropdownMenu>
);

const OpenInTabButton = ({ tool }: { tool: Tool }) => {
  const server = useGameServer();
  return (
    <Button
      aria-label={`Open ${tool.label} in a tab`}
      className="ml-auto"
      onClick={() => {
        openToolInTab(tool.id, server);
      }}
      size="sm"
      title="Open in a tab"
      variant="ghost"
    >
      <ExternalLink aria-hidden data-icon="inline-start" />
      Open in tab
    </Button>
  );
};

/** Keeps a tab page's hash and the selected tool in step, both ways. */
const useHashSync = (
  mode: ShellMode,
  toolId: string,
  setToolId: (id: string) => void
): void => {
  useEffect(() => {
    if (mode === "tab") {
      history.replaceState(null, "", `${location.search}#${toolId}`);
    }
  }, [mode, toolId]);

  useEffect(() => {
    if (mode !== "tab") {
      return;
    }
    const onHashChange = (): void => {
      setToolId(toolById(toolIdFromHash()).id);
    };
    addEventListener("hashchange", onHashChange);
    return () => {
      removeEventListener("hashchange", onHashChange);
    };
  }, [mode, setToolId]);
};

/** The tool menu and the selected tool, in the side panel or a tab. */
export const ToolShell = ({ mode }: { mode: ShellMode }) => {
  const [toolId, setToolId] = useState(() => loadToolId(mode));
  const tool = toolById(toolId);
  const { component: ToolComponent } = tool;

  useEffect(() => {
    saveToolId(tool.id);
    document.title = `${tool.label} · ${APP_NAME}`;
  }, [tool]);

  useHashSync(mode, tool.id, setToolId);

  return (
    <GameServerProvider mode={mode}>
      <header className="bg-background/95 border-border sticky top-0 z-30 flex h-(--tool-header-height) items-center gap-2 border-b px-2 backdrop-blur">
        <ToolMenu onSelect={setToolId} tool={tool} />
        {mode === "panel" ? <OpenInTabButton tool={tool} /> : null}
      </header>
      <main>
        <h1 className="sr-only">{`${tool.label} · ${APP_NAME}`}</h1>
        <ToolNavigation value={setToolId}>
          <Suspense fallback={<Loading />}>
            <ToolComponent />
          </Suspense>
        </ToolNavigation>
      </main>
    </GameServerProvider>
  );
};
