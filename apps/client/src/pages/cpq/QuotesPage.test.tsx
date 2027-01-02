import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes, useParams } from 'react-router';
import { expect, it } from 'vitest';

import { cpqQuote } from '../../test/cpq-fixtures';
import { fakeApi, ok } from '../../test/fake-api';
import { createQueryClient, pageWrapper } from '../../test/providers';
import { QuotesPage } from './QuotesPage';

function QuoteMarker() {
  return <p>Quote page {useParams().quoteId}</p>;
}

function renderQuotesPage() {
  render(
    <Routes>
      <Route path="/cpq/quotes" element={<QuotesPage />} />
      <Route path="/cpq/quotes/:quoteId" element={<QuoteMarker />} />
    </Routes>,
    { wrapper: pageWrapper(createQueryClient(), '/cpq/quotes') },
  );
  return userEvent.setup();
}

it('lists the draft quotes with their products and total', async () => {
  fakeApi({ 'GET /cpq/quotes': () => ok([cpqQuote()]) });

  renderQuotesPage();

  const row = (await screen.findByRole('link', { name: 'Acme' })).closest('tr');
  if (!row) throw new Error('The quote is in a row');
  expect(within(row).getByText('MDR')).toBeDefined();
  expect(within(row).getByText('€5,600.00')).toBeDefined();
});

it('creates a quote from a company name, then opens it', async () => {
  const api = fakeApi({
    'GET /cpq/quotes': () => ok([]),
    'POST /cpq/quotes': () => ok(cpqQuote({ id: 'quote-2', lines: [] })),
  });
  const user = renderQuotesPage();
  await screen.findByText('No quotes yet.');

  await user.click(screen.getAllByRole('button', { name: 'New quote' })[0]);
  const dialog = screen.getByRole('dialog', { name: 'New quote' });
  await user.click(within(dialog).getByRole('button', { name: 'Create quote' }));
  expect(within(dialog).getByText('Enter the company name.')).toBeDefined();
  expect(document.activeElement).toBe(within(dialog).getByLabelText('Company name'));
  await user.type(within(dialog).getByLabelText('Company name'), ' Acme ');
  await user.click(within(dialog).getByRole('button', { name: 'Create quote' }));

  expect(await screen.findByText('Quote page quote-2')).toBeDefined();
  expect(api.callsTo('POST /cpq/quotes')[0]?.body).toEqual({ companyName: 'Acme' });
});
