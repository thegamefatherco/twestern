import { Button } from "@western/ui/components/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@western/ui/components/input-group";
import type { ChangeEvent, KeyboardEvent } from "react";

import { MAX_AMOUNT } from "./order.ts";
import {
  DEFAULT_PACING,
  describePacing,
  fromFields,
  MAX_PAUSE_MS,
  MIN_PAUSE_MS,
  toFields,
} from "./pacing.ts";
import type { PacingField, PacingFields, PacingProblem } from "./pacing.ts";

const MS_PER_SECOND = 1000;

const ROWS = [
  {
    fields: [
      { field: "itemFrom", label: "Shortest pause between items" },
      { field: "itemTo", label: "Longest pause between items" },
    ],
    label: "Between items",
  },
  {
    fields: [
      { field: "batchFrom", label: "Shortest pause between batches" },
      { field: "batchTo", label: "Longest pause between batches" },
    ],
    label: "Between batches",
  },
] as const satisfies readonly {
  fields: readonly { field: PacingField; label: string }[];
  label: string;
}[];

/** How long an order waits between its items and batches. */
export const PacingForm = ({
  fields,
  onChange,
  onCommit,
  problem,
}: {
  fields: PacingFields;
  onChange: (fields: PacingFields) => void;
  /** Once the user is done with a field, not on every key. */
  onCommit: (fields: PacingFields) => void;
  problem: PacingProblem | null;
}) => {
  const inputPropsOf = (field: PacingField, label: string) => ({
    "aria-invalid": problem?.fields.includes(field) ?? false,
    "aria-label": label,
    onBlur: () => {
      onCommit(fields);
    },
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      onChange({ ...fields, [field]: event.target.value });
    },
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key === "Enter") {
        onCommit(fields);
      }
    },
    type: "number",
    value: fields[field],
  });
  return (
    <div className="flex flex-col gap-2">
      <details>
        <summary className="cursor-pointer">
          Pauses
          {problem === null ? (
            <span className="text-muted-foreground">
              : {describePacing(fromFields(fields))}
            </span>
          ) : null}
        </summary>
        <div className="flex flex-col gap-2 pt-2">
          {ROWS.map((row) => (
            <div className="flex flex-wrap items-center gap-2" key={row.label}>
              <span className="min-w-0 flex-1 basis-28">{row.label}</span>
              {row.fields.map(({ field, label }) => (
                <InputGroup className="w-24 shrink-0" key={field}>
                  <InputGroupInput
                    {...inputPropsOf(field, label)}
                    max={MAX_PAUSE_MS / MS_PER_SECOND}
                    min={MIN_PAUSE_MS / MS_PER_SECOND}
                    step="any"
                  />
                  <InputGroupAddon align="inline-end">s</InputGroupAddon>
                </InputGroup>
              ))}
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-2">
            <span className="min-w-0 flex-1 basis-28">Items in a batch</span>
            <InputGroup className="w-24 shrink-0">
              <InputGroupInput
                {...inputPropsOf("batchSize", "Items in a batch")}
                max={MAX_AMOUNT}
                min={1}
              />
            </InputGroup>
          </div>
          <p className="text-muted-foreground">
            Each pause is picked at random between the two. Saved for all
            worlds.
          </p>
          <Button
            className="self-start"
            onClick={() => {
              const defaults = toFields(DEFAULT_PACING);
              onChange(defaults);
              onCommit(defaults);
            }}
            size="sm"
            variant="outline"
          >
            Reset
          </Button>
        </div>
      </details>
      {problem === null ? null : (
        <p className="text-destructive" role="alert">
          {problem.text}
        </p>
      )}
    </div>
  );
};
