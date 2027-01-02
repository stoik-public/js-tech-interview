import type { PricedLine } from 'src/cpq/domain/price-book/list-price';
import type { ContractLineRow, QuoteLineRow } from 'src/cpq/infra/db/schema';

/** A line has the same columns on a quote and on a contract. */
export class LineMapper {
  static fromRowToDomain(row: QuoteLineRow | ContractLineRow): PricedLine {
    const { product, quantity, tierUpTo, unitPriceCents, listPriceCents } = row;
    return { product, quantity, tierUpTo, unitPriceCents, listPriceCents };
  }
}
