import type { PlayerSnapshot } from "@western/player/snapshot-schema";
import { Button } from "@western/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@western/ui/components/dialog";
import { Input } from "@western/ui/components/input";
import { Label } from "@western/ui/components/label";
import { useId, useState } from "react";

import { ChoiceToggle } from "../items/choice-toggle.tsx";
import { MAX_AMOUNT, SHOP_CURRENCIES } from "./order.ts";
import type { ShopCurrency, ShopOrder } from "./order.ts";
import { PacingForm } from "./pacing-form.tsx";
import { findProblem, fromFields, isTooLong, toFields } from "./pacing.ts";
import type { Pacing } from "./pacing.ts";
import type { ShopOffer } from "./read-shop.ts";
import {
  balanceOf,
  CURRENCY_NAMES,
  durationText,
  formatPrice,
  parseAmount,
} from "./shop-text.ts";
import type { ShopChoice } from "./storage.ts";

const currenciesOf = ({ prices }: ShopOffer): ShopCurrency[] =>
  SHOP_CURRENCIES.filter((currency) => prices[currency] !== undefined);

/** Asks once more: what is spent can't be taken back. */
const ConfirmDialog = ({
  description,
  isOpen,
  onConfirm,
  onOpenChange,
  title,
}: {
  description: string;
  isOpen: boolean;
  onConfirm: () => void;
  onOpenChange: (isOpen: boolean) => void;
  title: string;
}) => (
  <Dialog onOpenChange={onOpenChange} open={isOpen}>
    <DialogContent showCloseButton={false}>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button
          onClick={() => {
            onOpenChange(false);
          }}
          variant="outline"
        >
          Cancel
        </Button>
        <Button onClick={onConfirm}>Buy</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

/** How many of an item to buy, and what to pay with. */
export const OrderForm = ({
  choice,
  isDisabled,
  offer,
  onChoiceChange,
  onOrder,
  onPacingChange,
  pacing,
  player,
}: {
  choice: ShopChoice;
  /** While another order runs. */
  isDisabled: boolean;
  offer: ShopOffer;
  /** Saves the choice for the next time. Only gets amounts that can be bought. */
  onChoiceChange: (choice: ShopChoice) => void;
  onOrder: (order: ShopOrder, pacing: Pacing) => void;
  /** Saves the pauses for the next time. Only gets those that can be used. */
  onPacingChange: (pacing: Pacing) => void;
  /** The saved pauses. */
  pacing: Pacing;
  player: PlayerSnapshot | null;
}) => {
  const amountId = useId();
  const currencies = currenciesOf(offer);
  /** Kept as typed, so the field can be cleared. */
  const [text, setText] = useState(String(choice.amount));
  const [isAsking, setIsAsking] = useState(false);
  /** Kept as typed: while one field is changed, it may not fit the others yet. */
  const [fields, setFields] = useState(() => toFields(pacing));
  const typedPacing = fromFields(fields);
  const problem = findProblem(typedPacing);
  // Prices can change while the form is open, so the picked currency may be gone.
  const currency =
    choice.currency !== null && currencies.includes(choice.currency)
      ? choice.currency
      : currencies[0];
  const price = currency === undefined ? undefined : offer.prices[currency];
  if (currency === undefined || price === undefined) {
    return null;
  }
  const amount = parseAmount(text);
  const isLong =
    amount !== null && problem === null && isTooLong(amount, typedPacing);
  const total = amount === null ? null : amount * price;
  const balance = player === null ? null : balanceOf(player, currency);
  const isTooMuch = total !== null && balance !== null && total > balance;
  const isOverLimit =
    amount !== null && offer.left !== null && amount > offer.left;
  return (
    <section
      aria-label={`Buy ${offer.name}`}
      className="flex flex-col gap-3 border p-2 text-xs"
    >
      <h2 className="font-medium">{offer.name}</h2>
      {currencies.length > 1 ? (
        <ChoiceToggle
          label="Pay with"
          onChange={(next) => {
            onChoiceChange({ ...choice, currency: next });
          }}
          options={currencies.map((value) => ({
            label: CURRENCY_NAMES[value],
            value,
          }))}
          value={currency}
        />
      ) : null}
      <div className="flex items-center gap-3">
        <Label className="min-w-0 flex-1" htmlFor={amountId}>
          Amount
        </Label>
        <Input
          aria-invalid={amount === null}
          className="w-24"
          id={amountId}
          max={MAX_AMOUNT}
          min={1}
          onChange={(event) => {
            const { value } = event.target;
            setText(value);
            const next = parseAmount(value);
            if (next !== null) {
              onChoiceChange({ ...choice, amount: next });
            }
          }}
          type="number"
          value={text}
        />
      </div>
      {amount === null || total === null ? (
        <p className="text-destructive">
          Enter a whole number from 1 to {MAX_AMOUNT}.
        </p>
      ) : (
        <p className="text-muted-foreground">
          {formatPrice(currency, total)} in total
          {problem === null ? `, ${durationText(amount, typedPacing)}` : null}.
          {balance === null
            ? null
            : ` You have ${formatPrice(currency, balance)}${currency === "dollar" ? " with the bank" : ""}.`}
        </p>
      )}
      {isTooMuch || isOverLimit ? (
        <p className="text-destructive" role="alert">
          {isOverLimit
            ? `The shop only has ${offer.left} left. `
            : "You may not have enough for all of them. "}
          Western buys until the game refuses.
        </p>
      ) : null}
      <PacingForm
        fields={fields}
        onChange={setFields}
        onCommit={(next) => {
          const nextPacing = fromFields(next);
          if (findProblem(nextPacing) === null) {
            onPacingChange(nextPacing);
          }
        }}
        problem={problem}
      />
      {isLong ? (
        <p className="text-destructive" role="alert">
          One order can take up to an hour. Lower the amount or the pauses.
        </p>
      ) : null}
      <Button
        className="self-start"
        disabled={isDisabled || amount === null || problem !== null || isLong}
        onClick={() => {
          setIsAsking(true);
        }}
        size="sm"
      >
        Buy…
      </Button>
      {amount === null || total === null ? null : (
        <ConfirmDialog
          description={`This spends up to ${formatPrice(currency, total)} and takes ${durationText(amount, typedPacing)}. Keep the game's tab open. You can stop at any time, but not undo what was bought.`}
          isOpen={isAsking}
          onConfirm={() => {
            setIsAsking(false);
            onOrder({ amount, currency, itemId: offer.id }, typedPacing);
          }}
          onOpenChange={setIsAsking}
          title={`Buy ${amount} × ${offer.name}?`}
        />
      )}
    </section>
  );
};
