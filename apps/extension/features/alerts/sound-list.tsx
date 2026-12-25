import { Button } from "@western/ui/components/button";
import { Play, Trash2 } from "lucide-react";
import { useId } from "react";

import { deleteSound } from "./sound-library.ts";
import type { SoundLibrary } from "./sound-library.ts";
import { playAudio } from "./sound-player.ts";

/** The sounds the user added, for all worlds. */
export const SoundList = ({ sounds }: { sounds: SoundLibrary }) => {
  const headingId = useId();
  const entries = Object.entries(sounds);
  if (entries.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h2 className="text-xs font-medium" id={headingId}>
        Your sounds
      </h2>
      <p className="text-muted-foreground text-xs">
        Shared by all worlds. Alerts whose sound you delete use the browser
        default.
      </p>
      <ul className="flex flex-col gap-2">
        {entries.map(([id, { dataUrl, name }]) => (
          <li className="flex items-center gap-1 border p-2" key={id}>
            <span className="min-w-0 flex-1 truncate text-xs" title={name}>
              {name}
            </span>
            <Button
              aria-label={`Play: ${name}`}
              onClick={() => {
                void playAudio(dataUrl);
              }}
              size="icon-sm"
              title="Play"
              variant="ghost"
            >
              <Play aria-hidden />
            </Button>
            <Button
              aria-label={`Delete: ${name}`}
              onClick={() => {
                void deleteSound(id);
              }}
              size="icon-sm"
              title="Delete"
              variant="ghost"
            >
              <Trash2 aria-hidden />
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
};
