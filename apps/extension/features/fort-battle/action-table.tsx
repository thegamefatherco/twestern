import { SwordIcon } from "@phosphor-icons/react/Sword";
import { memo, useCallback, useEffect, useMemo } from "react";

import { ActionIcon, SideName } from "./action-list.tsx";
import { actionRowsOf, searchTextOf } from "./action-rows.ts";
import type { ActionRow } from "./action-rows.ts";
import { SIDE_NAMES } from "./battle-parts.tsx";
import { BattleTable } from "./battle-table.tsx";
import { BATTLE_SIDES } from "./battle.ts";
import type { FortMap } from "./battle.ts";
import { SideIcon } from "./game-icon.tsx";
import { ACTION_KINDS } from "./round-actions.ts";
import type { ActionKind, RoundAction } from "./round-actions.ts";
import type { NamedPlayer, PlayerNames } from "./round-text.ts";
import type { TableColumn } from "./table-columns.tsx";

const KIND_NAMES: Readonly<Record<ActionKind, string>> = {
  hit: "Hit",
  knockout: "Knockout",
  miss: "Miss",
  move: "Move",
};

const PlayerCell = ({ player }: { player: NamedPlayer }) => (
  <span className="flex items-center gap-1" title={player.name}>
    <SideIcon side={player.side} />
    <span className="truncate">
      <SideName player={player} />
    </span>
  </span>
);

const showPlayer = (player: NamedPlayer | null) =>
  player === null ? null : <PlayerCell player={player} />;

const NUMBER_COLUMN_ID = "number";

const COLUMNS: readonly [TableColumn<ActionRow>, ...TableColumn<ActionRow>[]] =
  [
    {
      id: NUMBER_COLUMN_ID,
      label: "Order",
      shortLabel: "#",
      value: ({ number }) => number,
      width: 40,
    },
    {
      filter: { placeholder: "Search by name", variant: "text" },
      id: "either-player",
      isHidden: true,
      label: "Player or target",
      value: searchTextOf,
      width: 160,
    },
    {
      id: "player",
      label: "Player",
      render: ({ actor }) => showPlayer(actor),
      value: ({ actor }) => actor?.name ?? null,
      width: 130,
    },
    {
      filter: {
        options: ACTION_KINDS.map((value) => ({
          label: KIND_NAMES[value],
          value,
        })),
        variant: "select",
      },
      id: "action",
      label: "Action",
      render: ({ kind }) => (
        <span className="flex items-center gap-1">
          <ActionIcon kind={kind} />
          {KIND_NAMES[kind]}
        </span>
      ),
      value: ({ kind }) => kind,
      width: 88,
    },
    {
      id: "target",
      label: "Target",
      render: ({ places, target }) => showPlayer(target) ?? places,
      value: ({ places, target }) => target?.name ?? places,
      width: 130,
    },
    {
      filter: { variant: "number" },
      icon: <SwordIcon weight="fill" />,
      id: "damage",
      label: "Damage",
      value: ({ damage }) => damage,
      width: 84,
    },
    {
      filter: {
        options: BATTLE_SIDES.map((value) => ({
          label: SIDE_NAMES[value],
          value,
        })),
        variant: "select",
      },
      id: "side",
      isHidden: true,
      label: "Side",
      render: ({ actor }) => (actor === null ? null : SIDE_NAMES[actor.side]),
      value: ({ actor }) => actor?.side ?? null,
      width: 90,
    },
  ];

/** Pixels: one line of text. */
const ROW_HEIGHT = 27;
const IN_ORDER = { desc: false, id: NUMBER_COLUMN_ID };

const rowIdOf = ({ number }: ActionRow): string => String(number);

/** Everything that happened in the round. Pointing at a row shows it on the map. */
export const ActionTable = memo(
  ({
    actions,
    map,
    names,
    onPoint,
  }: {
    /** Keep the same array between renders, and the same names. */
    actions: readonly RoundAction[];
    map: FortMap;
    names: PlayerNames;
    /** Called with the action that is pointed at, and with `null` after. */
    onPoint: (action: RoundAction | null) => void;
  }) => {
    const rows = useMemo(
      () => actionRowsOf(actions, { map, names }),
      [actions, map, names]
    );

    // The pointer doesn't leave a row that goes away under it, such as when the round changes.
    useEffect(
      () => () => {
        onPoint(null);
      },
      // oxlint-disable-next-line react/exhaustive-effect-dependencies -- Clears it when they change.
      [onPoint, rows]
    );

    const getRowProps = useCallback(
      ({ action }: ActionRow) => ({
        onPointerEnter: () => {
          onPoint(action);
        },
        onPointerLeave: () => {
          onPoint(null);
        },
      }),
      [onPoint]
    );

    return (
      <BattleTable
        className="h-full"
        columns={COLUMNS}
        estimatedRowHeight={ROW_HEIGHT}
        getRowId={rowIdOf}
        getRowProps={getRowProps}
        initialSort={IN_ORDER}
        label="What happened in the round, in order"
        rows={rows}
      />
    );
  }
);
ActionTable.displayName = "ActionTable";
