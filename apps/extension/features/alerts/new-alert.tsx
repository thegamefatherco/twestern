import { Button } from "@western/ui/components/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@western/ui/components/dropdown-menu";
import { Label } from "@western/ui/components/label";
import { Plus } from "lucide-react";
import { useId, useState } from "react";

import {
  ALERT_KINDS,
  infoOf,
  isEventKind,
  parseValue,
  VALUE_ALERTS,
} from "./rules.ts";
import type { AlertKind, AlertRule, ValueAlertKind } from "./rules.ts";
import { ValueField } from "./value-input.tsx";

const KindMenu = ({
  onSelect,
  usedKinds,
}: {
  onSelect: (kind: AlertKind) => void;
  usedKinds: ReadonlySet<AlertKind>;
}) => (
  <DropdownMenu>
    <DropdownMenuTrigger
      render={<Button className="self-start" size="sm" variant="outline" />}
    >
      <Plus aria-hidden data-icon="inline-start" />
      Add alert
    </DropdownMenuTrigger>
    <DropdownMenuContent className="w-72">
      {ALERT_KINDS.map((kind) => (
        <DropdownMenuItem
          // A second one without a value would only repeat the first.
          disabled={isEventKind(kind) && usedKinds.has(kind)}
          key={kind}
          onClick={() => {
            onSelect(kind);
          }}
        >
          <span className="grid gap-0.5">
            <span className="font-medium">{infoOf(kind).label}</span>
            <span className="text-muted-foreground">{infoOf(kind).hint}</span>
          </span>
        </DropdownMenuItem>
      ))}
    </DropdownMenuContent>
  </DropdownMenu>
);

/** Asks for the value first, so nothing is sent for a value the user didn't pick. */
const ValueForm = ({
  kind,
  onAdd,
  onCancel,
}: {
  kind: ValueAlertKind;
  onAdd: (value: number) => void;
  onCancel: () => void;
}) => {
  const id = useId();
  const { defaultValue, hint, label } = VALUE_ALERTS[kind];
  const [text, setText] = useState(String(defaultValue));
  const value = parseValue(kind, text);
  const add = (): void => {
    if (value !== null) {
      onAdd(value);
    }
  };
  return (
    <div className="flex flex-col gap-3 border p-2">
      <div className="flex items-center gap-3">
        <Label className="min-w-0 flex-1" htmlFor={id}>
          {label}
        </Label>
        <ValueField
          id={id}
          kind={kind}
          onChange={setText}
          onEnter={add}
          shouldFocus
          text={text}
        />
      </div>
      <p className="text-muted-foreground text-xs">{hint}</p>
      <div className="flex gap-2">
        <Button disabled={value === null} onClick={add} size="sm">
          Add
        </Button>
        <Button onClick={onCancel} size="sm" variant="ghost">
          Cancel
        </Button>
      </div>
    </div>
  );
};

/** Adds an alert to the list: pick its kind, then its value if it has one. */
export const NewAlert = ({
  onAdd,
  usedKinds,
}: {
  onAdd: (rule: AlertRule) => void;
  usedKinds: ReadonlySet<AlertKind>;
}) => {
  const [kind, setKind] = useState<ValueAlertKind | null>(null);
  if (kind === null) {
    return (
      <KindMenu
        onSelect={(selected) => {
          if (isEventKind(selected)) {
            onAdd({ id: crypto.randomUUID(), isOn: true, kind: selected });
            return;
          }
          setKind(selected);
        }}
        usedKinds={usedKinds}
      />
    );
  }
  return (
    <ValueForm
      kind={kind}
      onAdd={(value) => {
        onAdd({ id: crypto.randomUUID(), isOn: true, kind, value });
        setKind(null);
      }}
      onCancel={() => {
        setKind(null);
      }}
    />
  );
};
