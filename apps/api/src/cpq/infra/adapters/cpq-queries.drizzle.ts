import { Injectable } from '@nestjs/common';
import { asc, desc, eq } from 'drizzle-orm';

import { ResourceNotFoundError } from 'src/core/domain/errors';
import { Database } from 'src/core/infra/db/database';
import { ContractError } from 'src/cpq/domain/contract/error';
import {
  type ContractDetail,
  type ContractSummary,
  CpqQueries,
  type QuoteDetail,
  type QuoteSummary,
} from 'src/cpq/domain/ports/cpq-queries.port';
import { QuoteError } from 'src/cpq/domain/quote/error';
import { company, contract, contractLine, quote, quoteLine } from 'src/cpq/infra/db/schema';
import { ContractMapper } from 'src/cpq/infra/mappers/contract.mapper';
import { QuoteMapper } from 'src/cpq/infra/mappers/quote.mapper';

const companyView = { id: company.id, name: company.name };

/** Read models for the HTTP API. */
@Injectable()
export class DrizzleCpqQueries implements CpqQueries {
  constructor(private readonly database: Database) {}

  async listDraftQuotes(): Promise<QuoteSummary[]> {
    const db = this.database.db;
    const quotes = await db
      .select({ id: quote.id, company: companyView, yearlyTotalCents: quote.yearlyTotalCents })
      .from(quote)
      .innerJoin(company, eq(company.id, quote.companyId))
      .where(eq(quote.status, 'draft'))
      .orderBy(asc(company.name));
    const lines = await db
      .select({
        quoteId: quoteLine.quoteId,
        product: quoteLine.product,
        quantity: quoteLine.quantity,
      })
      .from(quoteLine)
      .innerJoin(quote, eq(quote.id, quoteLine.quoteId))
      .where(eq(quote.status, 'draft'))
      .orderBy(asc(quoteLine.product));
    return quotes.map((row) => ({
      ...row,
      lines: lines
        .filter((line) => line.quoteId === row.id)
        .map(({ product, quantity }) => ({ product, quantity })),
    }));
  }

  async getQuote(quoteId: string): Promise<QuoteDetail> {
    const db = this.database.db;
    const [row] = await db
      .select({ quote, company: companyView, contractId: contract.id })
      .from(quote)
      .innerJoin(company, eq(company.id, quote.companyId))
      .leftJoin(contract, eq(contract.quoteId, quote.id))
      .where(eq(quote.id, quoteId));
    if (!row) throw new ResourceNotFoundError(QuoteError.NotFound, 'Quote not found');

    const lines = await db
      .select()
      .from(quoteLine)
      .where(eq(quoteLine.quoteId, quoteId))
      .orderBy(asc(quoteLine.product));
    return {
      ...QuoteMapper.fromDomainToDto(QuoteMapper.fromRowsToDomain(row.quote, lines)),
      company: row.company,
      contractId: row.contractId,
    };
  }

  listContracts(): Promise<ContractSummary[]> {
    return this.database.db
      .select({
        id: contract.id,
        startDate: contract.startDate,
        endDate: contract.endDate,
        yearlyTotalCents: contract.yearlyTotalCents,
        company: companyView,
      })
      .from(contract)
      .innerJoin(company, eq(company.id, contract.companyId))
      .orderBy(desc(contract.startDate), asc(company.name));
  }

  async getContract(contractId: string): Promise<ContractDetail> {
    const db = this.database.db;
    const [row] = await db
      .select({ contract, company: companyView })
      .from(contract)
      .innerJoin(company, eq(company.id, contract.companyId))
      .where(eq(contract.id, contractId));
    if (!row) throw new ResourceNotFoundError(ContractError.NotFound, 'Contract not found');

    const lines = await db
      .select()
      .from(contractLine)
      .where(eq(contractLine.contractId, contractId))
      .orderBy(asc(contractLine.product));
    return {
      ...ContractMapper.fromDomainToDto(ContractMapper.fromRowsToDomain(row.contract, lines)),
      company: row.company,
    };
  }
}
