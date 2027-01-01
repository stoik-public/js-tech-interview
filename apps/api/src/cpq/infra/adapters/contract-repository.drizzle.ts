import { Injectable } from '@nestjs/common';

import { ConflictError } from 'src/core/domain/errors';
import { Database } from 'src/core/infra/db/database';
import { isPostgresError, PostgresErrorCode } from 'src/core/infra/db/postgres-error';
import type { Contract } from 'src/cpq/domain/contract/contract';
import { ContractRepository } from 'src/cpq/domain/ports/contract-repository.port';
import { QuoteError } from 'src/cpq/domain/quote/error';
import { contract, contractLine } from 'src/cpq/infra/db/schema';
import { ContractMapper } from 'src/cpq/infra/mappers/contract.mapper';

@Injectable()
export class DrizzleContractRepository implements ContractRepository {
  constructor(private readonly database: Database) {}

  async save(entity: Contract): Promise<void> {
    const rows = ContractMapper.fromDomainToRows(entity);
    try {
      await this.database.db.insert(contract).values(rows.contract);
    } catch (error) {
      // contract.quoteId is unique: another request signed the quote first.
      if (isPostgresError(error, PostgresErrorCode.UniqueViolation)) {
        throw new ConflictError(QuoteError.NotEditable, 'This quote is already signed');
      }
      throw error;
    }
    await this.database.db.insert(contractLine).values(rows.lines);
  }
}
