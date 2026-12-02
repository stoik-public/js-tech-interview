import { Module } from '@nestjs/common';

import { CompanyRepository } from 'src/protect/domain/ports/company-repository.port';
import { ProtectQueries } from 'src/protect/domain/ports/protect-queries.port';
import { ReportRepository } from 'src/protect/domain/ports/report-repository.port';
import { ScoreCalculator } from 'src/protect/domain/ports/score-calculator.port';
import { DrizzleCompanyRepository } from 'src/protect/infra/adapters/company-repository.drizzle';
import { DrizzleProtectQueries } from 'src/protect/infra/adapters/protect-queries.drizzle';
import { DrizzleReportRepository } from 'src/protect/infra/adapters/report-repository.drizzle';
import { InProcessScoreCalculator } from 'src/protect/infra/adapters/score-calculator.in-process';
import { HttpCreateDraftReportController } from 'src/protect/use-cases/create-draft-report/controller.http';
import { CreateDraftReportUseCase } from 'src/protect/use-cases/create-draft-report/use-case';
import { HttpGetCompanyController } from 'src/protect/use-cases/get-company/controller.http';
import { HttpGetDraftReportController } from 'src/protect/use-cases/get-draft-report/controller.http';
import { HttpGetReportController } from 'src/protect/use-cases/get-report/controller.http';
import { HttpListCompaniesController } from 'src/protect/use-cases/list-companies/controller.http';
import { HttpPublishReportController } from 'src/protect/use-cases/publish-report/controller.http';
import { PublishReportUseCase } from 'src/protect/use-cases/publish-report/use-case';
import { HttpRunRecoveryPlanController } from 'src/protect/use-cases/run-recovery-plan/controller.http';
import { RunRecoveryPlanUseCase } from 'src/protect/use-cases/run-recovery-plan/use-case';
import { HttpUpdateSignalsController } from 'src/protect/use-cases/update-signals/controller.http';
import { UpdateSignalsUseCase } from 'src/protect/use-cases/update-signals/use-case';

/** Companies and their monthly security reports, draft then published. */
@Module({
  controllers: [
    HttpListCompaniesController,
    HttpGetCompanyController,
    HttpCreateDraftReportController,
    HttpGetDraftReportController,
    HttpUpdateSignalsController,
    HttpPublishReportController,
    HttpGetReportController,
    HttpRunRecoveryPlanController,
  ],
  providers: [
    { provide: CompanyRepository, useClass: DrizzleCompanyRepository },
    { provide: ReportRepository, useClass: DrizzleReportRepository },
    { provide: ProtectQueries, useClass: DrizzleProtectQueries },
    { provide: ScoreCalculator, useClass: InProcessScoreCalculator },
    CreateDraftReportUseCase,
    UpdateSignalsUseCase,
    PublishReportUseCase,
    RunRecoveryPlanUseCase,
  ],
})
export class ProtectModule {}
