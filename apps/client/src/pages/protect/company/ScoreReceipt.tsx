import { usePublishReport } from '../../../lib/server-state';
import type { Report } from '../../../lib/types';
import { ErrorAlert } from '../../../ui/Alert';
import { Button } from '../../../ui/Button';
import { ConfirmedAction } from '../../../ui/ConfirmedAction';
import { Loader } from '../../../ui/Loader';
import { useToast } from '../../../ui/Toast';
import { Tooltip } from '../../../ui/Tooltip';
import { LevelBadge, ScoreLines } from '../score';
import type { ReportSession } from './useLiveReport';

type Props = { report: Report; session: ReportSession; onPublished: () => void };

/** The score computed by the API, line by line, and the publication of the report. */
export function ScoreReceipt({ report, session, onPublished }: Props) {
  const { isUpdating, error, blockedReason } = session;
  const stale = isUpdating || error;

  return (
    <aside aria-label="Score" className="border-gray-2 rounded-md border bg-white shadow-md">
      <div className="relative px-5 py-4">
        {isUpdating && <Loader className="absolute top-4 right-5 size-4" />}
        <dl
          aria-live="polite"
          className={`grid grid-cols-2 gap-4 transition-opacity ${stale ? 'opacity-40' : ''}`}
        >
          <div>
            <dt className="text-gray-7">Security score</dt>
            <dd className="mt-1 text-[34px] leading-[1.2] font-medium tabular-nums">
              {report.score}
            </dd>
          </div>
          <div>
            <dt className="text-gray-7">Security level</dt>
            {/* As tall as the score, so the badge sits on its line. */}
            <dd className="mt-1 flex h-[1.2em] items-center text-[34px]">
              <LevelBadge level={report.level} />
            </dd>
          </div>
        </dl>
      </div>

      <div
        className={`border-gray-2 border-t px-5 py-4 transition-opacity ${stale ? 'opacity-40' : ''}`}
      >
        <ScoreLines breakdown={report.scoreBreakdown} score={report.score} />
      </div>

      <div className="border-gray-2 space-y-3 border-t px-5 py-4">
        <ErrorAlert error={error} />
        <Publication report={report} blockedReason={blockedReason} onPublished={onPublished} />
        <p className="text-gray-7 text-sm">
          Publishing sends this report to the client and freezes it. It can't be changed afterwards.
        </p>
      </div>
    </aside>
  );
}

function Publication({
  report,
  blockedReason,
  onPublished,
}: {
  report: Report;
  blockedReason: string | null;
  onPublished: () => void;
}) {
  const publish = usePublishReport();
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
            Publish report
          </Button>
        </Tooltip>
      )}
      title="Publish this report?"
      confirmLabel="Publish report"
      onConfirm={() => publish.mutateAsync(report.id)}
      onSuccess={() => {
        toast('Report published');
        onPublished();
      }}
    >
      <p className="text-gray-7 mt-2">
        The report is sent to the client with a score of {report.score} ({report.level}). It can no
        longer be changed.
      </p>
    </ConfirmedAction>
  );
}
