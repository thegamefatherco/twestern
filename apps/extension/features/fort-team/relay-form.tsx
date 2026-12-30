import { parseRelayUrl } from "@western/relay/address";
import { Button } from "@western/ui/components/button";
import { Input } from "@western/ui/components/input";
import { Label } from "@western/ui/components/label";
import { useId, useState } from "react";

import { useStorageItem } from "@/core/use-storage-item";

import { DEFAULT_RELAY_URL } from "./relay-url.ts";
import { relayUrlItem } from "./storage.ts";

const PLACEHOLDER = "wss://example.com/relay";
const NOT_SAVED = "Could not save the relay. Try again.";

/** Picks the server that fort teams meet on. */
export const RelayForm = () => {
  const id = useId();
  const hintId = useId();
  const stored = useStorageItem(relayUrlItem);
  /** Null while nothing is being typed: the field then shows the stored address. */
  const [draft, setDraft] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const text = draft ?? stored ?? "";

  const change = (next: string | null): void => {
    setDraft(next);
    setProblem(null);
    setIsSaved(false);
  };

  const save = async (url: string | null): Promise<void> => {
    try {
      await relayUrlItem.setValue(url);
      change(null);
      setIsSaved(true);
    } catch (error) {
      console.error("[western] Could not save the relay", error);
      setProblem(NOT_SAVED);
    }
  };

  return (
    <form
      className="flex flex-col gap-2 text-xs"
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim() === "") {
          void save(null);
          return;
        }
        const result = parseRelayUrl(text);
        if ("problem" in result) {
          setProblem(result.problem);
          return;
        }
        void save(result.url);
      }}
    >
      <div className="flex flex-col gap-1">
        <Label htmlFor={id}>Fort team relay</Label>
        <p className="text-muted-foreground" id={hintId}>
          The server your fort team meets on. Everyone in the team needs the
          same one.{" "}
          {DEFAULT_RELAY_URL === null
            ? "This version of Western has none of its own, so teams only work with an address here."
            : "Leave it empty to use Western's own."}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-describedby={hintId}
          aria-invalid={problem !== null}
          autoComplete="off"
          className="h-7 min-w-0 flex-1 basis-48"
          disabled={stored === undefined}
          id={id}
          inputMode="url"
          onChange={(event) => {
            change(event.target.value);
          }}
          placeholder={PLACEHOLDER}
          spellCheck={false}
          value={text}
        />
        <Button
          disabled={stored === undefined || text === (stored ?? "")}
          size="sm"
          type="submit"
          variant="outline"
        >
          Save
        </Button>
        {typeof stored === "string" ? (
          <Button
            onClick={() => {
              void save(null);
            }}
            size="sm"
            variant="outline"
          >
            {DEFAULT_RELAY_URL === null ? "Remove" : "Use default"}
          </Button>
        ) : null}
      </div>
      {problem === null ? null : (
        <p className="text-destructive" role="alert">
          {problem}
        </p>
      )}
      <output className="empty:hidden">{isSaved ? "Saved." : null}</output>
    </form>
  );
};
