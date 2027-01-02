import type { Company, CompanyProps } from 'src/cpq/domain/company/company';
import { CompanyRepository } from 'src/cpq/domain/ports/company-repository.port';

export class InMemoryCompanyRepository implements CompanyRepository {
  readonly snapshots = new Map<string, CompanyProps>();

  async save(company: Company): Promise<void> {
    this.snapshots.set(company.id, structuredClone(company.getProps()));
  }
}
