import { EmptyState } from "@western/ui/components/empty-state";
import { Input } from "@western/ui/components/input";
import { VirtualList } from "@western/ui/components/virtual-list";
import { cn } from "@western/ui/lib/utils";
import { ShoppingCart } from "lucide-react";
import { useMemo, useState } from "react";

import { sendToAllGameTabs, sendToGame } from "@/core/game-tab";
import { createQueuedUpdater, createServerUpdater } from "@/core/queued-update";
import { useNow } from "@/core/use-now";
import { useStorageItem } from "@/core/use-storage-item";
import { useGameServer } from "@/shell/game-server";
import { useServerItem } from "@/shell/use-server-item";

import { playersItem } from "../player/storage.ts";
import type { ShopCommand } from "./command.ts";
import { OrderForm } from "./order-form.tsx";
import { SHOP_CURRENCIES } from "./order.ts";
import type { Pacing } from "./pacing.ts";
import type { ShopOffer } from "./read-shop.ts";
import { RunCard } from "./run-card.tsx";
import { findOffers, formatPrice, isRunning } from "./shop-text.ts";
import { shopChoiceItem, shopItem, shopPacingItem } from "./storage.ts";
import type { ShopChoice, StoredRun } from "./storage.ts";

const updatePacing = createQueuedUpdater(shopPacingItem, "the shop's pauses");

const updateChoice = createServerUpdater(shopChoiceItem, "the shop's choice");

const ICON_SIZE = 32;
const ROW_HEIGHT = 48;

const keyOf = ({ id }: ShopOffer): number => id;

const pricesText = ({ left, prices }: ShopOffer): string =>
  [
    ...SHOP_CURRENCIES.flatMap((currency) => {
      const price = prices[currency];
      return price === undefined ? [] : [formatPrice(currency, price)];
    }),
    ...(left === null ? [] : [`${left} left`]),
  ].join(" · ");

const OfferRow = ({
  isPicked,
  offer,
  onPick,
}: {
  isPicked: boolean;
  offer: ShopOffer;
  onPick: () => void;
}) => (
  <button
    aria-pressed={isPicked}
    className={cn(
      "hover:bg-muted focus-visible:bg-muted flex w-full items-center gap-3 p-2 text-left text-xs outline-none",
      isPicked && "bg-muted"
    )}
    onClick={onPick}
    type="button"
  >
    {offer.iconUrl === null ? (
      <span className="size-8 shrink-0" />
    ) : (
      <img
        alt=""
        className="size-8 shrink-0 object-contain"
        height={ICON_SIZE}
        src={offer.iconUrl}
        width={ICON_SIZE}
      />
    )}
    <span className="flex min-w-0 flex-col">
      <span className="truncate font-medium">{offer.name}</span>
      <span className="text-muted-foreground truncate">
        {pricesText(offer)}
      </span>
    </span>
  </button>
);

const OfferList = ({
  offers,
  onPick,
  pickedId,
}: {
  offers: readonly ShopOffer[];
  onPick: (id: number) => void;
  pickedId: number | null;
}) => {
  const [search, setSearch] = useState("");
  const found = useMemo(() => findOffers(offers, search), [offers, search]);
  return (
    <div className="flex flex-col gap-2">
      <Input
        aria-label="Search the shop"
        onChange={(event) => {
          setSearch(event.target.value);
        }}
        placeholder="Search the shop"
        type="search"
        value={search}
      />
      {found.length === 0 ? (
        <p className="text-muted-foreground text-xs">
          Nothing found. Items that only cost nuggets aren&apos;t listed.
        </p>
      ) : (
        <VirtualList
          className="h-80 border"
          estimatedSize={ROW_HEIGHT}
          getKey={keyOf}
          items={found}
          label="Items in the shop"
          renderItem={(offer) => (
            <OfferRow
              isPicked={offer.id === pickedId}
              offer={offer}
              onPick={() => {
                onPick(offer.id);
              }}
            />
          )}
        />
      )}
    </div>
  );
};

const Shop = ({
  initialChoice,
  offers,
  pacing,
  run,
  server,
}: {
  /** The saved one, for when the tool opens. */
  initialChoice: ShopChoice | null;
  offers: readonly ShopOffer[] | null;
  pacing: Pacing;
  run: StoredRun | null;
  server: string;
}) => {
  const player = useServerItem(playersItem);
  const now = useNow();
  const [choice, setChoice] = useState(initialChoice);
  const [isSending, setIsSending] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const picked = offers?.find(({ id }) => id === choice?.itemId);
  const isBusy = isRunning(run, now);

  const changeChoice = (next: ShopChoice): void => {
    setChoice(next);
    void updateChoice(server, () => next);
  };

  const send = async (
    command: ShopCommand,
    sender: typeof sendToGame
  ): Promise<void> => {
    setIsSending(true);
    setHasFailed(false);
    try {
      setHasFailed(!(await sender(server, command)));
    } catch (error) {
      console.error("[western] Could not send an order", error);
      setHasFailed(true);
    }
    setIsSending(false);
  };

  return (
    <div className="flex max-w-xl flex-col gap-4 p-3">
      {run === null ? null : (
        <RunCard
          isRunning={isBusy}
          name={
            offers?.find(({ id }) => id === run.itemId)?.name ??
            `Item ${run.itemId}`
          }
          onStop={() => {
            void send({ type: "shop-stop" }, sendToAllGameTabs);
          }}
          run={run}
        />
      )}
      {hasFailed ? (
        <p className="text-destructive text-xs" role="alert">
          Could not reach the game. Reload its page and open the shop, then try
          again.
        </p>
      ) : null}
      {choice === null || picked === undefined ? null : (
        <OrderForm
          choice={choice}
          isDisabled={isBusy || isSending}
          // The amount for one item shouldn't stay for the next.
          key={picked.id}
          offer={picked}
          onChoiceChange={changeChoice}
          onOrder={(order, orderPacing) => {
            void send(
              { ...order, pacing: orderPacing, type: "shop-buy" },
              sendToGame
            );
          }}
          onPacingChange={(next) => {
            void updatePacing(() => next);
          }}
          pacing={pacing}
          player={player ?? null}
        />
      )}
      {offers === null ? (
        <EmptyState
          description="Open the Union Pacific shop in the game, and its items show up here. Do this again after you reload the game."
          icon={ShoppingCart}
          title="The shop isn't open yet"
        />
      ) : (
        <OfferList
          offers={offers}
          onPick={(itemId) => {
            // Clicking the picked item again keeps its amount.
            if (itemId !== choice?.itemId) {
              changeChoice({ amount: 1, currency: null, itemId });
            }
          }}
          pickedId={choice?.itemId ?? null}
        />
      )}
    </div>
  );
};

/** Buys many of one item from the shop of the world in this tab. */
export const ShopTool = () => {
  const server = useGameServer();
  const state = useServerItem(shopItem);
  const pacing = useStorageItem(shopPacingItem);
  const choice = useServerItem(shopChoiceItem);
  // Nothing to show yet: an empty state here would flash before the shop.
  if (state === undefined || pacing === undefined || choice === undefined) {
    return null;
  }
  if (server === null) {
    return (
      <EmptyState
        description="Open a world in The West, then its Union Pacific shop."
        icon={ShoppingCart}
        title="No world open"
      />
    );
  }
  return (
    <Shop
      initialChoice={choice}
      key={server}
      offers={state?.items ?? null}
      pacing={pacing}
      run={state?.run ?? null}
      server={server}
    />
  );
};
