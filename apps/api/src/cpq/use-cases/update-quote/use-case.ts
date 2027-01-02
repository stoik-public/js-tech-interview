import { Injectable } from '@nestjs/common';

import { ResourceNotFoundError } from 'src/core/domain/errors';
import { Clock } from 'src/core/domain/ports/clock.port';
import { UnitOfWork } from 'src/core/domain/ports/unit-of-work.port';
import { QuoteRepository } from 'src/cpq/domain/ports/quote-repository.port';
import type { ProductQuantity } from 'src/cpq/domain/price-book/list-price';
import { QuoteError } from 'src/cpq/domain/quote/error';
import type { Quote } from 'src/cpq/domain/quote/quote';

export type UpdateQuoteCommand = { quoteId: string; lines: ProductQuantity[] };

/** Replaces the lines of a draft quote, then reprices it. */
@Injectable()
export class UpdateQuoteUseCase {
  constructor(
    private readonly quoteRepository: QuoteRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
  ) {}

  async execute({ quoteId, lines }: UpdateQuoteCommand): Promise<Quote> {
    const quote = await this.quoteRepository.findById(quoteId);
    if (!quote) {
      throw new ResourceNotFoundError(QuoteError.NotFound, 'Quote not found');
    }
    quote.changeLines(lines, this.clock.now());

    await this.unitOfWork.runInTransaction(() => this.quoteRepository.save(quote));
    return quote;
  }
}
