import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
  useGroupRef,
} from "@western/ui/components/resizable";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@western/ui/components/tabs";
import { useLayoutEffect, useRef, useState } from "react";
import type { ComponentProps, ReactNode } from "react";

import { createQueuedUpdater } from "@/core/queued-update";
import { useStorageItem } from "@/core/use-storage-item";
import { ChoiceToggle } from "@/features/items/choice-toggle";

import { Section } from "./battle-parts.tsx";
import { fortBattleLayoutItem } from "./storage.ts";
import type { FortBattleLayout, LayoutView } from "./storage.ts";
import type { Highlight, SideTab } from "./use-highlight.ts";

type GroupProps = ComponentProps<typeof ResizablePanelGroup>;
type PanelSizes = NonNullable<GroupProps["defaultLayout"]>;

/** The parts of a battle's screen, which go where there is room for them. */
interface LayoutParts {
  /** The details of a player, or what happened in the round. */
  details: ReactNode;
  /** The name of the tab with the details. */
  detailsLabel: string;
  map: ReactNode;
  table: ReactNode;
  /** Goes through the rounds; `null` before the battle. */
  timeline: ReactNode;
}

/** From this width on, there is room next to the map: 64rem, as in `@min-[64rem]/battle`. */
const WIDE_PX = 1024;
/** Dragging the map to less than about half of this hides it. */
const MIN_PANEL_PX = 360;
const ALL = 100;
/** The map's part of the width without the table, until the user changes it. */
const MAP_ONLY_SHARE = 65;

const VIEWS: readonly { label: string; value: LayoutView }[] = [
  { label: "Map", value: "map" },
  { label: "Both", value: "both" },
  { label: "Table", value: "table" },
];

const updateLayout = createQueuedUpdater(
  fortBattleLayoutItem,
  "the layout of fort battles"
);

const sizesOf = ({
  mapOnlyShare = MAP_ONLY_SHARE,
  mapShare,
  view,
}: FortBattleLayout): PanelSizes => {
  const share = { both: mapShare, map: mapOnlyShare, table: 0 }[view];
  return { map: share, side: ALL - share };
};

/** The layout after the user dragged the line. */
const withSizes = (
  layout: FortBattleLayout,
  { map: share = 0 }: PanelSizes
): FortBattleLayout => {
  if (share === 0) {
    return { ...layout, view: "table" };
  }
  // From the table, the map comes back next to it.
  return layout.view === "map"
    ? { ...layout, mapOnlyShare: share }
    : { ...layout, mapShare: share, view: "both" };
};

/** Which part of the right side is open. Only one view has tabs to choose it. */
const openTabOf = (view: LayoutView, tab: SideTab): SideTab => {
  switch (view) {
    case "both": {
      return tab;
    }
    case "map": {
      return "details";
    }
    case "table": {
      return "players";
    }
    default: {
      const unhandled: never = view;
      throw new Error(`Unhandled view: ${String(unhandled)}`);
    }
  }
};

const SideBySide = ({
  highlight: { setTab, tab },
  initial,
  parts: { details, detailsLabel, map, table, timeline },
}: {
  highlight: Highlight;
  initial: FortBattleLayout;
  parts: LayoutParts;
}) => {
  const [layout, setLayout] = useState(initial);
  const groupRef = useGroupRef();
  const { view } = layout;
  const change = (next: FortBattleLayout): void => {
    setLayout(next);
    void updateLayout(() => next);
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="w-56 shrink-0">
        <ChoiceToggle
          label="What to show"
          onChange={(value) => {
            const next = { ...layout, view: value };
            groupRef.current?.setLayout(sizesOf(next));
            change(next);
          }}
          options={VIEWS}
          value={view}
        />
      </div>
      {/* Gets the height that is left in the window, so that each part scrolls by itself. */}
      <div className="group/layout min-h-96 flex-1" data-layout="wide">
        <ResizablePanelGroup
          defaultLayout={sizesOf(initial)}
          groupRef={groupRef}
          onLayoutChanged={(sizes, { isUserInteraction }) => {
            // Also called when the window gets too narrow for the sizes: those are worth keeping.
            if (isUserInteraction) {
              change(withSizes(layout, sizes));
            }
          }}
        >
          <ResizablePanel
            collapsible
            id="map"
            // Out of reach for the keyboard while there is nothing to see.
            inert={view === "table"}
            minSize={MIN_PANEL_PX}
            style={{ overflow: "hidden" }}
          >
            {/* Not on the panel itself: it would stay when the panel is hidden. */}
            <div className="h-full pr-3">{map}</div>
          </ResizablePanel>
          <ResizableHandle
            aria-label="Width of the map and what is next to it"
            withHandle
          />
          <ResizablePanel
            id="side"
            minSize={MIN_PANEL_PX}
            style={{ overflow: "hidden" }}
          >
            <div className="flex h-full flex-col gap-2 pl-3">
              {/* The table alone can be about the whole battle, not about a round. */}
              {view === "table" ? null : timeline}
              {/* All views have the same tabs, so that the table keeps its filters. */}
              <Tabs
                className="min-h-0 flex-1"
                onValueChange={(value: SideTab) => {
                  setTab(value);
                }}
                value={openTabOf(view, tab)}
              >
                <TabsList className="w-full" hidden={view !== "both"}>
                  <TabsTrigger value="details">{detailsLabel}</TabsTrigger>
                  <TabsTrigger value="players">Players</TabsTrigger>
                </TabsList>
                <TabsContent
                  className="flex min-h-0 flex-col"
                  keepMounted
                  value="details"
                >
                  {details}
                </TabsContent>
                <TabsContent
                  className="flex min-h-0 flex-col gap-2"
                  keepMounted
                  value="players"
                >
                  {table}
                </TabsContent>
              </Tabs>
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>
    </div>
  );
};

/** What there is without a map, and below it in a narrow panel. */
export const TableSection = ({ children }: { children: ReactNode }) => (
  <Section title="Players">{children}</Section>
);

/** The map with everything about it: one below the other, or next to each other on a big screen. */
export const BattleLayout = ({
  highlight,
  parts,
}: {
  highlight: Highlight;
  parts: LayoutParts;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stored = useStorageItem(fortBattleLayoutItem);
  /** `undefined` until it is measured. */
  const [isWide, setIsWide] = useState<boolean>();

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (container === null) {
      return;
    }
    const measure = (): void => {
      setIsWide(container.clientWidth >= WIDE_PX);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => {
      observer.disconnect();
    };
  }, []);

  const showContent = () => {
    if (isWide === undefined) {
      return null;
    }
    if (!isWide) {
      return (
        <div className="flex flex-col gap-4">
          <Section title="Map">
            {parts.map}
            {parts.timeline}
            {parts.details}
          </Section>
          <TableSection>{parts.table}</TableSection>
        </div>
      );
    }
    return stored === undefined ? null : (
      <SideBySide highlight={highlight} initial={stored} parts={parts} />
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col" ref={containerRef}>
      {showContent()}
    </div>
  );
};
