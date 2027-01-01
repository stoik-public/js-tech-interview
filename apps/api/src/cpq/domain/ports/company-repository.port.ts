import type { Company } from 'src/cpq/domain/company/company';

export abstract class CompanyRepository {
  abstract save(company: Company): Promise<void>;
}
