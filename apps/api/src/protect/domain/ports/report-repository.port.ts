import type { Report } from 'src/protect/domain/report/report';

export abstract class ReportRepository {
  abstract findById(id: string): Promise<Report | null>;
  /** The company's most recent report, draft or published. */
  abstract findLatestOfCompany(companyId: string): Promise<Report | null>;
  /** Every report, draft or published, oldest first. */
  abstract findAll(): Promise<Report[]>;
  /**
   * Fails with a ConflictError when it would give its company a second draft, or when the stored
   * report is published and this is not a copy of it, read since its publication: a draft read
   * before, or a second publication of the same draft. A copy of a published report can only
   * carry a recovered level (see `Report.recoverLevel`).
   */
  abstract save(report: Report): Promise<void>;
}
