import type { PriceBook } from 'src/cpq/domain/price-book/price-book';
import { viewOf } from 'src/cpq/domain/price-book/price-book-view';

describe('viewOf', () => {
  it('lists the products with the quantities of each tier, without gap or overlap', () => {
    const priceBook: PriceBook = {
      human_security: [{ upTo: 5, unitPriceCents: 100 }],
      mdr: [
        { upTo: 10, unitPriceCents: 500 },
        { upTo: 20, unitPriceCents: 400 },
      ],
      email_security: [{ upTo: 5, unitPriceCents: 200 }],
    };

    expect(viewOf(priceBook)).toEqual({
      products: [
        {
          product: 'mdr',
          tiers: [
            { minQuantity: 1, maxQuantity: 10, unitPriceCents: 500 },
            { minQuantity: 11, maxQuantity: 20, unitPriceCents: 400 },
          ],
        },
        {
          product: 'email_security',
          tiers: [{ minQuantity: 1, maxQuantity: 5, unitPriceCents: 200 }],
        },
        {
          product: 'human_security',
          tiers: [{ minQuantity: 1, maxQuantity: 5, unitPriceCents: 100 }],
        },
      ],
    });
  });
});
