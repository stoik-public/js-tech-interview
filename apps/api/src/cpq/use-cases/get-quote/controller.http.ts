import { Controller, Get, Param } from '@nestjs/common';

import { CpqQueries } from 'src/cpq/domain/ports/cpq-queries.port';

/** The quote page: the quote and its company. A read without business logic: no use case. */
@Controller('cpq/quotes')
export class HttpGetQuoteController {
  constructor(private readonly cpqQueries: CpqQueries) {}

  @Get(':quoteId')
  get(@Param('quoteId') quoteId: string) {
    return this.cpqQueries.getQuote(quoteId);
  }
}
