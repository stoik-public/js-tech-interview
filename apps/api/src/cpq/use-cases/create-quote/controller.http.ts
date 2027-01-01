import { Body, Controller, Post } from '@nestjs/common';

import { QuoteMapper } from 'src/cpq/infra/mappers/quote.mapper';
import { HttpCreateQuoteBodyDto } from 'src/cpq/use-cases/create-quote/dto.http';
import {
  type CreateQuoteCommand,
  CreateQuoteUseCase,
} from 'src/cpq/use-cases/create-quote/use-case';

@Controller('cpq/quotes')
export class HttpCreateQuoteController {
  constructor(private readonly useCase: CreateQuoteUseCase) {}

  @Post()
  async create(@Body({ schema: HttpCreateQuoteBodyDto }) body: HttpCreateQuoteBodyDto) {
    const command = body satisfies CreateQuoteCommand;
    return QuoteMapper.fromDomainToDto(await this.useCase.execute(command));
  }
}
