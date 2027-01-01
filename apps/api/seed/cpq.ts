// Demo data of the CPQ test: draft quotes, and signed quotes with their contract.
import { count } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

import { addDays, startOfDayUtc } from 'src/core/domain/dates';
import { Contract } from 'src/cpq/domain/contract/contract';
import { type Product, PRODUCTS } from 'src/cpq/domain/price-book/price-book';
import { priceLine } from 'src/cpq/domain/price-book/pricing';
import { company, contract, contractLine, quote, quoteLine } from 'src/cpq/infra/db/schema';
import { ContractMapper } from 'src/cpq/infra/mappers/contract.mapper';

type Db = NodePgDatabase;

const today = startOfDayUtc(new Date());

// ─── Companies ──────────────────────────────────────────────────────────────

type CompanySpec = {
  name: string;
  quantities: Partial<Record<Product, number>>;
  /** Days between the signature, which starts the contract, and today. A draft quote has none. */
  signedDaysAgo?: number;
};

const companies: CompanySpec[] = [
  // Draft quotes
  { name: 'Acme Logistics', quantities: { mdr: 80, email_security: 120 } },
  { name: 'Atelier Lumen', quantities: { email_security: 35 } },
  { name: 'Brasserie du Port', quantities: {} },
  { name: 'Helios Énergie', quantities: { mdr: 420, email_security: 600, human_security: 600 } },

  // Contracts, from the most recent to the oldest
  { name: 'Cabinet Rivière', quantities: { mdr: 30, human_security: 45 }, signedDaysAgo: 9 },
  { name: 'Nova Pharma', quantities: { mdr: 250, email_security: 310 }, signedDaysAgo: 74 },
  { name: 'Transports Delmas', quantities: { mdr: 140 }, signedDaysAgo: 131 },
  {
    name: 'Studio Kepler',
    quantities: { mdr: 50, email_security: 50, human_security: 50 },
    signedDaysAgo: 203,
  },
  { name: 'Mairie de Valbourg', quantities: { human_security: 180 }, signedDaysAgo: 288 },
  { name: 'Fonderie Castel', quantities: { mdr: 95, email_security: 60 }, signedDaysAgo: 352 },
];

// ─── Seeding ────────────────────────────────────────────────────────────────

async function seedCompany(db: Db, { name, quantities, signedDaysAgo }: CompanySpec) {
  const startDate = signedDaysAgo === undefined ? null : addDays(today, -signedDaysAgo);
  const quotedAt = startDate ? addDays(startDate, -10) : addDays(today, -3);

  const [created] = await db.insert(company).values({ name, createdAt: quotedAt }).returning();

  const lines = PRODUCTS.flatMap((product) => {
    const quantity = quantities[product];
    return quantity ? [priceLine({ product, quantity })] : [];
  });
  const yearlyTotalCents = lines.reduce((sum, line) => sum + line.listPriceCents, 0);

  const [quoted] = await db
    .insert(quote)
    .values({
      companyId: created.id,
      status: startDate ? 'signed' : 'draft',
      yearlyTotalCents,
      createdAt: quotedAt,
      updatedAt: startDate ?? quotedAt,
    })
    .returning();
  if (lines.length > 0) {
    await db.insert(quoteLine).values(lines.map((line) => ({ quoteId: quoted.id, ...line })));
  }

  if (startDate) {
    // The contract starts and ends as it would if the quote were signed that day.
    const signed = Contract.start(
      { quoteId: quoted.id, companyId: created.id, lines, yearlyTotalCents },
      startDate,
    );
    const rows = ContractMapper.fromDomainToRows(signed);
    await db.insert(contract).values({ ...rows.contract, createdAt: startDate });
    await db.insert(contractLine).values(rows.lines);
  }
}

export async function isSeeded(db: Db): Promise<boolean> {
  const [{ companies }] = await db.select({ companies: count() }).from(company);
  return companies > 0;
}

/** Returns what it seeded. */
export async function seedData(db: Db): Promise<string> {
  for (const spec of companies) {
    await seedCompany(db, spec);
  }
  return `seeded ${companies.length} companies.`;
}
