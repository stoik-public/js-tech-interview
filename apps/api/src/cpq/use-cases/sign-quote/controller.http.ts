import { Controller, Param, Post } from '@nestjs/common';

import { ContractMapper } from 'src/cpq/infra/mappers/contract.mapper';
import { type SignQuoteCommand, SignQuoteUseCase } from 'src/cpq/use-cases/sign-quote/use-case';

@Controller('cpq/quotes')
export class HttpSignQuoteController {
  constructor(private readonly useCase: SignQuoteUseCase) {}

  @Post(':quoteId/sign')
  async sign(@Param('quoteId') quoteId: string) {
    const command = { quoteId } satisfies SignQuoteCommand;
    return ContractMapper.fromDomainToDto(await this.useCase.execute(command));
  }
}
