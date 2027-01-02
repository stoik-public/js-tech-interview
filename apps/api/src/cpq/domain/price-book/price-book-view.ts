import { type PriceBook, type Product, PRODUCTS } from 'src/cpq/domain/price-book/price-book';

export type PriceBookView = {
  products: {
    product: Product;
    tiers: { minQuantity: number; maxQuantity: number; unitPriceCents: number }[];
  }[];
};

/** What an AE can sell: each product, with the quantities and the unit price of each tier. */
export function viewOf(priceBook: PriceBook): PriceBookView {
  return {
    products: PRODUCTS.map((product) => ({
      product,
      tiers: priceBook[product].map(({ upTo, unitPriceCents }, index, tiers) => ({
        minQuantity: index === 0 ? 1 : tiers[index - 1].upTo + 1,
        maxQuantity: upTo,
        unitPriceCents,
      })),
    })),
  };
}
