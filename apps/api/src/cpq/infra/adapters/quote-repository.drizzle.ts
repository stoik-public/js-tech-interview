import { Injectable } from '@nestjs/common';
import { and, asc, eq } from 'drizzle-orm';

import { ConflictError } from 'src/core/domain/errors';
import { Database } from 'src/core/infra/db/database';
import { isPostgresError, PostgresErrorCode } from 'src/core/infra/db/postgres-error';
import { QuoteRepository } from 'src/cpq/domain/ports/quote-repository.port';
import { QuoteError } from 'src/cpq/domain/quote/error';
import type { Quote } from 'src/cpq/domain/quote/quote';
import { quote, quoteLine } from 'src/cpq/infra/db/schema';
import { QuoteMapper } from 'src/cpq/infra/mappers/quote.mapper';

@Injectable()
export class DrizzleQuoteRepository implements QuoteRepository {
  constructor(private readonly database: Database) {}

  async findById(id: string): Promise<Quote | null> {
    const db = this.database.db;
    const [row] = await db.select().from(quote).where(eq(quote.id, id));
    if (!row) return null;
    const lines = await db
      .select()
      .from(quoteLine)
      .where(eq(quoteLine.quoteId, id))
      // A Postgres enum sorts in its declaration order: the one of PRODUCTS.
      .orderBy(asc(quoteLine.product));
    return QuoteMapper.fromRowsToDomain(row, lines);
  }

  async save(entity: Quote): Promise<void> {
    const rows = QuoteMapper.fromDomainToRows(entity);
    await this.saveQuote(rows.quote);
    // The quote's row is locked until the end of the transaction: no other request can change its
    // lines in between.
    await this.database.db.delete(quoteLine).where(eq(quoteLine.quoteId, entity.id));
    if (rows.lines.length > 0) await this.database.db.insert(quoteLine).values(rows.lines);
  }

  private async saveQuote(data: ReturnType<typeof QuoteMapper.fromDomainToRows>['quote']) {
    // Only a stored draft is overwritten. Another request may have signed the quote since it
    // was read: the update then matches no row, and a rewrite as a draft is never applied.
    const updated = await this.database.db
      .update(quote)
      .set(data)
      .where(and(eq(quote.id, data.id), eq(quote.status, 'draft')))
      .returning({ id: quote.id });
    if (updated.length > 0) return;
    try {
      await this.database.db.insert(quote).values(data);
    } catch (error) {
      // The id exists: the stored quote is signed.
      if (isPostgresError(error, PostgresErrorCode.UniqueViolation)) {
        throw new ConflictError(QuoteError.NotEditable, 'A signed quote is read-only');
      }
      throw error;
    }
  }
}
