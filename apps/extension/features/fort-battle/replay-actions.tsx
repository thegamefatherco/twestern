import { ArchiveIcon } from "@phosphor-icons/react/Archive";
import { DownloadSimpleIcon } from "@phosphor-icons/react/DownloadSimple";
import { FilePlusIcon } from "@phosphor-icons/react/FilePlus";
import { FloppyDiskIcon } from "@phosphor-icons/react/FloppyDisk";
import { FolderOpenIcon } from "@phosphor-icons/react/FolderOpen";
import { XIcon } from "@phosphor-icons/react/X";
import { Button } from "@western/ui/components/button";
import { useRef, useState } from "react";
import type { ReactNode } from "react";

import { combineFiles } from "./combine-files.ts";
import type { NamedBattle, RecordedBattle } from "./combine-files.ts";
import type { ReplayFileResult } from "./read-replay-file.ts";
import { downloadReplay } from "./replay-file.ts";
import type { ReplayFile } from "./replay-file.ts";

const NOT_READABLE = "could not be read. Try again.";
const NOT_ADDED = "Could not add the files. Try again.";
const SAVED = "Saved. You can find it under Saved battles.";
const NOT_SAVED =
  "Could not save the battle. Check that your disk isn't full, then try again.";

/** What came of the user's files. */
export interface FilesOutcome {
  /** What was added; empty for nothing to say. */
  message: string;
  /** Why files were left out. */
  problems: string[];
}

/** An outcome with the saved battle it is about, so that it goes away with it. */
interface ShownOutcome extends FilesOutcome {
  savedId: string | null;
}

/** Loads what checks the files only once there are some. */
const readFile = async (picked: File): Promise<ReplayFileResult> => {
  const { readReplayFile } = await import("./read-replay-file.ts");
  return await readReplayFile(picked);
};

const readFiles = async (
  picked: readonly File[]
): Promise<{
  files: (NamedBattle & { battle: ReplayFile })[];
  problems: string[];
}> => {
  const files: (NamedBattle & { battle: ReplayFile })[] = [];
  const problems: string[] = [];
  for (const entry of picked) {
    try {
      // One after the other: together, large files would take a lot of memory.
      // oxlint-disable-next-line no-await-in-loop
      const result = await readFile(entry);
      if ("problem" in result) {
        problems.push(`${entry.name}: ${result.problem}`);
      } else {
        files.push({ battle: result.file, name: entry.name });
      }
    } catch (error) {
      console.error("[western] Could not read a replay", error);
      problems.push(`${entry.name}: ${NOT_READABLE}`);
    }
  }
  return { files, problems };
};

/** A button that lets the user pick replay files. */
const FilesButton = ({
  children,
  label,
  onPick,
}: {
  children: ReactNode;
  /** For the file input, which has no words of its own. */
  label: string;
  onPick: (files: File[]) => void;
}) => {
  const fileInput = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button
        onClick={() => {
          fileInput.current?.click();
        }}
        size="sm"
        variant="outline"
      >
        {children}
      </Button>
      <input
        accept="application/json,.json"
        aria-label={label}
        hidden
        multiple
        onChange={(event) => {
          const picked = [...(event.target.files ?? [])];
          // Cleared, so picking the same file again counts as a change.
          event.target.value = "";
          if (picked.length > 0) {
            onPick(picked);
          }
        }}
        ref={fileInput}
        type="file"
      />
    </>
  );
};

