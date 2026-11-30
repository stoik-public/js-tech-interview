import { Injectable } from '@nestjs/common';

import { BusinessRuleError } from 'src/core/domain/errors';
import {
  type SecurityScore,
  ScoreCalculator,
} from 'src/protect/domain/ports/score-calculator.port';
import { ReportError } from 'src/protect/domain/report/error';
import type { SecurityLevel, SecuritySignals } from 'src/protect/domain/report/security-signals';
import { levelOfBreakdown, scoreSignals } from 'src/scoring/public-api';

/** Scores reports with the scoring context, in the same process. */
@Injectable()
export class InProcessScoreCalculator implements ScoreCalculator {
  async score(signals: SecuritySignals): Promise<SecurityScore> {
    return scoreSignals(signals);
  }

  async levelOf(breakdown: SecurityScore['breakdown']): Promise<SecurityLevel> {
    const { totalPenalty } = breakdown;
    if (typeof totalPenalty !== 'number') {
      throw new BusinessRuleError(
        ReportError.UnreadableBreakdown,
        'The breakdown has no total penalty',
      );
    }
    return levelOfBreakdown({ totalPenalty });
  }
}
