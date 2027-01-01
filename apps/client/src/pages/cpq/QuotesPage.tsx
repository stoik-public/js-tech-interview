import { IconFileInvoice, IconPlus } from '@tabler/icons-react';
import { useState } from 'react';

import { Page } from '../../layout/Page';
import { PageHeader } from '../../layout/PageHeader';
import { formatMoney } from '../../lib/format';
import { useCpqQuotes } from '../../lib/server-state';
import { useListFilters } from '../../lib/use-list-filters';
import { ErrorAlert } from '../../ui/Alert';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/EmptyState';
import { SearchInput } from '../../ui/SearchInput';
import { TableSkeleton } from '../../ui/Skeleton';
import { RowLink, Table, Td, Th, Tr } from '../../ui/Table';
import { NewQuoteDialog } from './NewQuoteDialog';
import { PRODUCT_LABELS } from './products';

/** The quotes that are not signed yet. */
export function QuotesPage() {
  const quotes = useCpqQuotes();
  const { search, setSearch, matches } = useListFilters();
  const [creating, setCreating] = useState(false);

  const visible = quotes.data?.filter((quote) => matches(quote.company.name)) ?? [];
  const newQuoteButton = (
    <Button size="xs" onClick={() => setCreating(true)}>
      <IconPlus aria-hidden size={16} stroke={1.5} />
      New quote
    </Button>
  );

  return (
    <>
      <PageHeader icon={IconFileInvoice} breadcrumbs={[{ label: 'Quotes' }]}>
        {newQuoteButton}
      </PageHeader>
      <Page>
        <div className="mb-4 flex justify-end">
          <SearchInput label="Search quotes" value={search} onChange={setSearch} />
        </div>
        <ErrorAlert error={quotes.error} />
        {quotes.isPending && <TableSkeleton columns={3} />}
        {quotes.data && visible.length > 0 && (
          <Table>
            <thead>
              <tr>
                <Th>Company</Th>
                <Th>Products</Th>
                <Th align="right">Total per year</Th>
              </tr>
            </thead>
            <tbody>
              {visible.map((quote) => (
                <Tr key={quote.id}>
                  <Td>
                    <RowLink to={`/cpq/quotes/${quote.id}`}>{quote.company.name}</RowLink>
                  </Td>
                  <Td>
                    {quote.lines.length === 0 ? (
                      <span className="text-gray-6">No products</span>
                    ) : (
                      quote.lines.map(({ product }) => PRODUCT_LABELS[product]).join(', ')
                    )}
                  </Td>
                  <Td align="right">{formatMoney(quote.yearlyTotalCents)}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
        {quotes.data && visible.length === 0 && (
          <EmptyState icon={IconFileInvoice}>
            {quotes.data.length === 0 ? (
              <>
                <p>No quotes yet.</p>
                <div className="mt-3">{newQuoteButton}</div>
              </>
            ) : (
              'No quote matches your search.'
            )}
          </EmptyState>
        )}
      </Page>
      <NewQuoteDialog open={creating} onClose={() => setCreating(false)} />
    </>
  );
}
