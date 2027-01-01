import type {
  Report,
  Contract,
  ContractDetail,
  ContractListItem,
  CpqContract,
  CpqContractDetail,
  CpqContractListItem,
  CpqQuote,
  CpqQuoteDetail,
  CpqQuoteListItem,
  HiringTest,
  PriceBook,
  PricingCatalog,
  ProductQuantity,
  ProspectDetail,
  ProtectCompanyDetail,
  ProtectCompanyListItem,
  ProspectListItem,
  Quote,
  QuoteConfiguration,
  RecoveryPlanResult,
  ReportDetail,
  ScoreScale,
  SecuritySignals,
} from './types';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    /** Validation errors have one message per field, as `field: message`. */
    readonly messages: string[],
    /** Domain errors have a stable code, such as `pricing.revenueNotEligible`. */
    readonly code?: string,
  ) {
    super(messages.join('. '));
  }
}

type ErrorBody = { message?: string | string[]; code?: string };

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body === undefined ? undefined : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const error: ErrorBody | null = await response.json().catch(() => null);
    throw new ApiError(
      response.status,
      [error?.message ?? response.statusText].flat(),
      error?.code,
    );
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}

export const api = {
  tests: () => request<HiringTest[]>('GET', '/dev/tests'),
  pricingCatalog: () => request<PricingCatalog>('GET', '/pricing/catalog'),
  prospects: () => request<ProspectListItem[]>('GET', '/distribution/prospects'),
  prospect: (companyId: string) =>
    request<ProspectDetail>('GET', `/distribution/prospects/${companyId}`),
  deleteProspect: (companyId: string) =>
    request<void>('DELETE', `/distribution/prospects/${companyId}`),
  createProspect: (input: { name: string; annualRevenueCents: number }) =>
    request<{ id: string }>('POST', '/distribution/prospects', input),
  updateQuote: (quoteId: string, configuration: QuoteConfiguration) =>
    request<Quote>('PUT', `/distribution/quotes/${quoteId}`, configuration),
  validateQuote: (quoteId: string) =>
    request<Contract>('POST', `/distribution/quotes/${quoteId}/validate`),
  contracts: () => request<ContractListItem[]>('GET', '/distribution/contracts'),
  contract: (contractId: string) =>
    request<ContractDetail>('GET', `/distribution/contracts/${contractId}`),

  // Protect
  scoreScale: () => request<ScoreScale>('GET', '/scoring/scale'),
  protectCompanies: () => request<ProtectCompanyListItem[]>('GET', '/protect/companies'),
  protectCompany: (companyId: string) =>
    request<ProtectCompanyDetail>('GET', `/protect/companies/${companyId}`),
  draftReport: (companyId: string) =>
    request<Report>('GET', `/protect/companies/${companyId}/draft-report`),
  createDraftReport: (companyId: string) =>
    request<Report>('POST', `/protect/companies/${companyId}/draft-report`),
  updateSignals: (reportId: string, signals: SecuritySignals) =>
    request<Report>('PUT', `/protect/reports/${reportId}`, signals),
  publishReport: (reportId: string) =>
    request<Report>('POST', `/protect/reports/${reportId}/publish`),
  report: (reportId: string) => request<ReportDetail>('GET', `/protect/reports/${reportId}`),
  runRecoveryPlan: () => request<RecoveryPlanResult>('POST', '/protect/reports/recovery-plan'),

  // CPQ
  priceBook: () => request<PriceBook>('GET', '/cpq/price-book'),
  cpqQuotes: () => request<CpqQuoteListItem[]>('GET', '/cpq/quotes'),
  cpqQuote: (quoteId: string) => request<CpqQuoteDetail>('GET', `/cpq/quotes/${quoteId}`),
  createCpqQuote: (input: { companyName: string }) =>
    request<CpqQuote>('POST', '/cpq/quotes', input),
  updateCpqQuote: (quoteId: string, lines: ProductQuantity[]) =>
    request<CpqQuote>('PUT', `/cpq/quotes/${quoteId}`, { lines }),
  signCpqQuote: (quoteId: string) => request<CpqContract>('POST', `/cpq/quotes/${quoteId}/sign`),
  cpqContracts: () => request<CpqContractListItem[]>('GET', '/cpq/contracts'),
  cpqContract: (contractId: string) =>
    request<CpqContractDetail>('GET', `/cpq/contracts/${contractId}`),
};
