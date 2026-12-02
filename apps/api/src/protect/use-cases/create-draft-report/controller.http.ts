import { Controller, Param, Post } from '@nestjs/common';

import { ReportMapper } from 'src/protect/infra/mappers/report.mapper';
import {
  type CreateDraftReportCommand,
  CreateDraftReportUseCase,
} from 'src/protect/use-cases/create-draft-report/use-case';

@Controller('protect/companies')
export class HttpCreateDraftReportController {
  constructor(private readonly useCase: CreateDraftReportUseCase) {}

  @Post(':companyId/draft-report')
  async create(@Param('companyId') companyId: string) {
    const command = { companyId } satisfies CreateDraftReportCommand;
    return ReportMapper.fromDomainToDto(await this.useCase.execute(command));
  }
}
