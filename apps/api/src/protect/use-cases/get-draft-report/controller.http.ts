import { Controller, Get, Param } from '@nestjs/common';

import { ProtectQueries } from 'src/protect/domain/ports/protect-queries.port';

/** The draft report of a company, with its breakdown. A read without business logic: no use case. */
@Controller('protect/companies')
export class HttpGetDraftReportController {
  constructor(private readonly protectQueries: ProtectQueries) {}

  @Get(':companyId/draft-report')
  get(@Param('companyId') companyId: string) {
    return this.protectQueries.getDraftReport(companyId);
  }
}
