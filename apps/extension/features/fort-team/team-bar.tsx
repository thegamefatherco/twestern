import { ArrowsClockwiseIcon } from "@phosphor-icons/react/ArrowsClockwise";
import { CopyIcon } from "@phosphor-icons/react/Copy";
import { SignOutIcon } from "@phosphor-icons/react/SignOut";
import { UsersIcon } from "@phosphor-icons/react/Users";
import { Button } from "@western/ui/components/button";
import { Input } from "@western/ui/components/input";
import { Label } from "@western/ui/components/label";
import { useId, useState } from "react";

import { createServerUpdater } from "@/core/queued-update";
import { useStorageItem } from "@/core/use-storage-item";
import { useGameServer } from "@/shell/game-server";
import { useServerItem } from "@/shell/use-server-item";

import { createTeamCode, parseTeamCode } from "./code.ts";
import { useAskToShare } from "./consent.ts";
import { relayUrlOf } from "./relay-url.ts";
import { relayUrlItem, teamCodesItem, teamsItem } from "./storage.ts";
import { NO_TEAM } from "./team-state.ts";
import { statusText } from "./team-text.ts";

const updateCode = createServerUpdater(teamCodesItem, "the team's code");

type ChangeCode = (code: string | null) => void;

/** Starts a team, or joins one with its code. */
const JoinForm = ({ onChange }: { onChange: ChangeCode }) => {
  const codeId = useId();
  const [text, setText] = useState("");
  const [hasProblem, setHasProblem] = useState(false);
  const [isRefused, setIsRefused] = useState(false);
  const askToShare = useAskToShare();

  const join = async (code: string): Promise<void> => {
    const isAllowed = (await askToShare?.()) === true;
    setIsRefused(!isAllowed);
    if (isAllowed) {
      onChange(code);
    }
  };

  return (
    <>
      <p className="text-muted-foreground">
        Share your next move and your start with your team, and see theirs on
        the map. Everyone with the code can read them.
      </p>
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const code = parseTeamCode(text);
          setHasProblem(code === null);
          if (code !== null) {
            void join(code);
          }
        }}
      >
        <Button
          disabled={askToShare === undefined}
          onClick={() => {
            void join(createTeamCode());
          }}
          size="sm"
          variant="outline"
        >
          <UsersIcon aria-hidden data-icon="inline-start" />
          Create team
        </Button>
        <Label htmlFor={codeId}>or join with a code</Label>
        <Input
          aria-invalid={hasProblem}
          autoComplete="off"
          className="h-7 w-44"
          id={codeId}
          onChange={(event) => {
            setText(event.target.value);
            setHasProblem(false);
          }}
          placeholder="XXXX-XXXX-XXXX-XXXX"
          spellCheck={false}
          value={text}
        />
        <Button
          disabled={askToShare === undefined || text.trim() === ""}
          size="sm"
          type="submit"
          variant="outline"
        >
          Join
        </Button>
      </form>
      {isRefused ? (
        <p className="text-destructive" role="alert">
          A team needs your permission to share your moves. Try again and allow
          it.
        </p>
      ) : null}
      {hasProblem ? (
        <p className="text-destructive" role="alert">
          This isn&apos;t a team code. Copy all 16 letters and numbers of it.
        </p>
      ) : null}
    </>
  );
};

/** The code of the user's team, and how the team stands. */
const JoinedTeam = ({
  code,
  onChange,
  status,
}: {
  code: string;
  onChange: ChangeCode;
  status: string;
}) => {
  const [isAsking, setIsAsking] = useState(false);
  /** Whether the code was copied; `null` before that. */
  const [isCopied, setIsCopied] = useState<boolean | null>(null);

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(code);
      setIsCopied(true);
    } catch (error) {
      console.error("[western] Could not copy the team's code", error);
      setIsCopied(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 basis-48">
          <span className="font-medium tabular-nums select-all">{code}</span>
          <output className="text-muted-foreground block">{status}</output>
        </p>
        <Button
          onClick={() => {
            void copy();
          }}
          size="sm"
          variant="outline"
        >
          <CopyIcon aria-hidden data-icon="inline-start" />
          Copy code
        </Button>
        <Button
          onClick={() => {
            setIsAsking(true);
          }}
          size="sm"
          variant="outline"
        >
          <ArrowsClockwiseIcon aria-hidden data-icon="inline-start" />
          New code
        </Button>
        <Button
          onClick={() => {
            onChange(null);
          }}
          size="sm"
          variant="outline"
        >
          <SignOutIcon aria-hidden data-icon="inline-start" />
          Leave team
        </Button>
      </div>
      {isAsking ? (
        <div className="flex flex-wrap items-center gap-2" role="alert">
          <p className="flex-1 basis-48">
            Start over with a new code? Your teammates won&apos;t see you until
            they have it too.
          </p>
          <Button
            onClick={() => {
              setIsAsking(false);
              setIsCopied(null);
              onChange(createTeamCode());
            }}
            size="sm"
          >
            New code
          </Button>
          <Button
            onClick={() => {
              setIsAsking(false);
            }}
            size="sm"
            variant="outline"
          >
            Keep
          </Button>
        </div>
      ) : null}
      <output className="empty:hidden">
        {isCopied === true ? "Copied. Only send it to people you trust." : null}
        {isCopied === false ? (
          <span className="text-destructive">
            Could not copy the code. Select it and copy it yourself.
          </span>
        ) : null}
      </output>
    </>
  );
};

/** Brings the players of one side together. Only for a battle the user is in. */
export const TeamBar = () => {
  const server = useGameServer();
  const code = useServerItem(teamCodesItem);
  const customRelay = useStorageItem(relayUrlItem);
  const team = useServerItem(teamsItem);
  // Nothing to show yet: the form would flash before the team.
  if (
    customRelay === undefined ||
    relayUrlOf(customRelay) === null ||
    server === null ||
    code === undefined ||
    team === undefined
  ) {
    return null;
  }
  const change: ChangeCode = (next) => {
    void updateCode(server, () => next);
  };
  return (
    <section
      aria-label="Your team"
      className="flex flex-col gap-2 border p-2 text-xs"
    >
      {code === null ? (
        <JoinForm onChange={change} />
      ) : (
        <JoinedTeam
          code={code}
          onChange={change}
          status={statusText(team ?? NO_TEAM)}
        />
      )}
      {customRelay === null ? null : (
        <p className="text-muted-foreground wrap-anywhere">
          Your team meets on {new URL(customRelay).host}. Everyone in it needs
          the same relay in their Settings.
        </p>
      )}
    </section>
  );
};
