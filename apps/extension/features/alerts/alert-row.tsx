import { Button } from "@western/ui/components/button";
import { Label } from "@western/ui/components/label";
import { Switch } from "@western/ui/components/switch";
import { Trash2 } from "lucide-react";
import { useId, useState } from "react";

import { describeRule, infoOf, isValueRule } from "./rules.ts";
import type { AlertRule } from "./rules.ts";
import type { SoundLibrary } from "./sound-library.ts";
import { SoundMenu } from "./sound-menu.tsx";
import { ValueInput } from "./value-input.tsx";

/** One alert in the list: its value, its sound, its switch and a way to delete it. */
export const AlertRow = ({
  onChange,
  onDelete,
  onSoundChange,
  rule,
  sounds,
}: {
  onChange: (rule: AlertRule) => void;
  onDelete: () => void;
  /** Apart from `onChange`: reading a file takes a while, and the rule may change meanwhile. */
  onSoundChange: (soundId: string | undefined) => void;
  rule: AlertRule;
  sounds: SoundLibrary;
}) => {
  const valueId = useId();
  const [problem, setProblem] = useState<string | null>(null);
  const { label } = infoOf(rule.kind);
  const description = describeRule(rule);
  const sound = rule.soundId === undefined ? undefined : sounds[rule.soundId];
  return (
    <li className="flex flex-col gap-1 border p-2">
      <div className="flex items-center gap-3">
        {isValueRule(rule) ? (
          <>
            <Label className="min-w-0 flex-1" htmlFor={valueId}>
              {label}
            </Label>
            <ValueInput
              id={valueId}
              kind={rule.kind}
              onChange={(value) => {
                onChange({ ...rule, value });
              }}
              value={rule.value}
            />
          </>
        ) : (
          <span className="min-w-0 flex-1 text-xs">{label}</span>
        )}
        <Switch
          aria-label={`Notify: ${description}`}
          checked={rule.isOn}
          onCheckedChange={(isOn) => {
            onChange({ ...rule, isOn });
          }}
        />
        <div className="flex">
          <SoundMenu
            description={description}
            onChange={onSoundChange}
            onProblem={setProblem}
            soundId={rule.soundId}
            sounds={sounds}
          />
          <Button
            aria-label={`Delete: ${description}`}
            onClick={onDelete}
            size="icon-sm"
            title="Delete"
            variant="ghost"
          >
            <Trash2 aria-hidden />
          </Button>
        </div>
      </div>
      {sound !== undefined && (
        <p className="text-muted-foreground truncate text-xs">
          Sound: {sound.name}
        </p>
      )}
      {problem !== null && (
        <p className="text-destructive text-xs" role="alert">
          {problem}
        </p>
      )}
    </li>
  );
};
