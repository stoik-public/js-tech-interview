import { ConflictError } from 'src/core/domain/errors';
import type { Contract, ContractProps } from 'src/cpq/domain/contract/contract';
import { ContractRepository } from 'src/cpq/domain/ports/contract-repository.port';
import { QuoteError } from 'src/cpq/domain/quote/error';

export class InMemoryContractRepository implements ContractRepository {
  readonly snapshots = new Map<string, ContractProps>();

  async save(contract: Contract): Promise<void> {
    const { quoteId } = contract.getProps();
    if ([...this.snapshots.values()].some((saved) => saved.quoteId === quoteId)) {
      throw new ConflictError(QuoteError.NotEditable, 'This quote is already signed');
    }
    this.snapshots.set(contract.id, structuredClone(contract.getProps()));
  }
}
