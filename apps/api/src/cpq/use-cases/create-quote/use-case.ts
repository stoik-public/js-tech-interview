import { Injectable } from '@nestjs/common';

import { Clock } from 'src/core/domain/ports/clock.port';
import { UnitOfWork } from 'src/core/domain/ports/unit-of-work.port';
import { Company } from 'src/cpq/domain/company/company';
import { CompanyRepository } from 'src/cpq/domain/ports/company-repository.port';
import { QuoteRepository } from 'src/cpq/domain/ports/quote-repository.port';
import { Quote } from 'src/cpq/domain/quote/quote';

export type CreateQuoteCommand = { companyName: string };

/** Opens an empty draft quote for a new company, saved together. */
@Injectable()
export class CreateQuoteUseCase {
  constructor(
    private readonly companyRepository: CompanyRepository,
    private readonly quoteRepository: QuoteRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
  ) {}

  async execute({ companyName }: CreateQuoteCommand): Promise<Quote> {
    const now = this.clock.now();
    const company = Company.create({ name: companyName }, now);
    const quote = Quote.createDraft({ companyId: company.id }, now);

    await this.unitOfWork.runInTransaction(async () => {
      await this.companyRepository.save(company);
      await this.quoteRepository.save(quote);
    });
    return quote;
  }
}
