import { Contract } from 'src/cpq/domain/contract/contract';
import type { ContractView } from 'src/cpq/domain/ports/cpq-queries.port';
import type { ContractLineRow, ContractRow } from 'src/cpq/infra/db/schema';
import { LineMapper } from 'src/cpq/infra/mappers/line.mapper';

export class ContractMapper {
  static fromRowsToDomain(row: ContractRow, lines: ContractLineRow[]): Contract {
    const { id, createdAt: _c, updatedAt: _u, ...props } = row;
    return Contract.hydrate({ ...props, lines: lines.map(LineMapper.fromRowToDomain) }, id);
  }

  static fromDomainToRows(contract: Contract) {
    const { lines, ...props } = contract.getProps();
    return {
      contract: { id: contract.id, ...props },
      lines: lines.map((line) => ({ contractId: contract.id, ...line })),
    };
  }

  /** Lists every field of the response: a new field of the contract is not published by accident. */
  static fromDomainToDto(contract: Contract): ContractView {
    const { quoteId, companyId, startDate, endDate, lines, yearlyTotalCents } = contract.getProps();
    return { id: contract.id, quoteId, companyId, startDate, endDate, lines, yearlyTotalCents };
  }
}
