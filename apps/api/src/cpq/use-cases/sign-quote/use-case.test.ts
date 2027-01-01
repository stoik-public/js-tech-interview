import { ConflictError } from 'src/core/domain/errors';
import { CpqFixture } from 'src/cpq/tests/fixtures/cpq.fixture';

describe('SignQuoteUseCase', () => {
  let fixture: CpqFixture;

  beforeEach(() => {
    fixture = new CpqFixture();
  });

  it('signs the quote and creates a 12-month contract with its lines and prices', async () => {
    const quoteId = await fixture.givenADraftQuote();

    const contract = await fixture.signQuote.execute({ quoteId });

    const quote = fixture.quote(quoteId);
    expect(quote.status).toBe('signed');
    expect(fixture.contracts.snapshots.get(contract.id)).toEqual({
      quoteId,
      companyId: quote.companyId,
      startDate: new Date('2026-03-15T00:00:00Z'),
      endDate: new Date('2027-03-15T00:00:00Z'),
      lines: quote.lines,
      yearlyTotalCents: 860_000,
    });
  });

  it('refuses to sign a quote without any line', async () => {
    const quoteId = await fixture.givenAnEmptyQuote();

    await expect(fixture.signQuote.execute({ quoteId })).rejects.toMatchObject({
      code: 'cpq.quote.empty',
    });
    expect(fixture.quote(quoteId).status).toBe('draft');
  });

  it('fails on an unknown quote', async () => {
    await expect(fixture.signQuote.execute({ quoteId: 'unknown' })).rejects.toMatchObject({
      code: 'cpq.quote.notFound',
    });
  });

  it('signs a quote only once', async () => {
    const quoteId = await fixture.givenADraftQuote();
    await fixture.signQuote.execute({ quoteId });

    await expect(fixture.signQuote.execute({ quoteId })).rejects.toThrow(ConflictError);
    expect(fixture.contracts.snapshots.size).toBe(1);
  });
});
