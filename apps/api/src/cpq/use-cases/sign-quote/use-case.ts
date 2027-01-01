import { Injectable } from '@nestjs/common';

import { ResourceNotFoundError } from 'src/core/domain/errors';
import { Clock } from 'src/core/domain/ports/clock.port';
import { UnitOfWork } from 'src/core/domain/ports/unit-of-work.port';
import type { Contract } from 'src/cpq/domain/contract/contract';
import { ContractRepository } from 'src/cpq/domain/ports/contract-repository.port';
import { QuoteRepository } from 'src/cpq/domain/ports/quote-repository.port';
import { QuoteError } from 'src/cpq/domain/quote/error';

export type SignQuoteCommand = { quoteId: string };

/** Signs a draft quote, which creates a contract starting today. */
@Injectable()
export class SignQuoteUseCase {
  constructor(
    private readonly quoteRepository: QuoteRepository,
    private readonly contractRepository: ContractRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
  ) {}

  async execute({ quoteId }: SignQuoteCommand): Promise<Contract> {
    const quote = await this.quoteRepository.findById(quoteId);
    if (!quote) {
      throw new ResourceNotFoundError(QuoteError.NotFound, 'Quote not found');
    }
    const contract = quote.sign(this.clock.now());

    await this.unitOfWork.runInTransaction(async () => {
      await this.quoteRepository.save(quote);
      await this.contractRepository.save(contract);
    });
    return contract;
  }
}
