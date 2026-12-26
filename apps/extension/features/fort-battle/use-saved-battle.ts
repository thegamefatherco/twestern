import { useEffect, useState } from "react";

import { loadBattle, watchBattles } from "./battle-store.ts";
import type { SavedBattle } from "./saved-battle.ts";

/**
 * A battle on the disk, kept up to date while rounds and files are added. `undefined` until it has
 * loaded, and `null` without one, such as after it was deleted.
 */
export const useSavedBattle = (
  id: string | null
): SavedBattle | null | undefined => {
  const [loaded, setLoaded] = useState<{
    battle: SavedBattle | null;
    id: string;
  }>();

  useEffect(() => {
    if (id === null) {
      return;
    }
    let isActive = true;
    const load = async (): Promise<void> => {
      let battle: SavedBattle | null = null;
      try {
        battle = await loadBattle(id);
      } catch (error) {
        console.error("[western] Could not read a saved fort battle", error);
      }
      if (isActive) {
        setLoaded({ battle, id });
      }
    };
    const unwatch = watchBattles((changedId) => {
      if (changedId === id) {
        void load();
      }
    });
    void load();
    return () => {
      isActive = false;
      unwatch();
    };
  }, [id]);

  if (id === null) {
    return null;
  }
  return loaded?.id === id ? loaded.battle : undefined;
};
