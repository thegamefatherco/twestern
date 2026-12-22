import { Label } from "@western/ui/components/label";
import { Switch } from "@western/ui/components/switch";

import { useStorageItem } from "@/hooks/use-storage-item";
import { blockFaroItem } from "@/lib/storage-items";

const SWITCH_ID = "block-faro";
const HINT_ID = "block-faro-hint";

export const FaroSwitch = () => {
  const isBlocking = useStorageItem(blockFaroItem);
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex flex-col gap-1">
        <Label htmlFor={SWITCH_ID}>Block Faro</Label>
        <p className="text-muted-foreground text-xs" id={HINT_ID}>
          Stops the game&apos;s telemetry. Changes apply when the game reloads.
        </p>
      </div>
      <Switch
        aria-describedby={HINT_ID}
        checked={isBlocking ?? true}
        disabled={isBlocking === undefined}
        id={SWITCH_ID}
        onCheckedChange={(checked) => {
          void blockFaroItem.setValue(checked);
        }}
      />
    </div>
  );
};
