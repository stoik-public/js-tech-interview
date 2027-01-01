/** The security products an AE can sell, in the order quotes and contracts list them. */
export const PRODUCTS = ['mdr', 'email_security', 'human_security'] as const;

export type Product = (typeof PRODUCTS)[number];

/** "Up to `upTo` units, each unit costs `unitPriceCents` a year". */
export type PriceTier = { upTo: number; unitPriceCents: number };

/** Sorted by ascending `upTo`, per product. The last tier sets the largest quantity sold. */
export type PriceBook = Record<Product, PriceTier[]>;

// Fictional prices, per unit and per year, in cents.
export const PRICE_BOOK: PriceBook = {
  // Per endpoint
  mdr: [
    { upTo: 50, unitPriceCents: 8_000 },
    { upTo: 250, unitPriceCents: 7_000 },
    { upTo: 1_000, unitPriceCents: 6_000 },
  ],
  // Per mailbox
  email_security: [
    { upTo: 50, unitPriceCents: 3_000 },
    { upTo: 250, unitPriceCents: 2_500 },
    { upTo: 1_000, unitPriceCents: 2_000 },
  ],
  // Per employee
  human_security: [
    { upTo: 50, unitPriceCents: 2_000 },
    { upTo: 250, unitPriceCents: 1_600 },
    { upTo: 1_000, unitPriceCents: 1_200 },
  ],
};
