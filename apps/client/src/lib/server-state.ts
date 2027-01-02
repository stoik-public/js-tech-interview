import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { api } from './api';
import type {
  Report,
  ContractDetail,
  CpqQuote,
  CpqQuoteDetail,
  ProductQuantity,
  ProspectDetail,
  ProtectCompanyDetail,
  Quote,
  QuoteConfiguration,
  SecuritySignals,
} from './types';

/**
 * What the client holds of the API's data. Pages read and change it through this module only: it
 * owns the query keys and decides what goes stale after each change, so a page never has to know
 * which other pages show the same data. Callers keep what is theirs: toasts and navigation.
 */

export const queryKeys = {
  prospects: ['prospects'] as const,
  prospect: (companyId: string) => ['prospect', companyId] as const,
  contracts: ['contracts'] as const,
  contract: (contractId: string) => ['contract', contractId] as const,
  pricingCatalog: ['pricing-catalog'] as const,
  tests: ['tests'] as const,
  scoreScale: ['score-scale'] as const,
  protectCompanies: ['protect-companies'] as const,
  protectCompany: (companyId: string) => ['protect-company', companyId] as const,
  draftReport: (companyId: string) => ['draft-report', companyId] as const,
  report: (reportId: string) => ['report', reportId] as const,
  /** Prefixes of every company page, draft and report, to mark them all stale at once. */
  everyProtectCompany: ['protect-company'] as const,
  everyDraftReport: ['draft-report'] as const,
  everyReport: ['report'] as const,
  priceBook: ['price-book'] as const,
  cpqQuotes: ['cpq-quotes'] as const,
  cpqQuote: (quoteId: string) => ['cpq-quote', quoteId] as const,
  cpqContracts: ['cpq-contracts'] as const,
  cpqContract: (contractId: string) => ['cpq-contract', contractId] as const,
};

export const useProspects = () =>
  useQuery({ queryKey: queryKeys.prospects, queryFn: api.prospects });

export const useProspect = (companyId: string) =>
  useQuery({ queryKey: queryKeys.prospect(companyId), queryFn: () => api.prospect(companyId) });

export const useContracts = () =>
  useQuery({ queryKey: queryKeys.contracts, queryFn: api.contracts });

export const useContract = (contractId: string) =>
  useQuery({ queryKey: queryKeys.contract(contractId), queryFn: () => api.contract(contractId) });

/**
 * The choices a broker can make. It only changes with a release of the API, so it is fetched once.
 * A failure is an error to show: every page that needs the catalog renders `catalog.error`.
 */
export const usePricingCatalog = () =>
  useQuery({
    queryKey: queryKeys.pricingCatalog,
    queryFn: api.pricingCatalog,
    staleTime: Infinity,
  });

/** The hiring tests this app hosts. They only change with a release of the API. */
export const useTests = () =>
  useQuery({ queryKey: queryKeys.tests, queryFn: api.tests, staleTime: Infinity });

export function useCreateProspect() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.createProspect,
    // Not awaited: the caller moves on without waiting for a list to refetch.
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.prospects }),
  });
}

export function useDeleteProspect() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (companyId: string) => api.deleteProspect(companyId),
    onSuccess: (_, companyId) => {
      // Removed, not invalidated: a cached prospect would show again, deleted, while it refetches.
      queryClient.removeQueries({ queryKey: queryKeys.prospect(companyId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.prospects });
    },
  });
}

/** Signs a draft quote: the company stops being a prospect and gets a contract. */
export function useValidateQuote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (quoteId: string) => api.validateQuote(quoteId),
    onSuccess: (contract) => {
      // Removed, not invalidated: the cached draft would show an editable form for a signed
      // quote until the refetch redirects to its contract.
      queryClient.removeQueries({ queryKey: queryKeys.prospect(contract.companyId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.prospects });
      void queryClient.invalidateQueries({ queryKey: queryKeys.contracts });
    },
  });
}

/**
 * Saving a draft quote is split in two because the caller sorts out the responses: it applies the
 * one of the latest change only, so that a slow response to an older change cannot overwrite it.
 */
export function useQuoteUpdates(companyId: string) {
  const queryClient = useQueryClient();
  return useMemo(
    () => ({
      /** The API saves the configuration and its company's turnover, then reprices the quote. */
      save: (quoteId: string, configuration: QuoteConfiguration) =>
        api.updateQuote(quoteId, configuration),

      /** Shows a saved quote where the prospect appears: its page now, the list when it opens. */
      applySaved: (quote: Quote, configuration: QuoteConfiguration) => {
        // The response has no company, but its turnover was saved with the quote.
        queryClient.setQueryData<ProspectDetail>(queryKeys.prospect(companyId), (detail) =>
          detail?.quote
            ? {
                ...detail,
                company: {
                  ...detail.company,
                  annualRevenueCents: configuration.annualRevenueCents,
                },
                quote: { ...detail.quote, ...quote },
              }
            : detail,
        );
        void queryClient.invalidateQueries({ queryKey: queryKeys.prospects });
      },
    }),
    [queryClient, companyId],
  );
}

/** For the toolbox, which fills its forms with what the open page shows. Never fetches. */
export const readCachedProspect = (queryClient: QueryClient, companyId: string) =>
  queryClient.getQueryData<ProspectDetail>(queryKeys.prospect(companyId));

export const readCachedContract = (queryClient: QueryClient, contractId: string) =>
  queryClient.getQueryData<ContractDetail>(queryKeys.contract(contractId));

// ─── Protect ────────────────────────────────────────────────────────────────

export const useProtectCompanies = () =>
  useQuery({ queryKey: queryKeys.protectCompanies, queryFn: api.protectCompanies });

