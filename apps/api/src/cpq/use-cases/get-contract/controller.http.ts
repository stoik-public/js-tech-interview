import { Controller, Get, Param } from '@nestjs/common';

import { CpqQueries } from 'src/cpq/domain/ports/cpq-queries.port';

/** The contract page: the contract and its company. A read without business logic: no use case. */
@Controller('cpq/contracts')
export class HttpGetContractController {
  constructor(private readonly cpqQueries: CpqQueries) {}

  @Get(':contractId')
  get(@Param('contractId') contractId: string) {
    return this.cpqQueries.getContract(contractId);
  }
}
