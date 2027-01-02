import { useState } from 'react';

import { formatMoney } from '../../../lib/format';
import type { CpqQuote, PriceBook, PriceTier, Product } from '../../../lib/types';
import { Card } from '../../../ui/Card';
import { TextInput } from '../../../ui/TextInput';
import { formatNumber, PRODUCT_LABELS, PRODUCT_UNITS } from '../products';
import type { QuoteSession } from './useLiveQuote';

type Props = { quote: CpqQuote; priceBook: PriceBook; session: QuoteSession };

/** Every valid change is saved and repriced by the API (see useLiveQuote). */
export function ProductsForm({ quote, priceBook, session }: Props) {
  // An error shows once the field was left, not while the AE is typing.
  const [touched, setTouched] = useState<Set<Product>>(new Set());

  return (
    <Card title="Products">
      <div className="divide-gray-2 -my-4 divide-y">
        {priceBook.products.map(({ product, tiers }) => {
          const line = quote.lines.find((candidate) => candidate.product === product);
          return (
            <div key={product} className="grid gap-4 py-4 sm:grid-cols-2">
              <TextInput
                name={product}
                label={PRODUCT_LABELS[product]}
                description={`Number of ${PRODUCT_UNITS[product].many}. Leave empty to leave it out.`}
                inputMode="numeric"
                autoComplete="off"
                value={session.inputs[product]}
                error={touched.has(product) ? session.fieldErrors[product] : null}
                onChange={(event) => session.update(product, event.target.value)}
                onBlur={() => setTouched((current) => new Set(current).add(product))}
              />
              <PriceTiers
                product={product}
                tiers={tiers}
                activeUpTo={session.isStale ? undefined : line?.tierUpTo}
              />
            </div>
          );
        })}
      </div>
    </Card>
  );
}

type TiersProps = { product: Product; tiers: PriceTier[]; activeUpTo: number | undefined };

/** The unit price of each quantity. The tier the API priced the quote with stands out. */
function PriceTiers({ product, tiers, activeUpTo }: TiersProps) {
  return (
    <div className="text-sm">
      <p className="text-gray-6 mb-1 px-2 text-xs">Yearly price per {PRODUCT_UNITS[product].one}</p>
      <dl aria-label={`${PRODUCT_LABELS[product]} prices`}>
        {tiers.map(({ minQuantity, maxQuantity, unitPriceCents }) => (
          <div
            key={maxQuantity}
            className={`flex justify-between gap-2 rounded-sm px-2 py-1 whitespace-nowrap tabular-nums ${maxQuantity === activeUpTo ? 'bg-blue-0 text-blue-8 font-medium' : 'text-gray-7'}`}
          >
            <dt>
              {formatNumber(minQuantity)} to {formatNumber(maxQuantity)}
            </dt>
            <dd>{formatMoney(unitPriceCents)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
