import type { Stat } from "@western/inventory/stats";
import { Button } from "@western/ui/components/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@western/ui/components/command";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@western/ui/components/input-group";
import { Label } from "@western/ui/components/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@western/ui/components/popover";
import { Plus, X } from "lucide-react";
import { useId, useState } from "react";

import { MAX_WEIGHT, MIN_WEIGHT, parseWeight } from "./choices.ts";
import type { WeightedStat } from "./choices.ts";
import { STAT_GROUPS, STAT_NAMES } from "./item-text.ts";

const WEIGHT_STEP = 0.1;

/** The menu's own search also finds "Stamina" for "aim", and puts it first. */
const matchText = (
  name: string,
  search: string,
  groups: string[] = []
): number =>
  [name, ...groups].some((text) =>
    text.toLowerCase().includes(search.trim().toLowerCase())
  )
    ? 1
    : 0;

const StatMenu = ({
  onAdd,
  used,
}: {
  onAdd: (stat: Stat) => void;
  used: ReadonlySet<Stat>;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const changeOpen = (next: boolean): void => {
    setIsOpen(next);
    // The menu stays in the page while it is closed, and would keep the last search.
    setSearch("");
  };
  return (
    <Popover onOpenChange={changeOpen} open={isOpen}>
      <PopoverTrigger
        render={<Button className="self-start" size="sm" variant="outline" />}
      >
        <Plus aria-hidden data-icon="inline-start" />
        Add stat
      </PopoverTrigger>
      <PopoverContent align="start" className="p-0">
        <Command filter={matchText}>
          <CommandInput
            aria-label="Search stats"
            onValueChange={setSearch}
            placeholder="Search stats…"
            value={search}
          />
          <CommandList>
            <CommandEmpty>No stat with this name.</CommandEmpty>
            {STAT_GROUPS.map(({ label, stats }) => (
              <CommandGroup heading={label} key={label}>
                {stats.map((stat) => (
                  <CommandItem
                    disabled={used.has(stat)}
                    key={stat}
                    keywords={[label]}
                    onSelect={() => {
                      onAdd(stat);
                      changeOpen(false);
                    }}
                    value={STAT_NAMES[stat]}
                  >
                    {STAT_NAMES[stat]}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

const StatRow = ({
  onRemove,
  onWeightChange,
  stat,
  weight,
}: WeightedStat & {
  onRemove: () => void;
  onWeightChange: (weight: number) => void;
}) => {
  const id = useId();
  /** Null while nothing is being typed: the field then shows the stored weight. */
  const [draft, setDraft] = useState<string | null>(null);
  const name = STAT_NAMES[stat];
  const text = draft ?? String(weight);
  // Not on every key: each half-typed number would start a search.
  const commit = (): void => {
    const next = draft === null ? null : parseWeight(draft);
    setDraft(null);
    if (next !== null && next !== weight) {
      onWeightChange(next);
    }
  };
  return (
    <li className="flex items-center gap-2 border py-1 pr-1 pl-2">
      <Label className="min-w-0 flex-1" htmlFor={id}>
        {name}
      </Label>
      <InputGroup className="w-20 shrink-0">
        <InputGroupAddon>×</InputGroupAddon>
        <InputGroupInput
          aria-invalid={parseWeight(text) === null}
          aria-label={`How much ${name} counts`}
          id={id}
          max={MAX_WEIGHT}
          min={MIN_WEIGHT}
          onBlur={commit}
          onChange={(event) => {
            setDraft(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              commit();
            }
          }}
          step={WEIGHT_STEP}
          type="number"
          value={text}
        />
      </InputGroup>
      <Button
        aria-label={`Remove ${name}`}
        onClick={onRemove}
        size="icon-sm"
        variant="ghost"
      >
        <X aria-hidden />
      </Button>
    </li>
  );
};

/** The stats to look for, and how much each counts. */
export const StatList = ({
  onAdd,
  onRemove,
  onWeightChange,
  stats,
}: {
  onAdd: (stat: Stat) => void;
  onRemove: (stat: Stat) => void;
  onWeightChange: (stat: Stat, weight: number) => void;
  stats: readonly WeightedStat[];
}) => (
  <div className="flex flex-col gap-2">
    {stats.length === 0 ? null : (
      <ul className="flex flex-col gap-1">
        {stats.map(({ stat, weight }) => (
          <StatRow
            key={stat}
            onRemove={() => {
              onRemove(stat);
            }}
            onWeightChange={(next) => {
              onWeightChange(stat, next);
            }}
            stat={stat}
            weight={weight}
          />
        ))}
      </ul>
    )}
    <StatMenu onAdd={onAdd} used={new Set(stats.map(({ stat }) => stat))} />
  </div>
);
