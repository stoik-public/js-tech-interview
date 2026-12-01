import { Injectable } from '@nestjs/common';

import { Clock } from 'src/core/domain/ports/clock.port';
import { UnitOfWork } from 'src/core/domain/ports/unit-of-work.port';
import { ReportRepository } from 'src/protect/domain/ports/report-repository.port';
import { ScoreCalculator } from 'src/protect/domain/ports/score-calculator.port';

/** How many reports the disaster recovery plan went through, and how many levels it changed. */
export type RecoveryPlanResult = { reports: number; changedLevels: number };

/**
 * The disaster recovery plan: recomputes the security level of every report, draft or published,
 * from its score breakdown and the scoring rules, and saves the levels that differ.
 */
@Injectable()
export class RunRecoveryPlanUseCase {
  constructor(
    private readonly reportRepository: ReportRepository,
    private readonly scoreCalculator: ScoreCalculator,
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
  ) {}

  async execute(): Promise<RecoveryPlanResult> {
    return this.unitOfWork.runInTransaction(async () => {
      const reports = await this.reportRepository.findAll();
      let changedLevels = 0;
      for (const report of reports) {
        const level = await this.scoreCalculator.levelOf(report.result.breakdown);
        if (!report.recoverLevel(level, this.clock.now())) continue;
        await this.reportRepository.save(report);
        changedLevels += 1;
      }
      return { reports: reports.length, changedLevels };
    });
  }
}
