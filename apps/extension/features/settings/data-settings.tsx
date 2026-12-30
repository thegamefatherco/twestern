import { DownloadSimpleIcon } from "@phosphor-icons/react/DownloadSimple";
import { FolderOpenIcon } from "@phosphor-icons/react/FolderOpen";
import { TrashIcon } from "@phosphor-icons/react/Trash";
import { Button } from "@western/ui/components/button";
import { useId, useState } from "react";

import { downloadFile } from "@/core/download-file";
import { FilesButton } from "@/core/files-button";
import { forgetToolId } from "@/shell/tool-selection";

import { backupFileName, toBackupText } from "./backup-file.ts";
import type { BackupData } from "./backup-file.ts";
import type { BackupResult } from "./read-backup.ts";
import {
  deleteStoredData,
  loadBackupData,
  restoreBackupData,
} from "./stored-data.ts";

/** What the user is asked before something is replaced or deleted. */
type Question =
  | { data: Partial<BackupData>; type: "load" }
  | { type: "delete" };

type Outcome = { message: string } | { problem: string };

const NOT_SAVED = "Could not save the file. Try again.";
const NOT_READABLE = "Could not read the file. Try again.";
const LOADED = "Loaded. Your settings are the ones in the file now.";
const NOT_LOADED =
  "Could not load the settings, so nothing changed. Try again.";
const DELETED = "Deleted. Reload the game to use its tools again.";
const NOT_DELETED = "Could not delete everything. Try again.";

/** Loads what checks the file only once there is one. */
const readFile = async (picked: File): Promise<BackupResult> => {
  const { readBackupFile } = await import("./read-backup.ts");
  return await readBackupFile(picked);
};

const save = async (): Promise<null> => {
  const savedAt = Date.now();
  const text = toBackupText(await loadBackupData(), savedAt);
  downloadFile(backupFileName(savedAt), text, "application/json");
  return null;
};

const questionText = (question: Question): string => {
  switch (question.type) {
    case "delete": {
      return "Delete all settings, alerts, sounds, team codes and saved battles? It can't be undone.";
    }
    case "load": {
      const { relayUrl } = question.data;
      // The file can be someone else's, and this decides who the user's extension talks to.
      const relayText =
        typeof relayUrl === "string"
          ? ` Your fort team would meet on ${new URL(relayUrl).host}.`
          : "";
      return `Replace your settings, alerts and sounds with those in the file?${relayText}`;
    }
    default: {
      const unhandled: never = question;
      throw new Error(`Unhandled question: ${JSON.stringify(unhandled)}`);
    }
  }
};

/** Saves the settings as a file, loads them again, and deletes all that is stored. */
export const DataSettings = () => {
  const headingId = useId();
  const [question, setQuestion] = useState<Question | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  /** Shows what came of a step, or `problem` when it failed. */
  const run = async (
    step: () => Promise<Outcome | null>,
    problem: string
  ): Promise<void> => {
    setQuestion(null);
    setOutcome(null);
    try {
      setOutcome(await step());
    } catch (error) {
      console.error("[western] Could not change the stored data", error);
      setOutcome({ problem });
    }
  };

  const pick = async (file: File): Promise<Outcome | null> => {
    const result = await readFile(file);
    if ("problem" in result) {
      return result;
    }
    setQuestion({ data: result.data, type: "load" });
    return null;
  };

  const confirm = async (confirmed: Question): Promise<void> => {
    if (confirmed.type === "load") {
      await run(async () => {
        await restoreBackupData(confirmed.data);
        return { message: LOADED };
      }, NOT_LOADED);
      return;
    }
    await run(async () => {
      await deleteStoredData();
      forgetToolId();
      return { message: DELETED };
    }, NOT_DELETED);
  };

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-2 text-xs"
    >
      <div className="flex flex-col gap-1">
        <h2 className="leading-none" id={headingId}>
          Your data
        </h2>
        <p className="text-muted-foreground">
          The file has your settings, alerts and sounds. Fort team codes and
          saved battles aren&apos;t in it.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() => {
            void run(save, NOT_SAVED);
          }}
          size="sm"
          variant="outline"
        >
          <DownloadSimpleIcon aria-hidden data-icon="inline-start" />
          Save as file
        </Button>
        <FilesButton
          label="File with settings"
          onPick={([file]) => {
            if (file !== undefined) {
              void run(async () => await pick(file), NOT_READABLE);
            }
          }}
        >
          <FolderOpenIcon aria-hidden data-icon="inline-start" />
          Load file
        </FilesButton>
        <Button
          onClick={() => {
            setOutcome(null);
            setQuestion({ type: "delete" });
          }}
          size="sm"
          variant="outline"
        >
          <TrashIcon aria-hidden data-icon="inline-start" />
          Delete everything
        </Button>
      </div>
      {question === null ? null : (
        <div className="flex flex-wrap items-center gap-2" role="alert">
          <p className="flex-1 basis-48 wrap-anywhere">
            {questionText(question)}
          </p>
          <Button
            onClick={() => {
              void confirm(question);
            }}
            size="sm"
            variant={question.type === "delete" ? "destructive" : "default"}
          >
            {question.type === "delete" ? "Delete" : "Replace"}
          </Button>
          <Button
            onClick={() => {
              setQuestion(null);
            }}
            size="sm"
            variant="outline"
          >
            Keep
          </Button>
        </div>
      )}
      <output className="empty:hidden">
        {outcome !== null && "message" in outcome ? outcome.message : null}
        {outcome !== null && "problem" in outcome ? (
          <span className="text-destructive">{outcome.problem}</span>
        ) : null}
      </output>
    </section>
  );
};
