import { useNavigate } from 'react-router';

import { formatMoney } from '../../../lib/format';
import { useSignCpqQuote } from '../../../lib/server-state';
import type { CpqQuote } from '../../../lib/types';
import { ErrorAlert } from '../../../ui/Alert';
import { Button } from '../../../ui/Button';
import { ConfirmedAction } from '../../../ui/ConfirmedAction';
import { Loader } from '../../../ui/Loader';
import { useToast } from '../../../ui/Toast';
import { Tooltip } from '../../../ui/Tooltip';
import { formatQuantity, PRODUCT_LABELS } from '../products';
import type { QuoteSession } from './useLiveQuote';

type Props = { quote: CpqQuote; session: QuoteSession };

/** The price computed by the API, line by line, and the signature of the quote. */
export function QuoteSummary({ quote, session }: Props) {
  const { isUpdating, isStale, error, blockedReason } = session;
  const fade = `transition-opacity ${isStale ? 'opacity-40' : ''}`;

  return (
    <aside aria-label="Total" className="border-gray-2 rounded-md border bg-white shadow-md">
      <div className="px-5 py-4">
        <div className="text-gray-7 flex items-center justify-between">
          <span>Total per year</span>
          {isUpdating && <Loader className="size-4" />}
        </div>
        <p
          aria-live="polite"
          className={`mt-1 text-[34px] leading-[1.2] font-medium tabular-nums ${fade}`}
        >
          {formatMoney(quote.yearlyTotalCents)}
        </p>
      </div>

      <div className={`border-gray-2 border-t px-5 py-4 ${fade}`}>
        {quote.lines.length === 0 ? (
          <p className="text-gray-6">No products yet.</p>
        ) : (
          <dl className="space-y-2">
            {quote.lines.map(({ product, quantity, unitPriceCents, listPriceCents }) => (
              <div key={product} className="flex justify-between gap-4">
                <dt>
                  {PRODUCT_LABELS[product]}
                  <span className="text-gray-6 block text-xs">
                    {formatQuantity(product, quantity)} at {formatMoney(unitPriceCents)}
                  </span>
                </dt>
                <dd className="tabular-nums">{formatMoney(listPriceCents)}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      <div className="border-gray-2 space-y-3 border-t px-5 py-4">
        <ErrorAlert error={error} />
        <Signature quote={quote} blockedReason={blockedReason} />
      </div>
    </aside>
  );
}

function Signature({ quote, blockedReason }: { quote: CpqQuote; blockedReason: string | null }) {
  const sign = useSignCpqQuote();
  const navigate = useNavigate();
  const toast = useToast();

  return (
    <ConfirmedAction
      trigger={(ask) => (
        <Tooltip content={blockedReason}>
          <Button
            className="w-full"
            aria-disabled={blockedReason !== null}
            onClick={() => blockedReason === null && ask()}
          >
            Sign quote
          </Button>
        </Tooltip>
      )}
      title="Sign this quote?"
      confirmLabel="Sign quote"
      onConfirm={() => sign.mutateAsync(quote.id)}
      onSuccess={(contract) => {
        toast('Quote signed');
        navigate(`/cpq/contracts/${contract.id}`, { replace: true });
      }}
    >
      <p className="text-gray-7 mt-2">
        The contract starts today for 12 months, at {formatMoney(quote.yearlyTotalCents)} per year.
        The quote can no longer be changed.
      </p>
    </ConfirmedAction>
  );
}
