import { IconLifebuoy } from '@tabler/icons-react';

import { useRunRecoveryPlan } from '../../lib/server-state';
import type { RecoveryPlanResult } from '../../lib/types';
import { Button } from '../../ui/Button';
import { ConfirmedAction } from '../../ui/ConfirmedAction';
import { useToast } from '../../ui/Toast';

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

const summary = ({ reports, changedLevels }: RecoveryPlanResult) =>
  `${plural(reports, 'report')} recomputed, ${plural(changedLevels, 'level')} changed`;

/** The disaster recovery plan: recomputes the security level of every report from its breakdown. */
export function RecoveryPlanAction() {
  const run = useRunRecoveryPlan();
  const toast = useToast();

  return (
    <ConfirmedAction
      trigger={(ask) => (
        <Button variant="default" size="xs" onClick={ask}>
          <IconLifebuoy aria-hidden size={16} stroke={1.5} />
          Disaster recovery plan
        </Button>
      )}
      title="Run the disaster recovery plan?"
      confirmLabel="Recompute levels"
      onConfirm={() => run.mutateAsync()}
      onSuccess={(result) => toast(summary(result))}
    >
      <p className="text-gray-7 mt-2">
        The security level of every report, published ones included, is recomputed from its score
        breakdown and the scoring rules. A level that differs is replaced.
      </p>
    </ConfirmedAction>
  );
}