export const useProtectCompany = (companyId: string) =>
  useQuery({
    queryKey: queryKeys.protectCompany(companyId),
    queryFn: () => api.protectCompany(companyId),
  });

/** The draft report of a company, read only while the draft editor is open. */
export const useDraftReport = (companyId: string, enabled: boolean) =>
  useQuery({
    queryKey: queryKeys.draftReport(companyId),
    queryFn: () => api.draftReport(companyId),
    enabled,
  });

export const useReport = (reportId: string) =>
  useQuery({ queryKey: queryKeys.report(reportId), queryFn: () => api.report(reportId) });

/** The security level legend. It only changes with a release of the API, so it is fetched once. */
export const useScoreScale = () =>
  useQuery({ queryKey: queryKeys.scoreScale, queryFn: api.scoreScale, staleTime: Infinity });

/** Creates the next month's draft report of a company. */
export function useCreateDraftReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (companyId: string) => api.createDraftReport(companyId),
    onSuccess: (report) => {
      queryClient.setQueryData(queryKeys.draftReport(report.companyId), report);
      // The drawer opens at once, without waiting for the company page to be read again.
      queryClient.setQueryData<ProtectCompanyDetail>(
        queryKeys.protectCompany(report.companyId),
        (detail) => detail && { ...detail, hasDraft: true },
      );
      void queryClient.invalidateQueries({
        queryKey: queryKeys.protectCompany(report.companyId),
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.protectCompanies });
    },
  });
}

/** Publishes a draft report: the company page then lists it with the published reports. */
export function usePublishReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reportId: string) => api.publishReport(reportId),
    onSuccess: (report) => {
      queryClient.removeQueries({ queryKey: queryKeys.draftReport(report.companyId) });
      queryClient.setQueryData<ProtectCompanyDetail>(
        queryKeys.protectCompany(report.companyId),
        (detail) => detail && { ...detail, hasDraft: false },
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.protectCompany(report.companyId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.protectCompanies });
    },
  });
}

/**
 * The disaster recovery plan: the API recomputes the level of every report, so every list, company
 * page and report shows the recomputed levels.
 */
export function useRunRecoveryPlan() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.runRecoveryPlan,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.protectCompanies });
      void queryClient.invalidateQueries({ queryKey: queryKeys.everyProtectCompany });
      void queryClient.invalidateQueries({ queryKey: queryKeys.everyDraftReport });
      void queryClient.invalidateQueries({ queryKey: queryKeys.everyReport });
    },
  });
}

/**
 * Saving the signals of a draft is split in two, like a quote: the caller applies the response of
 * the latest change only, so that a slow response to an older change cannot overwrite it.
 */
export function useSignalUpdates(companyId: string) {
  const queryClient = useQueryClient();
  return useMemo(
    () => ({
      /** The API saves the signals and re-scores the draft. */
      save: (reportId: string, signals: SecuritySignals) => api.updateSignals(reportId, signals),

      /** Shows the re-scored draft. The company reads only flag a draft, so they stay fresh. */
      applySaved: (report: Report) => {
        queryClient.setQueryData(queryKeys.draftReport(companyId), report);
      },
    }),
    [queryClient, companyId],
  );
}

// ─── CPQ ────────────────────────────────────────────────────────────────────

/** The price book in force. It only changes with a release of the API, so it is fetched once. */
export const usePriceBook = () =>
  useQuery({ queryKey: queryKeys.priceBook, queryFn: api.priceBook, staleTime: Infinity });

export const useCpqQuotes = () =>
  useQuery({ queryKey: queryKeys.cpqQuotes, queryFn: api.cpqQuotes });

export const useCpqQuote = (quoteId: string) =>
  useQuery({ queryKey: queryKeys.cpqQuote(quoteId), queryFn: () => api.cpqQuote(quoteId) });

export const useCpqContracts = () =>
  useQuery({ queryKey: queryKeys.cpqContracts, queryFn: api.cpqContracts });

export const useCpqContract = (contractId: string) =>
  useQuery({
    queryKey: queryKeys.cpqContract(contractId),
    queryFn: () => api.cpqContract(contractId),
  });

/** Opens an empty draft quote for a new company. */
export function useCreateCpqQuote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.createCpqQuote,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.cpqQuotes }),
  });
}

/** Signs a draft quote: it leaves the quotes and becomes a contract. */
export function useSignCpqQuote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (quoteId: string) => api.signCpqQuote(quoteId),
    onSuccess: (contract) => {
      // Removed, not invalidated: the cached draft would show an editable form for a signed
      // quote until the refetch redirects to its contract.
      queryClient.removeQueries({ queryKey: queryKeys.cpqQuote(contract.quoteId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.cpqQuotes });
      void queryClient.invalidateQueries({ queryKey: queryKeys.cpqContracts });
    },
  });
}

/**
 * Saving the lines of a draft is split in two, like an insurance quote: the caller applies the
 * response of the latest change only, so that a slow response to an older change cannot
 * overwrite it.
 */
export function useCpqQuoteUpdates(quoteId: string) {
  const queryClient = useQueryClient();
  return useMemo(
    () => ({
      /** The API saves the lines and reprices the quote. */
      save: (lines: ProductQuantity[]) => api.updateCpqQuote(quoteId, lines),

      /** Shows a saved quote where it appears: its page now, the list when it opens. */
      applySaved: (quote: CpqQuote) => {
        queryClient.setQueryData<CpqQuoteDetail>(
          queryKeys.cpqQuote(quoteId),
          (detail) => detail && { ...detail, ...quote },
        );
        void queryClient.invalidateQueries({ queryKey: queryKeys.cpqQuotes });
      },
    }),
    [queryClient, quoteId],
  );
}
