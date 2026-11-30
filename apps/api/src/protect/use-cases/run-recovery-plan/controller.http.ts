import { Controller, Post } from '@nestjs/common';

import { RunRecoveryPlanUseCase } from 'src/protect/use-cases/run-recovery-plan/use-case';

@Controller('protect/reports')
export class HttpRunRecoveryPlanController {
  constructor(private readonly useCase: RunRecoveryPlanUseCase) {}

  @Post('recovery-plan')
  async run() {
    return this.useCase.execute();
  }
}
