import { Controller, Get } from '@nestjs/common';

import { CpqQueries } from 'src/cpq/domain/ports/cpq-queries.port';

/** The signed contracts. A read without business logic: no use case. */
@Controller('cpq/contracts')
export class HttpListContractsController {
  constructor(private readonly cpqQueries: CpqQueries) {}

  @Get()
  list() {
    return this.cpqQueries.listContracts();
  }
}
