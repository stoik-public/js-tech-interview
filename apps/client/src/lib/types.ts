// Shapes of the API responses (see apps/api). Money is in cents, dates are ISO strings.

export type QuoteStatus = 'draft' | 'signed';
export type CoverageOption =
  | 'ransomware_extortion'
  | 'social_engineering_fraud'
  | 'business_interruption'
  | 'regulatory_fines';

export type Company = {
  id: string;
  name: string;
  annualRevenueCents: number;
  createdAt: string;
};

export type PricingBreakdown = {
  annualRevenueCents: number;
  revenueBandMaxCents: number;
  basePremiumCents: number;
  coverageLimitCents: number;
  limitFactor: number;
  deductibleCents: number;
  deductibleFactor: number;
  coveragePremiumCents: number;
  optionLoadings: { option: CoverageOption; loadingPct: number; premiumCents: number }[];
  totalLoadingPct: number;
};

export type QuoteConfiguration = {
  annualRevenueCents: number;
  coverageLimitCents: number;
  deductibleCents: number;
  options: CoverageOption[];
};

export type Quote = Omit<QuoteConfiguration, 'annualRevenueCents'> & {
  id: string;
  companyId: string;
  status: QuoteStatus;
  premiumCents: number;
  pricingBreakdown: PricingBreakdown;
  updatedAt: string;
};

export type Contract = {
  id: string;
  quoteId: string;
  companyId: string;
  startDate: string;
  endDate: string;
  premiumCents: number;
  coverageLimitCents: number;
  deductibleCents: number;
  options: CoverageOption[];
};

/** A company whose latest quote is a draft. */
export type ProspectListItem = Company & {
  latestQuote: Pick<
    Quote,
    'id' | 'status' | 'premiumCents' | 'coverageLimitCents' | 'deductibleCents' | 'options'
  >;
};

export type DetailQuote = Quote & { contract: Contract | null };

export type ProspectDetail = {
  company: Company;
  /** The latest quote of the company. */
  quote: DetailQuote | null;
};

/** A contract with its company. */
export type ContractDetail = Contract & { company: Company };

export type ContractListItem = Contract & {
  company: { id: string; name: string };
};

/** The choices a broker can make on a quote. */
export type PricingCatalog = {
  turnoverBrackets: { minCents: number; maxCents: number }[];
  coverageLimitsCents: number[];
  deductiblesCents: number[];
  options: CoverageOption[];
};

/** A hiring test this app hosts, and the bounded contexts of the API it is about. */
export type HiringTest = { id: string; name: string; contexts: string[] };

// ─── Protect ────────────────────────────────────────────────────────────────

export type Signal = 'phishingClickRatePct' | 'leakedPasswords' | 'unhandledAlerts';

/** Whole numbers. The phishing click rate is a percentage. */
export type SecuritySignals = Record<Signal, number>;

export type SecurityLevel = 'Weak' | 'Good';

export type ReportStatus = 'draft' | 'published';

export type ScoreBreakdown = {
  lines: { signal: Signal; value: number; tierUpTo: number | null; penalty: number }[];
  totalPenalty: number;
};

export type Report = {
  id: string;
  companyId: string;
  status: ReportStatus;
  signals: SecuritySignals;
  score: number;
  level: SecurityLevel;
  scoreBreakdown: ScoreBreakdown;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
};

export type ProtectCompany = { id: string; name: string; createdAt: string };

/** A published report, as listed and charted. */
export type ReportSummary = Pick<Report, 'id' | 'score' | 'level'> & { publishedAt: string };

/** The score of a company is the one of its latest published report: a draft is only flagged. */
export type ProtectCompanyListItem = ProtectCompany & {
  latestReport: ReportSummary | null;
  hasDraft: boolean;
};

export type ProtectCompanyDetail = {
  company: ProtectCompany;
  hasDraft: boolean;
  /** Newest first. */
  reports: ReportSummary[];
};

export type ReportDetail = Report & { company: ProtectCompany };

/** How many reports the disaster recovery plan went through, and how many levels it changed. */
export type RecoveryPlanResult = { reports: number; changedLevels: number };

/** The security level legend: the scores each level covers, from the lowest level up. */
export type ScoreScale = { levels: { level: SecurityLevel; minScore: number; maxScore: number }[] };

// ─── CPQ ────────────────────────────────────────────────────────────────────

export type Product = 'mdr' | 'email_security' | 'human_security';

export type ProductQuantity = { product: Product; quantity: number };

/** A product at its list price, per year. */
export type PricedLine = ProductQuantity & {
  /** Upper bound of the price tier. */
  tierUpTo: number;
  unitPriceCents: number;
  listPriceCents: number;
};

export type CpqCompany = { id: string; name: string };

export type CpqQuote = {
  id: string;
  companyId: string;
  status: QuoteStatus;
  lines: PricedLine[];
  yearlyTotalCents: number;
  createdAt: string;
  updatedAt: string;
};

/** A draft quote, as listed. */
export type CpqQuoteListItem = {
  id: string;
  company: CpqCompany;
  lines: ProductQuantity[];
  yearlyTotalCents: number;
};

export type CpqQuoteDetail = CpqQuote & {
  company: CpqCompany;
  /** The contract a signed quote gave. Null for a draft. */
  contractId: string | null;
};

export type CpqContract = {
  id: string;
  quoteId: string;
  companyId: string;
  startDate: string;
  endDate: string;
  lines: PricedLine[];
  yearlyTotalCents: number;
};

export type CpqContractListItem = Pick<
  CpqContract,
  'id' | 'startDate' | 'endDate' | 'yearlyTotalCents'
> & { company: CpqCompany };

export type CpqContractDetail = CpqContract & { company: CpqCompany };

export type PriceTier = { minQuantity: number; maxQuantity: number; unitPriceCents: number };

/** What an AE can sell, and the unit price of each quantity. */
export type PriceBook = { products: { product: Product; tiers: PriceTier[] }[] };
