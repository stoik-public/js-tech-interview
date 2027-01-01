import type { QuoteView } from 'src/cpq/domain/ports/cpq-queries.port';
import { Quote } from 'src/cpq/domain/quote/quote';
import type { QuoteLineRow, QuoteRow } from 'src/cpq/infra/db/schema';
import { LineMapper } from 'src/cpq/infra/mappers/line.mapper';

export class QuoteMapper {
  static fromRowsToDomain({ id, ...row }: QuoteRow, lines: QuoteLineRow[]): Quote {
    return Quote.hydrate({ ...row, lines: lines.map(LineMapper.fromRowToDomain) }, id);
  }

  static fromDomainToRows(quote: Quote) {
    const { lines, ...props } = quote.getProps();
    return {
      quote: { id: quote.id, ...props },
      lines: lines.map((line) => ({ quoteId: quote.id, ...line })),
    };
  }

  /** Lists every field of the response: a new field of the quote is not published by accident. */
  static fromDomainToDto(quote: Quote): QuoteView {
    const { companyId, status, lines, yearlyTotalCents, createdAt, updatedAt } = quote.getProps();
    return { id: quote.id, companyId, status, lines, yearlyTotalCents, createdAt, updatedAt };
  }
}
