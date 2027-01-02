import { IconFileInvoice } from '@tabler/icons-react';
import { Navigate, useParams } from 'react-router';

import { Page } from '../../../layout/Page';
import { PageHeader } from '../../../layout/PageHeader';
import { useCpqQuote, usePriceBook } from '../../../lib/server-state';
import type { CpqQuote, PriceBook } from '../../../lib/types';
import { ErrorAlert } from '../../../ui/Alert';
import { Badge } from '../../../ui/Badge';
import { Skeleton } from '../../../ui/Skeleton';
import { ProductsForm } from './ProductsForm';
import { QuoteSummary } from './QuoteSummary';
import { useLiveQuote } from './useLiveQuote';

export function QuotePage() {
  const { quoteId = '' } = useParams();
  const quote = useCpqQuote(quoteId);
  const priceBook = usePriceBook();

  // A signed quote is shown as its contract, so a quote shown here is a draft.
  if (quote.data?.contractId) {
    return <Navigate to={`/cpq/contracts/${quote.data.contractId}`} replace />;
  }

  return (
    <>
      <PageHeader
        icon={IconFileInvoice}
        breadcrumbs={[
          { label: 'Quotes', to: '/cpq/quotes' },
          { label: quote.data?.company.name ?? 'Quote' },
        ]}
        status={quote.data && <Badge tone="blue">Draft</Badge>}
      />
      <Page width="wide">
        <ErrorAlert error={quote.error ?? priceBook.error} />
        {(quote.isPending || priceBook.isPending) && <QuoteSkeleton />}
        {quote.data && (
          <h1 className="mb-6 text-[22px] leading-[1.4] font-medium">{quote.data.company.name}</h1>
        )}
        {quote.data && priceBook.data && (
          // Remount when the quote changes so the form starts from the saved quantities.
          <QuoteWorkspace key={quote.data.id} quote={quote.data} priceBook={priceBook.data} />
        )}
      </Page>
    </>
  );
}

function QuoteWorkspace({ quote, priceBook }: { quote: CpqQuote; priceBook: PriceBook }) {
  const session = useLiveQuote(quote, priceBook);

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
      <ProductsForm quote={quote} priceBook={priceBook} session={session} />
      <div className="lg:sticky lg:top-[66px]">
        <QuoteSummary quote={quote} session={session} />
      </div>
    </div>
  );
}

function QuoteSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="mb-6 h-7 w-64" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Skeleton className="h-[420px] rounded-md" />
        <Skeleton className="h-[280px] rounded-md" />
      </div>
    </div>
  );
}
