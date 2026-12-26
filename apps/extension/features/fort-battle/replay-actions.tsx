import { DownloadSimpleIcon } from "@phosphor-icons/react/DownloadSimple";
import { FolderOpenIcon } from "@phosphor-icons/react/FolderOpen";
import { XIcon } from "@phosphor-icons/react/X";
import { Button } from "@western/ui/components/button";
import { useRef, useState } from "react";

import type { FortMap } from "./battle.ts";
import type { ReplayFileResult } from "./read-replay-file.ts";
import { downloadReplay } from "./replay-file.ts";
import type { ReplayFile } from "./replay-file.ts";
import type { BattleReplay } from "./replay.ts";

const NOT_READABLE = "Could not read that file. Try to open it again.";

/** Loads what checks the file only once there is one. */
const readFile = async (picked: File): Promise<ReplayFileResult> => {
  const { readReplayFile } = await import("./read-replay-file.ts");
  return await readReplayFile(picked);
};

/** What can be saved right now. */
export interface SavableReplay {
  map: FortMap;
  replay: BattleReplay;
  server: string;
}

/** Saves the battle on screen as a file, and opens such files. */
export const ReplayActions = ({
  onOpen,
  opened,
  savable,
}: {
  /** Called with `null` to close the replay. */
  onOpen: (file: ReplayFile | null) => void;
  opened: ReplayFile | null;
  /** `null` when nothing was recorded. */
  savable: SavableReplay | null;
}) => {
  const fileInput = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const open = async (picked: File): Promise<void> => {
    try {
      const result = await readFile(picked);
      if ("problem" in result) {
        setProblem(result.problem);
        return;
      }
      setProblem(null);
      onOpen(result.file);
    } catch (error) {
      console.error("[western] Could not open a replay", error);
      setProblem(NOT_READABLE);
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center gap-2">
        {opened === null ? null : (
          <p className="text-xs">
            Replay saved on{" "}
            <span className="font-medium">
              {new Date(opened.savedAt).toLocaleString()}
            </span>
          </p>
        )}
        <div className="ml-auto flex gap-2">
          {opened === null && savable !== null ? (
            <Button
              onClick={() => {
                downloadReplay({ ...savable, savedAt: Date.now() });
              }}
              size="sm"
              variant="outline"
            >
              <DownloadSimpleIcon aria-hidden data-icon="inline-start" />
              Save replay
            </Button>
          ) : null}
          <Button
            onClick={() => {
              fileInput.current?.click();
            }}
            size="sm"
            variant="outline"
          >
            <FolderOpenIcon aria-hidden data-icon="inline-start" />
            Open replay
          </Button>
          {opened === null ? null : (
            <Button
              onClick={() => {
                onOpen(null);
              }}
              size="sm"
              variant="outline"
            >
              <XIcon aria-hidden data-icon="inline-start" />
              Close replay
            </Button>
          )}
        </div>
      </div>
      {problem === null ? null : (
        <p className="text-destructive text-xs" role="alert">
          {problem}
        </p>
      )}
      <input
        accept="application/json,.json"
        aria-label="Saved replay"
        hidden
        onChange={(event) => {
          const picked = event.target.files?.[0];
          // Cleared, so picking the same file again counts as a change.
          event.target.value = "";
          if (picked !== undefined) {
            void open(picked);
          }
        }}
        ref={fileInput}
        type="file"
      />
    </div>
  );
};
