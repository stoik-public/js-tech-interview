import { IconBuildingSkyscraper, IconPencil, IconPlus } from '@tabler/icons-react';
import { useParams, useSearchParams } from 'react-router';

import { Page } from '../../../layout/Page';
import { PageHeader } from '../../../layout/PageHeader';
import { useCreateDraftReport, useProtectCompany, useScoreScale } from '../../../lib/server-state';
import type { ReportSummary, ScoreScale } from '../../../lib/types';
import { Alert, ErrorAlert } from '../../../ui/Alert';
import { Button } from '../../../ui/Button';
import { Card } from '../../../ui/Card';
import { EmptyState } from '../../../ui/EmptyState';
import { Skeleton } from '../../../ui/Skeleton';
import { RowLink, Table, Td, Th, Tr } from '../../../ui/Table';
import { useToast } from '../../../ui/Toast';
import { LevelBadge, formatMonth, formatPublishedAt } from '../score';
import { LevelLegend, ScoreHistory } from '../ScoreHistory';
import { DraftReportDrawer } from './DraftReportDrawer';

/**
 * A company: its published reports. Its draft report, if any, is edited in a drawer kept in the URL
 * (`?draft`), so a reload keeps it open and Back closes it.
 */
export function CompanyPage() {
  const { companyId = '' } = useParams();
  const detail = useProtectCompany(companyId);
  const scale = useScoreScale();
  const [params, setParams] = useSearchParams();
  const company = detail.data?.company;
  const hasDraft = detail.data?.hasDraft ?? false;
  const drawerOpen = hasDraft && params.has('draft');

  function openDraft() {
    const next = new URLSearchParams(params);
    next.set('draft', '');
    setParams(next);
  }
  function closeDraft() {
    const next = new URLSearchParams(params);
    next.delete('draft');
    setParams(next, { replace: true });
  }

  return (
    <>
      <PageHeader
        icon={IconBuildingSkyscraper}
        breadcrumbs={[
          { label: 'Companies', to: '/protect/companies' },
          { label: company?.name ?? 'Company' },
        ]}
      >
        {detail.data &&
          (hasDraft ? (
            <Button size="xs" onClick={openDraft}>
              <IconPencil aria-hidden size={16} stroke={1.5} />
              Edit draft report
            </Button>
          ) : (
            <NewDraftReport companyId={companyId} onCreated={openDraft} />
          ))}
      </PageHeader>
      <Page width="wide">
        <ErrorAlert error={detail.error ?? scale.error} />
        {detail.isPending && <CompanySkeleton />}
        {company && <h1 className="mb-6 text-[22px] leading-[1.4] font-medium">{company.name}</h1>}
        {hasDraft && (
          <div className="mb-6">
            <Alert
              action={
                <Button size="xs" variant="light" onClick={openDraft}>
                  Edit
                </Button>
              }
            >
              A draft report is in progress. It is not sent to the client yet.
            </Alert>
          </div>
        )}
        {detail.data && <Reports reports={detail.data.reports} scale={scale.data} />}
      </Page>
      {company && (
        <DraftReportDrawer
          companyId={companyId}
          companyName={company.name}
          open={drawerOpen}
          onClose={closeDraft}
        />
      )}
    </>
  );
}

function NewDraftReport({ companyId, onCreated }: { companyId: string; onCreated: () => void }) {
  const create = useCreateDraftReport();
  const toast = useToast();
  return (
    <Button
      size="xs"
      loading={create.isPending}
      onClick={() =>
        create.mutate(companyId, {
          onSuccess: () => {
            toast('Draft report started');
            onCreated();
          },
        })
      }
    >
      <IconPlus aria-hidden size={16} stroke={1.5} />
      New draft report
    </Button>
  );
}

function Reports({ reports, scale }: { reports: ReportSummary[]; scale?: ScoreScale }) {
  return (
    <section aria-labelledby="published-reports" className="space-y-4">
      <div>
        <h2 id="published-reports" className="text-base font-medium">
          Published reports
        </h2>
        <p className="text-gray-7 text-sm">Sent to the client. They never change.</p>
      </div>
      {reports.length === 0 ? (
        <EmptyState icon={IconBuildingSkyscraper}>No report published yet.</EmptyState>
      ) : (
        <PublishedReports reports={reports} scale={scale} />
      )}
    </section>
  );
}

function PublishedReports({ reports, scale }: { reports: ReportSummary[]; scale?: ScoreScale }) {
  return (
    <div className="space-y-4">
      <Card title="Last 12 reports" actions={scale && <LevelLegend scale={scale} />}>
        <ScoreHistory reports={reports} scale={scale} />
      </Card>
      <Table>
        <thead>
          <tr>
            <Th>Report</Th>
            <Th align="right">Score</Th>
            <Th>Security level</Th>
            <Th>Published</Th>
          </tr>
        </thead>
        <tbody>
          {reports.map((report) => (
            <Tr key={report.id}>
              <Td>
                <RowLink to={`/protect/reports/${report.id}`}>
                  {formatMonth(report.publishedAt)}
                </RowLink>
              </Td>
              <Td align="right">{report.score}</Td>
              <Td>
                <LevelBadge level={report.level} />
              </Td>
              <Td>
                <span className="whitespace-nowrap">{formatPublishedAt(report.publishedAt)}</span>
              </Td>
            </Tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

function CompanySkeleton() {
  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="mb-6 h-7 w-64" />
      <Skeleton className="mb-2 h-5 w-40" />
      <Skeleton className="mb-4 h-4 w-56" />
      <Skeleton className="h-[260px] rounded-md" />
      <Skeleton className="mt-4 h-[200px] rounded-md" />
    </div>
  );
}
