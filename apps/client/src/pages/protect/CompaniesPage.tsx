import { IconBuildingSkyscraper } from '@tabler/icons-react';

import { Page } from '../../layout/Page';
import { PageHeader } from '../../layout/PageHeader';
import { useProtectCompanies } from '../../lib/server-state';
import { useListFilters } from '../../lib/use-list-filters';
import { ErrorAlert } from '../../ui/Alert';
import { Badge } from '../../ui/Badge';
import { EmptyState } from '../../ui/EmptyState';
import { SearchInput } from '../../ui/SearchInput';
import { TableSkeleton } from '../../ui/Skeleton';
import { RowLink, Table, Td, Th, Tr } from '../../ui/Table';
import { RecoveryPlanAction } from './RecoveryPlanAction';
import { LevelBadge, formatMonth } from './score';

/**
 * Every client of Stoïk Protect, with what it received: its last published report. A draft is only
 * flagged, its score shows in the draft editor of the company page.
 */
export function CompaniesPage() {
  const companies = useProtectCompanies();
  const { search, setSearch, matches } = useListFilters();

  const visible = companies.data?.filter((c) => matches(c.name)) ?? [];

  return (
    <>
      <PageHeader icon={IconBuildingSkyscraper} breadcrumbs={[{ label: 'Companies' }]}>
        <RecoveryPlanAction />
      </PageHeader>
      <Page>
        <div className="mb-4 flex justify-end">
          <SearchInput label="Search companies" value={search} onChange={setSearch} />
        </div>
        <ErrorAlert error={companies.error} />
        {companies.isPending && <TableSkeleton columns={5} />}
        {companies.data && visible.length > 0 && (
          <Table>
            <thead>
              <tr>
                <Th rowSpan={2}>Company</Th>
                <Th colSpan={3}>Last published report</Th>
                <Th rowSpan={2}>Draft</Th>
              </tr>
              <tr>
                <Th align="right">Security score</Th>
                <Th>Security level</Th>
                <Th>Month</Th>
              </tr>
            </thead>
            <tbody>
              {visible.map(({ id, name, latestReport, hasDraft }) => (
                <Tr key={id}>
                  <Td>
                    <RowLink to={`/protect/companies/${id}`}>{name}</RowLink>
                  </Td>
                  <Td align="right">{latestReport ? latestReport.score : <None />}</Td>
                  <Td>{latestReport ? <LevelBadge level={latestReport.level} /> : <None />}</Td>
                  <Td>
                    {latestReport ? (
                      <span className="whitespace-nowrap">
                        {formatMonth(latestReport.publishedAt)}
                      </span>
                    ) : (
                      <span className="text-gray-6">Never published</span>
                    )}
                  </Td>
                  <Td>{hasDraft && <Badge tone="blue">In progress</Badge>}</Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
        {companies.data && visible.length === 0 && (
          <EmptyState icon={IconBuildingSkyscraper}>
            {companies.data.length === 0 ? 'No companies yet.' : 'No company matches your search.'}
          </EmptyState>
        )}
      </Page>
    </>
  );
}

function None() {
  return (
    <span className="text-gray-6" aria-label="None">
      —
    </span>
  );
}
