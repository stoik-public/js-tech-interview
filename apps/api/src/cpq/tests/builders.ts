import { Company } from 'src/cpq/domain/company/company';
import type { ProductQuantity } from 'src/cpq/domain/price-book/list-price';
import { Quote } from 'src/cpq/domain/quote/quote';

export const NOW = new Date('2026-03-15T10:00:00Z');

/** 80 x 70 EUR + 120 x 25 EUR = 8,600 EUR a year. */
export const ACME_LINES: ProductQuantity[] = [
  { product: 'mdr', quantity: 80 },
  { product: 'email_security', quantity: 120 },
];

export const aCompany = () => Company.create({ name: 'Acme Logistics' }, NOW);

/** A draft quote of `company`, with the lines of Acme. */
export function aDraftQuote(company: Company = aCompany()) {
  const quote = Quote.createDraft({ companyId: company.id }, NOW);
  quote.changeLines(ACME_LINES, NOW);
  return quote;
}
