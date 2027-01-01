import type { PricedLine, ProductQuantity } from 'src/cpq/domain/price-book/list-price';
import type { QuoteStatus } from 'src/cpq/domain/quote/quote';

// Read models returned by the HTTP API. Money in cents.

export type CompanyView = { id: string; name: string };

export type QuoteView = {
  id: string;
  companyId: string;
  status: QuoteStatus;
  lines: PricedLine[];
  yearlyTotalCents: number;
  createdAt: Date;
  updatedAt: Date;
};

export type ContractView = {
  id: string;
  quoteId: string;
  companyId: string;
  startDate: Date;
  endDate: Date;
  lines: PricedLine[];
  yearlyTotalCents: number;
};

export type QuoteSummary = {
  id: string;
  company: CompanyView;
  lines: ProductQuantity[];
  yearlyTotalCents: number;
};

export type QuoteDetail = QuoteView & {
  company: CompanyView;
  /** The contract a signed quote gave. Null for a draft. */
  contractId: string | null;
};

export type ContractSummary = Pick<
  ContractView,
  'id' | 'startDate' | 'endDate' | 'yearlyTotalCents'
> & { company: CompanyView };

export type ContractDetail = ContractView & { company: CompanyView };

/** Every read of the HTTP API. */
export abstract class CpqQueries {
  /** Draft quotes, by company name. */
  abstract listDraftQuotes(): Promise<QuoteSummary[]>;
  /** Fails with a ResourceNotFoundError when the quote does not exist. */
  abstract getQuote(quoteId: string): Promise<QuoteDetail>;
  /** Most recent first. */
  abstract listContracts(): Promise<ContractSummary[]>;
  /** Fails with a ResourceNotFoundError when the contract does not exist. */
  abstract getContract(contractId: string): Promise<ContractDetail>;
}
