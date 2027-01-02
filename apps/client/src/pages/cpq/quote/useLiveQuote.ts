import { useCallback, useEffect, useRef, useState } from 'react';

import { useCpqQuoteUpdates } from '../../../lib/server-state';
import type { CpqQuote, PriceBook, PricedLine, Product, ProductQuantity } from '../../../lib/types';
import { formatNumber, PRODUCTS } from '../products';

const DEBOUNCE_MS = 300;

/** What the inputs hold: text, so a field can be emptied. An empty field leaves the product out. */
export type QuantityInputs = Record<Product, string>;

export type QuoteSession = {
  inputs: QuantityInputs;
  update: (product: Product, value: string) => void;
  /** Why each quantity cannot be saved, or null. */
  fieldErrors: Record<Product, string | null>;
  /** A change is waiting or being saved: the prices shown are out of date. */
  isUpdating: boolean;
  /** Why the last change could not be saved. The quantities shown are kept. */
  error: Error | null;
  /** The prices shown are not those of the quantities shown. */
  isStale: boolean;
  /** Why the quote cannot be signed now, or null. */
  blockedReason: string | null;
};

type Change = { lines: ProductQuantity[]; changeId: number };

const toInputs = (lines: PricedLine[]): QuantityInputs => {
  const inputs: QuantityInputs = { mdr: '', email_security: '', human_security: '' };
  for (const { product, quantity } of lines) inputs[product] = String(quantity);
  return inputs;
};

const toLines = (inputs: QuantityInputs): ProductQuantity[] =>
  PRODUCTS.filter((product) => inputs[product].trim() !== '').map((product) => ({
    product,
    quantity: Number(inputs[product]),
  }));

/** The largest quantity sold comes from the price book of the API. */
function quantityError(input: string, maxQuantity: number): string | null {
  if (input.trim() === '') return null;
  const value = Number(input);
  if (!Number.isInteger(value) || value < 1) return 'Enter a whole number, 1 or more';
  if (value > maxQuantity) return `Enter ${formatNumber(maxQuantity)} or less`;
  return null;
}

function errorsOf(inputs: QuantityInputs, priceBook: PriceBook): Record<Product, string | null> {
  const errors: Record<Product, string | null> = {
    mdr: null,
    email_security: null,
    human_security: null,
  };
  for (const { product, tiers } of priceBook.products) {
    const maxQuantity = Math.max(...tiers.map((tier) => tier.maxQuantity));
    errors[product] = quantityError(inputs[product], maxQuantity);
  }
  return errors;
}

/**
 * Local quantities of a draft quote, saved and repriced by the API after each change (debounced).
 * Only the response to the latest change is applied: responses to older changes are ignored,
 * whatever order they arrive in.
 */
export function useLiveQuote(quote: CpqQuote, priceBook: PriceBook): QuoteSession {
  const updates = useCpqQuoteUpdates(quote.id);
  const [inputs, setInputs] = useState(() => toInputs(quote.lines));
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [syncedAt, setSyncedAt] = useState(quote.updatedAt);
  const latestChangeId = useRef(0);
  const debounceTimer = useRef<number | undefined>(undefined);
  /** The change waiting for the end of the debounce. */
  const waiting = useRef<Change | null>(null);

  // The quote changed elsewhere (another tab, the API explorer) while nothing is being saved here.
  if (quote.updatedAt !== syncedAt && !isUpdating) {
    setSyncedAt(quote.updatedAt);
    setInputs(toInputs(quote.lines));
  }

  const save = useCallback(
    async ({ lines, changeId }: Change) => {
      let response: CpqQuote | null = null;
      let failure: Error | null = null;
      try {
        response = await updates.save(lines);
      } catch (e) {
        failure = e instanceof Error ? e : new Error('Could not update the quote');
      }
      // The user changed something since this request was sent: a newer response will follow.
      if (changeId !== latestChangeId.current) return;

      setIsUpdating(false);
      setError(failure);
      if (response) {
        setSyncedAt(response.updatedAt);
        updates.applySaved(response);
      }
    },
    [updates],
  );

  // A change made just before leaving the page is saved now: waiting for the debounce would drop it.
  useEffect(
    () => () => {
      if (!waiting.current) return;
      window.clearTimeout(debounceTimer.current);
      void save(waiting.current);
      waiting.current = null;
    },
    [save],
  );

  const fieldErrors = errorsOf(inputs, priceBook);

  function update(product: Product, value: string) {
    const next = { ...inputs, [product]: value };
    setInputs(next);
    const changeId = ++latestChangeId.current;
    window.clearTimeout(debounceTimer.current);
    waiting.current = null;
    setError(null);

    if (Object.values(errorsOf(next, priceBook)).some(Boolean)) {
      setIsUpdating(false);
      return;
    }
    setIsUpdating(true);
    waiting.current = { lines: toLines(next), changeId };
    debounceTimer.current = window.setTimeout(() => {
      const change = waiting.current;
      waiting.current = null;
      if (change) void save(change);
    }, DEBOUNCE_MS);
  }

  const invalid = Object.values(fieldErrors).some(Boolean);

  function blockedReason(): string | null {
    if (isUpdating) return 'Saving your changes…';
    if (invalid) return 'Fix the quantities first';
    if (error) return error.message;
    if (quote.lines.length === 0) return 'Add a product first';
    return null;
  }

  return {
    inputs,
    update,
    fieldErrors,
    isUpdating,
    error,
    isStale: isUpdating || invalid || error !== null,
    blockedReason: blockedReason(),
  };
}
