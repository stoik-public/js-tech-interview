import { ConflictError } from 'src/core/domain/errors';
import type { Company } from 'src/cpq/domain/company/company';
import type { QuoteRepository } from 'src/cpq/domain/ports/quote-repository.port';

import { aCompany, aDraftQuote, NOW } from '../builders';

type Harness = {
  repository: QuoteRepository;
  /** Makes the company exist where the adapter needs it (a foreign key, for the database). */
  givenCompany: (company: Company) => Promise<void>;
};

/** What every QuoteRepository adapter promises. */
export function describeQuoteRepository(name: string, harness: () => Promise<Harness>) {
  describe(`QuoteRepository: ${name}`, () => {
    let repository: QuoteRepository;
    let company: Company;

    beforeEach(async () => {
      const given = await harness();
      repository = given.repository;
      company = aCompany();
      await given.givenCompany(company);
    });

    it('saves a draft quote with its lines and finds it again', async () => {
      const quote = aDraftQuote(company);

      await repository.save(quote);

      expect((await repository.findById(quote.id))?.getProps()).toEqual(quote.getProps());
    });

    it('replaces the lines of a draft quote', async () => {
      const quote = aDraftQuote(company);
      await repository.save(quote);
      quote.changeLines([{ product: 'human_security', quantity: 10 }], NOW);

      await repository.save(quote);

      expect((await repository.findById(quote.id))?.getProps()).toEqual(quote.getProps());
    });

    it('saves a quote without any line', async () => {
      const quote = aDraftQuote(company);
      await repository.save(quote);
      quote.changeLines([], NOW);

      await repository.save(quote);

      expect((await repository.findById(quote.id))?.getProps().lines).toEqual([]);
    });

    it('answers null for an unknown quote', async () => {
      expect(await repository.findById('00000000-0000-4000-8000-000000000000')).toBeNull();
    });

    it('never overwrites a signed quote, even with a copy read while it was a draft', async () => {
      const quote = aDraftQuote(company);
      await repository.save(quote);
      const stale = await repository.findById(quote.id);
      if (!stale) throw new Error('The quote was saved');
      quote.sign(NOW);
      await repository.save(quote);

      stale.changeLines([{ product: 'mdr', quantity: 1 }], NOW);

      await expect(repository.save(stale)).rejects.toThrow(ConflictError);
      expect((await repository.findById(quote.id))?.getProps()).toEqual(quote.getProps());
    });
  });
}
