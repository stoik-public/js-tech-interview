import { ConflictError } from 'src/core/domain/errors';
import type { Company } from 'src/cpq/domain/company/company';
import { Contract } from 'src/cpq/domain/contract/contract';
import type { ContractRepository } from 'src/cpq/domain/ports/contract-repository.port';
import type { Quote } from 'src/cpq/domain/quote/quote';

import { aCompany, aDraftQuote, NOW } from '../builders';

type Harness = {
  repository: ContractRepository;
  /** Makes the company and its quote exist where the adapter needs them (foreign keys, for the database). */
  givenQuote: (company: Company, quote: Quote) => Promise<void>;
};

/** What every ContractRepository adapter promises. */
export function describeContractRepository(name: string, harness: () => Promise<Harness>) {
  describe(`ContractRepository: ${name}`, () => {
    it('refuses a second contract for the same quote', async () => {
      const { repository, givenQuote } = await harness();
      const company = aCompany();
      const quote = aDraftQuote(company);
      await givenQuote(company, quote);
      const { lines, yearlyTotalCents } = quote.getProps();
      await repository.save(quote.sign(NOW));
      // What a concurrent request signing the same quote would try to save.
      const second = Contract.start(
        { quoteId: quote.id, companyId: company.id, lines, yearlyTotalCents },
        NOW,
      );

      await expect(repository.save(second)).rejects.toThrow(ConflictError);
    });
  });
}
