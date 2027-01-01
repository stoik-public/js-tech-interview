import type { Contract } from 'src/cpq/domain/contract/contract';

export abstract class ContractRepository {
  /**
   * Saves a new contract and its lines: call it in a transaction. Fails with a ConflictError when
   * the quote already has a contract.
   */
  abstract save(contract: Contract): Promise<void>;
}
