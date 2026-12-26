import {
  ToggleGroup,
  ToggleGroupItem,
} from "@western/ui/components/toggle-group";

/** Picks one of a few options. One is always picked: clicking it again changes nothing. */
export const ChoiceToggle = <Value extends string>({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: Value) => void;
  options: readonly { label: string; value: Value }[];
  value: Value;
}) => (
  <ToggleGroup
    aria-label={label}
    className="w-full"
    onValueChange={([next]: string[]) => {
      const picked = options.find((option) => option.value === next);
      if (picked !== undefined) {
        onChange(picked.value);
      }
    }}
    size="sm"
    spacing={0}
    value={[value]}
    variant="outline"
  >
    {options.map((option) => (
      <ToggleGroupItem
        className="flex-1"
        key={option.value}
        value={option.value}
      >
        {option.label}
      </ToggleGroupItem>
    ))}
  </ToggleGroup>
);
