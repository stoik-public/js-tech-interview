import { date, index, integer, pgSchema, primaryKey, text, timestamp } from 'drizzle-orm/pg-core';
import { randomUUID } from 'node:crypto';

// Relative: drizzle-kit loads this file without the `src/*` path alias.
import { PRODUCTS } from '../../domain/price-book/price-book';

export const cpq = pgSchema('cpq');

export const quoteStatus = cpq.enum('QuoteStatus', ['draft', 'signed']);
export const product = cpq.enum('Product', PRODUCTS);

const id = () =>
  text()
    .primaryKey()
    .$defaultFn(() => randomUUID());

const timestamps = {
  createdAt: timestamp({ precision: 3 }).notNull().defaultNow(),
  updatedAt: timestamp({ precision: 3 })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/** A product at its list price: the same columns on a quote and on a contract. */
const pricedLine = {
  product: product().notNull(),
  quantity: integer().notNull(),
  tierUpTo: integer().notNull(),
  unitPriceCents: integer().notNull(),
  listPriceCents: integer().notNull(),
};

/** The business an AE sells to. */
export const company = cpq.table('company', {
  id: id(),
  name: text().notNull(),
  ...timestamps,
});

export const quote = cpq.table(
  'quote',
  {
    id: id(),
    companyId: text()
      .notNull()
      .references(() => company.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    status: quoteStatus().notNull().default('draft'),
    yearlyTotalCents: integer().notNull(),
    ...timestamps,
  },
  (table) => [index('quote_companyId_idx').on(table.companyId)],
);

export const quoteLine = cpq.table(
  'quote_line',
  {
    quoteId: text()
      .notNull()
      .references(() => quote.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    ...pricedLine,
  },
  // A product appears on a quote at most once.
  (table) => [primaryKey({ columns: [table.quoteId, table.product] })],
);

export const contract = cpq.table(
  'contract',
  {
    id: id(),
    // Unique: a quote is signed once.
    quoteId: text()
      .notNull()
      .unique('contract_quoteId_key')
      .references(() => quote.id, { onDelete: 'restrict', onUpdate: 'cascade' }),
    companyId: text()
      .notNull()
      .references(() => company.id, { onDelete: 'restrict', onUpdate: 'cascade' }),
    startDate: date({ mode: 'date' }).notNull(),
    endDate: date({ mode: 'date' }).notNull(),
    yearlyTotalCents: integer().notNull(),
    ...timestamps,
  },
  (table) => [index('contract_companyId_idx').on(table.companyId)],
);

/** Lines are copied from the quote when it is signed. */
export const contractLine = cpq.table(
  'contract_line',
  {
    contractId: text()
      .notNull()
      .references(() => contract.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    ...pricedLine,
  },
  (table) => [primaryKey({ columns: [table.contractId, table.product] })],
);

export type CompanyRow = typeof company.$inferSelect;
export type QuoteRow = typeof quote.$inferSelect;
export type QuoteLineRow = typeof quoteLine.$inferSelect;
export type ContractRow = typeof contract.$inferSelect;
export type ContractLineRow = typeof contractLine.$inferSelect;
