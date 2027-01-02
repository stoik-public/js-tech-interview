import { BusinessRuleError, ConflictError } from 'src/core/domain/errors';
import { CpqFixture } from 'src/cpq/tests/fixtures/cpq.fixture';

describe('UpdateQuoteUseCase', () => {
  let fixture: CpqFixture;

  beforeEach(() => {
    fixture = new CpqFixture();
  });

  it('replaces the lines and prices them, in the order of the price book', async () => {
    const quoteId = await fixture.givenAnEmptyQuote();
    fixture.clock.current = new Date('2026-03-16T09:00:00Z');

    await fixture.updateQuote.execute({
      quoteId,
      lines: [
        { product: 'email_security', quantity: 120 },
        { product: 'mdr', quantity: 80 },
      ],
    });

    expect(fixture.quote(quoteId)).toMatchObject({
      lines: [
        { product: 'mdr', quantity: 80, unitPriceCents: 7_000, listPriceCents: 560_000 },
        {
          product: 'email_security',
          quantity: 120,
          unitPriceCents: 2_500,
          listPriceCents: 300_000,
        },
      ],
      yearlyTotalCents: 860_000,
      updatedAt: new Date('2026-03-16T09:00:00Z'),
    });
  });

  it('changes nothing when a line cannot be priced', async () => {
    const quoteId = await fixture.givenADraftQuote();
    const before = fixture.quote(quoteId);

    await expect(
      fixture.updateQuote.execute({ quoteId, lines: [{ product: 'mdr', quantity: 1_001 }] }),
    ).rejects.toThrow(BusinessRuleError);

    expect(fixture.quote(quoteId)).toEqual(before);
  });

  it('refuses a product listed twice', async () => {
    const quoteId = await fixture.givenAnEmptyQuote();
    const line = { product: 'mdr' as const, quantity: 10 };

    await expect(
      fixture.updateQuote.execute({ quoteId, lines: [line, line] }),
    ).rejects.toMatchObject({ code: 'cpq.quote.duplicateProduct' });
  });

  it('fails on an unknown quote', async () => {
    await expect(
      fixture.updateQuote.execute({ quoteId: 'unknown', lines: [] }),
    ).rejects.toMatchObject({ code: 'cpq.quote.notFound' });
  });

  it('refuses to change a signed quote', async () => {
    const quoteId = await fixture.givenADraftQuote();
    await fixture.signQuote.execute({ quoteId });

    await expect(fixture.updateQuote.execute({ quoteId, lines: [] })).rejects.toThrow(
      ConflictError,
    );
  });
});
