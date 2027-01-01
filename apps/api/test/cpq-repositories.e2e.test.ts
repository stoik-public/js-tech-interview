import type { INestApplication } from '@nestjs/common';

import { CompanyRepository } from 'src/cpq/domain/ports/company-repository.port';
import { ContractRepository } from 'src/cpq/domain/ports/contract-repository.port';
import { QuoteRepository } from 'src/cpq/domain/ports/quote-repository.port';
import { describeContractRepository } from 'src/cpq/tests/contracts/contract-repository.contract';
import { describeQuoteRepository } from 'src/cpq/tests/contracts/quote-repository.contract';

import { createTestApp } from './helpers';

// The Drizzle adapters keep the promises of the in-memory ones (see src/cpq/tests/contracts).
let app: INestApplication;

beforeAll(async () => {
  ({ app } = await createTestApp());
});
afterAll(() => app.close());

describeQuoteRepository('Drizzle', async () => ({
  repository: app.get(QuoteRepository),
  givenCompany: (company) => app.get(CompanyRepository).save(company),
}));

describeContractRepository('Drizzle', async () => ({
  repository: app.get(ContractRepository),
  givenQuote: async (company, quote) => {
    await app.get(CompanyRepository).save(company);
    await app.get(QuoteRepository).save(quote);
  },
}));
