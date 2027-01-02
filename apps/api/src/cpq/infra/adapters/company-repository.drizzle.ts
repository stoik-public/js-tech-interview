import { Injectable } from '@nestjs/common';

import { Database } from 'src/core/infra/db/database';
import type { Company } from 'src/cpq/domain/company/company';
import { CompanyRepository } from 'src/cpq/domain/ports/company-repository.port';
import { company } from 'src/cpq/infra/db/schema';

@Injectable()
export class DrizzleCompanyRepository implements CompanyRepository {
  constructor(private readonly database: Database) {}

  async save(entity: Company): Promise<void> {
    const data = { id: entity.id, ...entity.getProps() };
    await this.database.db
      .insert(company)
      .values(data)
      .onConflictDoUpdate({ target: company.id, set: { ...data, updatedAt: new Date() } });
  }
}
