import { BusinessRuleError } from 'src/core/domain/errors';
import { PriceBookError } from 'src/cpq/domain/price-book/error';
import type { PriceBook, Product } from 'src/cpq/domain/price-book/price-book';

export type ProductQuantity = { product: Product; quantity: number };

/** Everything needed to explain the price of a product: the tier its quantity reaches, and the result. */
export type PricedLine = ProductQuantity & {
  /** Upper bound of the price tier. */
  tierUpTo: number;
  unitPriceCents: number;
  /** quantity x unitPrice, per year */
  listPriceCents: number;
};

/**
 * listPrice = quantity x unitPrice(quantity)
 *
 * Pure function: no database, no clock, and the price book is an argument.
 * The quantity picks one tier, whose unit price applies to every unit.
 */
export function computeListPrice(
  { product, quantity }: ProductQuantity,
  priceBook: PriceBook,
): PricedLine {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new BusinessRuleError(
      PriceBookError.InvalidQuantity,
      'A quantity must be a whole number, 1 or more',
    );
  }
  const tiers = priceBook[product];
  const tier = tiers.find(({ upTo }) => quantity <= upTo);
  if (!tier) {
    const max = new Intl.NumberFormat('en-US').format(tiers[tiers.length - 1].upTo);
    throw new BusinessRuleError(
      PriceBookError.QuantityTooLarge,
      `A quantity above ${max} is not sold`,
    );
  }
  return {
    product,
    quantity,
    tierUpTo: tier.upTo,
    unitPriceCents: tier.unitPriceCents,
    listPriceCents: quantity * tier.unitPriceCents,
  };
}
