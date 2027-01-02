import { StubClock } from 'src/core/infra/adapters/clock.stub';
import { NoopUnitOfWork } from 'src/core/infra/adapters/unit-of-work.noop';
import { InMemoryCompanyRepository } from 'src/cpq/infra/adapters/company-repository.in-memory';
import { InMemoryContractRepository } from 'src/cpq/infra/adapters/contract-repository.in-memory';
import { InMemoryQuoteRepository } from 'src/cpq/infra/adapters/quote-repository.in-memory';
import { CreateQuoteUseCase } from 'src/cpq/use-cases/create-quote/use-case';
import { SignQuoteUseCase } from 'src/cpq/use-cases/sign-quote/use-case';
import { UpdateQuoteUseCase } from 'src/cpq/use-cases/update-quote/use-case';

import { ACME_LINES, NOW } from '../builders';

/** The CPQ use cases wired to in-memory adapters. */
export class CpqFixture {
  readonly clock = new StubClock(NOW);
  readonly companies = new InMemoryCompanyRepository();
  readonly quotes = new InMemoryQuoteRepository();
  readonly contracts = new InMemoryContractRepository();
  private readonly unitOfWork = new NoopUnitOfWork();

  readonly createQuote = new CreateQuoteUseCase(
    this.companies,
    this.quotes,
    this.unitOfWork,
    this.clock,
  );
  readonly updateQuote = new UpdateQuoteUseCase(this.quotes, this.unitOfWork, this.clock);
  readonly signQuote = new SignQuoteUseCase(
    this.quotes,
    this.contracts,
    this.unitOfWork,
    this.clock,
  );

  /** Opens a draft quote with no line and returns its id. */
  async givenAnEmptyQuote() {
    return (await this.createQuote.execute({ companyName: 'Acme Logistics' })).id;
  }

  /** Opens a draft quote with the lines of Acme and returns its id. */
  async givenADraftQuote() {
    const quoteId = await this.givenAnEmptyQuote();
    await this.updateQuote.execute({ quoteId, lines: ACME_LINES });
    return quoteId;
  }

  quote(quoteId: string) {
    const props = this.quotes.snapshots.get(quoteId);
    if (!props) throw new Error(`No quote ${quoteId}`);
    return props;
  }
}
