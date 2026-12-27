/** The actions of a round as rows of a table. */
import type { FortMap } from "./battle.ts";
import { shotKindOf } from "./round-actions.ts";
import type { ActionKind, RoundAction } from "./round-actions.ts";
import { placesText } from "./round-text.ts";
import type { NamedPlayer, PlayerNames } from "./round-text.ts";

export interface ActionRow {
  action: RoundAction;
  /** Whoever moved or shot; `null` for a player nobody knows. */
  actor: NamedPlayer | null;
  /** `null` for a move or a miss. */
  damage: number | null;
  kind: ActionKind;
  /** The action's place in the round, from 1. */
  number: number;
  /** For a move, from where to where; `null` for a shot, and without the sectors' names. */
  places: string | null;
  /** Whoever was shot at; `null` for a move. */
  target: NamedPlayer | null;
}

export const actionRowsOf = (
  actions: readonly RoundAction[],
  { map, names }: { map: FortMap; names: PlayerNames }
): ActionRow[] =>
  actions.map((action, index): ActionRow => {
    const common = { action, number: index + 1 };
    if (action.type === "move") {
      return {
        ...common,
        actor: names.get(action.move.playerId) ?? null,
        damage: null,
        kind: "move",
        places: placesText(map, action.move),
        target: null,
      };
    }
    return {
      ...common,
      actor: names.get(action.shooterId) ?? null,
      damage: action.damage,
      kind: shotKindOf(action),
      places: null,
      target: names.get(action.targetId) ?? null,
    };
  });

/** What a search looks through: both players, so that it finds whoever shot and whoever was hit. */
export const searchTextOf = ({ actor, target }: ActionRow): string =>
  [actor, target].flatMap((player) => (player ? [player.name] : [])).join(" ");
