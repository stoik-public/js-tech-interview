import { CpqFixture } from 'src/cpq/tests/fixtures/cpq.fixture';

describe('CreateQuoteUseCase', () => {
  it('opens an empty draft quote for a new company', async () => {
    const fixture = new CpqFixture();

    const quote = await fixture.createQuote.execute({ companyName: 'Acme Logistics' });

    const { companyId } = fixture.quote(quote.id);
    expect(fixture.companies.snapshots.get(companyId)?.name).toBe('Acme Logistics');
    expect(fixture.quote(quote.id)).toMatchObject({
      status: 'draft',
      lines: [],
      yearlyTotalCents: 0,
    });
  });
});