/** Saves the battle on screen, also as a file, adds files to it, and opens other battles. */
export const ReplayActions = ({
  battle,
  onAdd,
  onClose,
  onOpen,
  onSave,
  onShowSaved,
  savedId,
}: {
  /** The one on screen; `null` when nothing was recorded. */
  battle: RecordedBattle | null;
  /** Adds the rounds of files to the battle on screen; left out when it has to be saved first. */
  onAdd?: (files: readonly NamedBattle[]) => Promise<FilesOutcome>;
  /** Goes back to the battle in the game; left out when that is what is on screen. */
  onClose?: () => void;
  onOpen: (file: ReplayFile) => void;
  /** Saves a battle that isn't on the disk yet; left out for all others. */
  onSave?: () => Promise<void>;
  /** Shows the list of saved battles. */
  onShowSaved: () => void;
  /** Which saved battle is on screen; `null` for a file, or for none. */
  savedId: string | null;
}) => {
  const [lastOutcome, setLastOutcome] = useState<ShownOutcome | null>(null);
  const outcome = lastOutcome?.savedId === savedId ? lastOutcome : null;

  const open = async (picked: readonly File[]): Promise<void> => {
    const { files, problems } = await readFiles(picked);
    const [first, ...others] = files;
    if (first === undefined) {
      setLastOutcome({ message: "", problems, savedId });
      return;
    }
    const combined = combineFiles(first.battle, others);
    setLastOutcome({
      message: "",
      problems: [...problems, ...combined.problems],
      savedId: null,
    });
    onOpen(combined.battle);
  };
  const add = async (
    picked: readonly File[],
    addFiles: NonNullable<typeof onAdd>
  ): Promise<void> => {
    const { files, problems } = await readFiles(picked);
    if (files.length === 0) {
      setLastOutcome({ message: "", problems, savedId });
      return;
    }
    try {
      const added = await addFiles(files);
      setLastOutcome({
        ...added,
        problems: [...problems, ...added.problems],
        savedId,
      });
    } catch (error) {
      console.error("[western] Could not add to a fort battle", error);
      setLastOutcome({
        message: "",
        problems: [...problems, NOT_ADDED],
        savedId,
      });
    }
  };

  const save = async (
    saveBattle: NonNullable<typeof onSave>
  ): Promise<void> => {
    try {
      await saveBattle();
      setLastOutcome({ message: SAVED, problems: [], savedId });
    } catch (error) {
      console.error("[western] Could not save a past fort battle", error);
      setLastOutcome({ message: "", problems: [NOT_SAVED], savedId });
    }
  };

  const map = battle?.map ?? null;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap justify-end gap-2">
        {battle === null ? null : (
          <>
            {onSave === undefined ? null : (
              <Button
                onClick={() => {
                  void save(onSave);
                }}
                size="sm"
              >
                <FloppyDiskIcon aria-hidden data-icon="inline-start" />
                Save
              </Button>
            )}
            {map === null ? null : (
              <Button
                onClick={() => {
                  const { replay, server } = battle;
                  downloadReplay({ map, replay, savedAt: Date.now(), server });
                }}
                size="sm"
                variant="outline"
              >
                <DownloadSimpleIcon aria-hidden data-icon="inline-start" />
                Save as file
              </Button>
            )}
            {onAdd === undefined ? null : (
              <FilesButton
                label="Files to add to this battle"
                onPick={(files) => {
                  void add(files, onAdd);
                }}
              >
                <FilePlusIcon aria-hidden data-icon="inline-start" />
                Add files
              </FilesButton>
            )}
          </>
        )}
        <FilesButton
          label="Files to open"
          onPick={(files) => {
            void open(files);
          }}
        >
          <FolderOpenIcon aria-hidden data-icon="inline-start" />
          Open files
        </FilesButton>
        <Button
          onClick={() => {
            setLastOutcome(null);
            onShowSaved();
          }}
          size="sm"
          variant="outline"
        >
          <ArchiveIcon aria-hidden data-icon="inline-start" />
          Saved battles
        </Button>
        {onClose === undefined ? null : (
          <Button
            onClick={() => {
              setLastOutcome(null);
              onClose();
            }}
            size="sm"
            variant="outline"
          >
            <XIcon aria-hidden data-icon="inline-start" />
            Close
          </Button>
        )}
      </div>
      <output className="flex flex-col gap-1 text-xs empty:hidden">
        {outcome === null || outcome.message === "" ? null : (
          <span>{outcome.message}</span>
        )}
        {outcome?.problems.map((problem) => (
          <span className="text-destructive wrap-anywhere" key={problem}>
            {problem}
          </span>
        ))}
      </output>
    </div>
  );
};
