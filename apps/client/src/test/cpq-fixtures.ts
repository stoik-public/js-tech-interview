import type { CpqContractDetail, CpqQuoteDetail, PriceBook } from '../lib/types';

const acme = { id: 'company-1', name: 'Acme' };

const tiers = (first: number, second: number) => [
  { minQuantity: 1, maxQuantity: 50, unitPriceCents: first },
  { minQuantity: 51, maxQuantity: 250, unitPriceCents: second },
];

export const priceBook = (): PriceBook => ({
  products: [
    { product: 'mdr', tiers: tiers(8_000, 7_000) },
    { product: 'email_security', tiers: tiers(3_000, 2_500) },
    { product: 'human_security', tiers: tiers(2_000, 1_600) },
  ],
});

/** A draft quote of 80 endpoints, priced by the API. */
export const cpqQuote = (overrides: Partial<CpqQuoteDetail> = {}): CpqQuoteDetail => ({
  id: 'quote-1',
  companyId: acme.id,
  company: acme,
  status: 'draft',
  lines: [
    {
      product: 'mdr',
      quantity: 80,
      tierUpTo: 250,
      unitPriceCents: 7_000,
      listPriceCents: 560_000,
    },
  ],
  yearlyTotalCents: 560_000,
  createdAt: '2026-11-01T10:00:00.000Z',
  updatedAt: '2026-11-01T10:00:00.000Z',
  contractId: null,
  ...overrides,
});

export const cpqContract = (overrides: Partial<CpqContractDetail> = {}): CpqContractDetail => ({
  id: 'contract-1',
  quoteId: 'quote-1',
  companyId: acme.id,
  company: acme,
  startDate: '2026-11-06T00:00:00.000Z',
  endDate: '2027-11-06T00:00:00.000Z',
  lines: cpqQuote().lines,
  yearlyTotalCents: 560_000,
  ...overrides,
});
