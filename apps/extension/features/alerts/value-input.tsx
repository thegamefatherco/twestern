import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@western/ui/components/input-group";
import { useState } from "react";

import { MIN_VALUE, parseValue, VALUE_ALERTS } from "./rules.ts";
import type { ValueAlertKind } from "./rules.ts";

/** Outside the component: a new function on each render would take the focus back each time. */
const focus = (input: HTMLInputElement | null): void => {
  input?.focus();
};

/** A number field with the unit of a kind of alert. Holds text, so it can be cleared. */
export const ValueField = ({
  id,
  kind,
  onBlur,
  onChange,
  onEnter,
  shouldFocus = false,
  text,
}: {
  id: string;
  kind: ValueAlertKind;
  onBlur?: () => void;
  onChange: (text: string) => void;
  onEnter: () => void;
  /** Moves the focus here when the field appears. */
  shouldFocus?: boolean;
  text: string;
}) => {
  const { max, unit } = VALUE_ALERTS[kind];
  return (
    <InputGroup className="w-28 shrink-0">
      <InputGroupAddon align={unit === "$" ? "inline-start" : "inline-end"}>
        {unit}
      </InputGroupAddon>
      <InputGroupInput
        aria-invalid={parseValue(kind, text) === null}
        id={id}
        max={max}
        min={MIN_VALUE}
        onBlur={onBlur}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            onEnter();
          }
        }}
        ref={shouldFocus ? focus : undefined}
        type="number"
        value={text}
      />
    </InputGroup>
  );
};

/** Edits the value of an alert that is already in the list. */
export const ValueInput = ({
  id,
  kind,
  onChange,
  value,
}: {
  id: string;
  kind: ValueAlertKind;
  onChange: (value: number) => void;
  value: number;
}) => {
  /** Null while nothing is being typed: the field then shows the stored value. */
  const [draft, setDraft] = useState<string | null>(null);
  // Not on every key: half-typed numbers would count as values and trigger notifications.
  const commit = (): void => {
    const next = draft === null ? null : parseValue(kind, draft);
    setDraft(null);
    if (next !== null && next !== value) {
      onChange(next);
    }
  };
  return (
    <ValueField
      id={id}
      kind={kind}
      onBlur={commit}
      onChange={setDraft}
      onEnter={commit}
      text={draft ?? String(value)}
    />
  );
};
