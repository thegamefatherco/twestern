import { Label } from "@western/ui/components/label";
import { Switch } from "@western/ui/components/switch";
import { useId } from "react";
import type { ReactNode } from "react";

/** One setting that is on or off. */
export const SettingSwitch = ({
  children,
  isOn,
  label,
  onChange,
}: {
  /** What the switch does, in a sentence or two. */
  children: ReactNode;
  /** `undefined` until it has loaded. */
  isOn: boolean | undefined;
  label: string;
  onChange: (isOn: boolean) => void;
}) => {
  const id = useId();
  const hintId = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex flex-col gap-1">
        <Label htmlFor={id}>{label}</Label>
        <p className="text-muted-foreground text-xs" id={hintId}>
          {children}
        </p>
      </div>
      <Switch
        aria-describedby={hintId}
        checked={isOn ?? false}
        disabled={isOn === undefined}
        id={id}
        onCheckedChange={onChange}
      />
    </div>
  );
};
