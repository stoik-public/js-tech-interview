import { Controller, Get } from '@nestjs/common';

import { CpqQueries } from 'src/cpq/domain/ports/cpq-queries.port';

/** The draft quotes. A read without business logic: no use case. */
@Controller('cpq/quotes')
export class HttpListQuotesController {
  constructor(private readonly cpqQueries: CpqQueries) {}

  @Get()
  list() {
    return this.cpqQueries.listDraftQuotes();
  }
}
