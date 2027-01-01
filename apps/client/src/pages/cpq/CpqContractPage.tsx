import { IconBriefcase } from '@tabler/icons-react';
import { useParams } from 'react-router';

import { Page } from '../../layout/Page';
import { PageHeader } from '../../layout/PageHeader';
import { formatDate, formatMoney } from '../../lib/format';
import { useCpqContract } from '../../lib/server-state';
import type { CpqContractDetail } from '../../lib/types';
import { ErrorAlert } from '../../ui/Alert';
import { Skeleton } from '../../ui/Skeleton';
import { Table, Td, Th, Tr } from '../../ui/Table';
import { formatQuantity, PRODUCT_LABELS } from './products';

/** What a company signed, as a read-only record. */
export function CpqContractPage() {
  const { contractId = '' } = useParams();
  const contract = useCpqContract(contractId);

  return (
    <>
      <PageHeader
        icon={IconBriefcase}
        breadcrumbs={[
          { label: 'Contracts', to: '/cpq/contracts' },
          { label: contract.data?.company.name ?? 'Contract' },
        ]}
      />
      <Page width="narrow">
        <ErrorAlert error={contract.error} />
        {contract.isPending && <ContractSkeleton />}
        {contract.data && <ContractRecord contract={contract.data} />}
      </Page>
    </>
  );
}

function ContractRecord({ contract }: { contract: CpqContractDetail }) {
  return (
    <>
      <h1 className="text-[22px] leading-[1.4] font-medium">{contract.company.name}</h1>
      <p className="text-gray-7 mt-1">Signed on {formatDate(contract.startDate)}</p>

      <dl className="mt-6 grid gap-3 sm:grid-cols-3">
        <Figure label="Total per year" value={formatMoney(contract.yearlyTotalCents)} />
        <Figure label="Start" value={formatDate(contract.startDate)} />
        <Figure label="End" value={formatDate(contract.endDate)} />
      </dl>

      <h2 className="mt-8 mb-3 text-base font-medium">Products</h2>
      <Table>
        <thead>
          <tr>
            <Th>Product</Th>
            <Th align="right">Quantity</Th>
            <Th align="right">Unit price</Th>
            <Th align="right">List price per year</Th>
          </tr>
        </thead>
        <tbody>
          {contract.lines.map(({ product, quantity, unitPriceCents, listPriceCents }) => (
            <Tr key={product}>
              <Td>{PRODUCT_LABELS[product]}</Td>
              <Td align="right">{formatQuantity(product, quantity)}</Td>
              <Td align="right">{formatMoney(unitPriceCents)}</Td>
              <Td align="right">{formatMoney(listPriceCents)}</Td>
            </Tr>
          ))}
        </tbody>
      </Table>
    </>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gray-0 rounded-md px-4 py-3">
      <dt className="text-gray-7 text-xs">{label}</dt>
      <dd className="mt-0.5 text-lg font-medium tabular-nums">{value}</dd>
    </div>
  );
}

function ContractSkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="mb-2 h-7 w-64" />
      <Skeleton className="mb-6 h-4 w-40" />
      <div className="grid gap-3 sm:grid-cols-3">
        <Skeleton className="h-[62px] rounded-md" />
        <Skeleton className="h-[62px] rounded-md" />
        <Skeleton className="h-[62px] rounded-md" />
      </div>
      <Skeleton className="mt-8 mb-3 h-5 w-24" />
      <Skeleton className="h-[137px] rounded-md" />
    </div>
  );
}
