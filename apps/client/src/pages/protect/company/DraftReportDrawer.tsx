import { useDraftReport } from '../../../lib/server-state';
import type { Report } from '../../../lib/types';
import { ErrorAlert } from '../../../ui/Alert';
import { Drawer } from '../../../ui/Drawer';
import { Skeleton } from '../../../ui/Skeleton';
import { ScoreReceipt } from './ScoreReceipt';
import { SignalsForm } from './SignalsForm';
import { useLiveReport } from './useLiveReport';

type Props = { companyId: string; companyName: string; open: boolean; onClose: () => void };

/**
 * The only place a draft report shows: kept apart from the published reports, so its score is never
 * read as the one the client received.
 */
export function DraftReportDrawer({ companyId, companyName, open, onClose }: Props) {
  const draft = useDraftReport(companyId, open);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={`Draft report · ${companyName}`}
      description="Not sent to the client yet. Changes are saved automatically."
    >
      <ErrorAlert error={draft.error} />
      {draft.isPending && <DraftSkeleton />}
      {draft.data && (
        // Remount when the draft changes so the form starts from its saved signals.
        <DraftReportEditor key={draft.data.id} report={draft.data} onPublished={onClose} />
      )}
    </Drawer>
  );
}

function DraftReportEditor({ report, onPublished }: { report: Report; onPublished: () => void }) {
  const session = useLiveReport(report);
  return (
    <div className="space-y-4">
      <SignalsForm session={session} />
      <ScoreReceipt report={report} session={session} onPublished={onPublished} />
    </div>
  );
}

function DraftSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="space-y-4">
      <Skeleton className="h-[300px] rounded-md" />
      <Skeleton className="h-[320px] rounded-md" />
    </div>
  );
}
