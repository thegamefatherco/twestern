import { Button } from "@western/ui/components/button";
import { useRef } from "react";
import type { ReactNode } from "react";

/** A button that lets the user pick JSON files. */
export const FilesButton = ({
  children,
  isMultiple = false,
  label,
  onPick,
}: {
  children: ReactNode;
  /** Whether several files can be picked at once. */
  isMultiple?: boolean;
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
        multiple={isMultiple}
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
