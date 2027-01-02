import { BusinessRuleError } from 'src/core/domain/errors';
import { computeListPrice, type ProductQuantity } from 'src/cpq/domain/price-book/list-price';
import { PRICE_BOOK, type PriceBook } from 'src/cpq/domain/price-book/price-book';

const compute = (line: ProductQuantity) => computeListPrice(line, PRICE_BOOK);

describe('computeListPrice', () => {
  it('prices with the price book it is given', () => {
    const tiers = [{ upTo: 10, unitPriceCents: 500 }];
    const priceBook: PriceBook = { mdr: tiers, email_security: tiers, human_security: tiers };

    expect(computeListPrice({ product: 'mdr', quantity: 4 }, priceBook).listPriceCents).toBe(2_000);
    expect(() => computeListPrice({ product: 'mdr', quantity: 11 }, priceBook)).toThrow(
      BusinessRuleError,
    );
  });

  it('returns the tier, the unit price and the list price', () => {
    expect(compute({ product: 'mdr', quantity: 80 })).toEqual({
      product: 'mdr',
      quantity: 80,
      tierUpTo: 250,
      unitPriceCents: 7_000,
      listPriceCents: 560_000, // 80 x 70 EUR
    });
  });

  it('applies the unit price of the tier to every unit', () => {
    expect(compute({ product: 'mdr', quantity: 50 }).listPriceCents).toBe(50 * 8_000);
    expect(compute({ product: 'mdr', quantity: 51 }).listPriceCents).toBe(51 * 7_000);
    expect(compute({ product: 'mdr', quantity: 250 }).listPriceCents).toBe(250 * 7_000);
    expect(compute({ product: 'mdr', quantity: 251 }).listPriceCents).toBe(251 * 6_000);
  });

  it('accepts the largest quantity sold, and rejects one more', () => {
    expect(compute({ product: 'email_security', quantity: 1_000 }).listPriceCents).toBe(2_000_000);
    expect(() => compute({ product: 'email_security', quantity: 1_001 })).toThrow(
      new BusinessRuleError('cpq.priceBook.quantityTooLarge', 'A quantity above 1,000 is not sold'),
    );
  });

  it.each([0, -1, 1.5])('rejects a quantity of %p', (quantity) => {
    expect(() => compute({ product: 'human_security', quantity })).toThrow(BusinessRuleError);
  });
});
