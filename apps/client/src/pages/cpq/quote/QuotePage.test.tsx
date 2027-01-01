import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';

import { queryKeys } from '../../../lib/server-state';
import { cpqContract, cpqQuote, priceBook } from '../../../test/cpq-fixtures';
import { failure, fakeApi, ok, type Reply } from '../../../test/fake-api';
import { createQueryClient, pageWrapper } from '../../../test/providers';
import { CpqContractPage } from '../CpqContractPage';
import { QuotePage } from './QuotePage';

const PUT = 'PUT /cpq/quotes/quote-1';
const SIGN = 'POST /cpq/quotes/quote-1/sign';

function renderQuotePage() {
  const queryClient = createQueryClient();
  render(
    <Routes>
      <Route path="/cpq/quotes/:quoteId" element={<QuotePage />} />
      <Route path="/cpq/contracts/:contractId" element={<CpqContractPage />} />
    </Routes>,
    { wrapper: pageWrapper(queryClient, '/cpq/quotes/quote-1') },
  );
  return { queryClient, user: userEvent.setup() };
}

const reads = {
  'GET /cpq/price-book': () => ok(priceBook()),
  'GET /cpq/quotes/quote-1': () => ok(cpqQuote()),
  'GET /cpq/contracts/contract-1': () => ok(cpqContract()),
};

const total = () => screen.getByRole('complementary', { name: 'Total' });
const signButton = () => within(total()).getByRole('button', { name: 'Sign quote' });
const isBlocked = () => signButton().getAttribute('aria-disabled') === 'true';

describe('a draft quote', () => {
  it('shows its quantities and the prices of the API', async () => {
    fakeApi(reads);

    renderQuotePage();

    expect(await screen.findByDisplayValue('80')).toBe(screen.getByLabelText('MDR'));
    expect(within(total()).getByText('€5,600.00', { selector: 'p' })).toBeDefined();
    expect(within(total()).getByText('80 endpoints at €70.00')).toBeDefined();
  });

  it('saves every line after a change, then shows the new prices', async () => {
    const saved = cpqQuote({
      yearlyTotalCents: 860_000,
      updatedAt: '2026-11-01T10:05:00.000Z',
      lines: [
        ...cpqQuote().lines,
        {
          product: 'email_security',
          quantity: 120,
          tierUpTo: 250,
          unitPriceCents: 2_500,
          listPriceCents: 300_000,
        },
      ],
    });
    const api = fakeApi({ ...reads, [PUT]: () => ok(saved) });
    const { user } = renderQuotePage();
    await screen.findByDisplayValue('80');

    await user.type(screen.getByLabelText('Email Security'), '120');

    expect(await within(total()).findByText('€8,600.00', { selector: 'p' })).toBeDefined();
    expect(api.callsTo(PUT).at(-1)?.body).toEqual({
      lines: [
        { product: 'mdr', quantity: 80 },
        { product: 'email_security', quantity: 120 },
      ],
    });
  });

  it('leaves out a product whose quantity is emptied, and cannot be signed without any', async () => {
    const api = fakeApi({
      ...reads,
      [PUT]: () => ok(cpqQuote({ lines: [], yearlyTotalCents: 0 })),
    });
    const { user } = renderQuotePage();

    await user.clear(await screen.findByDisplayValue('80'));

    expect(await screen.findByText('No products yet.')).toBeDefined();
    expect(api.callsTo(PUT).at(-1)?.body).toEqual({ lines: [] });
    expect(signButton().getAttribute('aria-description')).toBe('Add a product first');
  });

  it.each([
    ['251', 'Enter 250 or less'],
    ['0', 'Enter a whole number, 1 or more'],
    ['1.5', 'Enter a whole number, 1 or more'],
  ])('does not save a quantity of %s, and says why once the field is left', async (value, why) => {
    const api = fakeApi(reads);
    const { user } = renderQuotePage();
    await screen.findByDisplayValue('80');

    // Pasted: typed digit by digit, its first digits are a quantity that can be saved.
    await user.click(screen.getByLabelText('Human Security'));
    await user.paste(value);
    expect(screen.queryByText(why)).toBeNull();
    await user.tab();

    expect(screen.getByText(why)).toBeDefined();
    expect(isBlocked()).toBe(true);
    expect(api.callsTo(PUT)).toHaveLength(0);
  });

  it('keeps the quantity and says why when the API refuses it', async () => {
    fakeApi({ ...reads, [PUT]: () => failure(422, 'Not sold') });
    const { user } = renderQuotePage();
    await screen.findByDisplayValue('80');

    await user.type(screen.getByLabelText('Human Security'), '7');

    expect((await screen.findByRole('alert')).textContent).toContain('Not sold');
    expect(screen.getByLabelText<HTMLInputElement>('Human Security').value).toBe('7');
    expect(isBlocked()).toBe(true);
  });

  it('applies only the response to the latest change', async () => {
    const replies: ((reply: Reply) => void)[] = [];
    fakeApi({ ...reads, [PUT]: () => new Promise<Reply>((done) => replies.push(done)) });
    const { user } = renderQuotePage();
    await screen.findByDisplayValue('80');

    await user.type(screen.getByLabelText('Human Security'), '1');
    await waitFor(() => expect(replies).toHaveLength(1));
    await user.type(screen.getByLabelText('Human Security'), '0');
    await waitFor(() => expect(replies).toHaveLength(2));
    replies[1]?.(ok(cpqQuote({ yearlyTotalCents: 222 })));
    replies[0]?.(ok(cpqQuote({ yearlyTotalCents: 111 })));

    expect(await within(total()).findByText('€2.22', { selector: 'p' })).toBeDefined();
    expect(within(total()).queryByText('€1.11')).toBeNull();
  });

  it('is signed after confirmation, which opens the contract and forgets the draft', async () => {
    const api = fakeApi({ ...reads, [SIGN]: () => ok(cpqContract()) });
    const { queryClient, user } = renderQuotePage();
    await screen.findByDisplayValue('80');

    await user.click(signButton());
    const dialog = screen.getByRole('dialog', { name: 'Sign this quote?' });
    expect(api.callsTo(SIGN)).toHaveLength(0);
    await user.click(within(dialog).getByRole('button', { name: 'Sign quote' }));

    expect(await screen.findByText('Signed on 6 Nov 2026')).toBeDefined();
    expect(await screen.findByText('Quote signed')).toBeDefined();
    expect(queryClient.getQueryData(queryKeys.cpqQuote('quote-1'))).toBeUndefined();
  });
});

it('shows a signed quote as its contract', async () => {
  fakeApi({
    ...reads,
    'GET /cpq/quotes/quote-1': () => ok(cpqQuote({ status: 'signed', contractId: 'contract-1' })),
  });

  renderQuotePage();

  expect(await screen.findByText('Signed on 6 Nov 2026')).toBeDefined();
});

it('says why the price book is missing', async () => {
  fakeApi({ ...reads, 'GET /cpq/price-book': () => failure(400, 'No price book') });

  renderQuotePage();

  expect((await screen.findByRole('alert')).textContent).toContain('No price book');
});
