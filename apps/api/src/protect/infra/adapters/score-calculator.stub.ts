import { BusinessRuleError } from 'src/core/domain/errors';
import {
  type SecurityScore,
  ScoreCalculator,
} from 'src/protect/domain/ports/score-calculator.port';
import { ReportError } from 'src/protect/domain/report/error';
import type { SecurityLevel, SecuritySignals } from 'src/protect/domain/report/security-signals';

/**
 * Predictable scores for tests: 100, minus 1 point per 2% of clicks, minus 5 points per leaked
 * password and per unhandled alert, never below 0. Weak below 70.
 */
export class StubScoreCalculator implements ScoreCalculator {
  async score(signals: SecuritySignals): Promise<SecurityScore> {
    if (signals.phishingClickRatePct > 100) {
      throw new BusinessRuleError('scoring.signalOutOfRange', 'Out of range');
    }
    const penalty =
      Math.floor(signals.phishingClickRatePct / 2) +
      5 * signals.leakedPasswords +
      5 * signals.unhandledAlerts;
    const score = Math.max(0, 100 - penalty);
    return { score, level: levelOfScore(score), breakdown: { ...signals } };
  }

  /** The stub's breakdown is the signals: it scores them again. */
  async levelOf(breakdown: SecurityScore['breakdown']): Promise<SecurityLevel> {
    const { phishingClickRatePct, leakedPasswords, unhandledAlerts } = breakdown;
    if (
      typeof phishingClickRatePct !== 'number' ||
      typeof leakedPasswords !== 'number' ||
      typeof unhandledAlerts !== 'number'
    ) {
      throw new BusinessRuleError(ReportError.UnreadableBreakdown, 'The breakdown has no signals');
    }
    return (await this.score({ phishingClickRatePct, leakedPasswords, unhandledAlerts })).level;
  }
}

const levelOfScore = (score: number): SecurityLevel => (score < 70 ? 'Weak' : 'Good');
