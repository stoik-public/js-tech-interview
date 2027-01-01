import { startOfDayUtc } from 'src/core/domain/dates';
import { Entity } from 'src/core/domain/entity';
import { BusinessRuleError, ConflictError } from 'src/core/domain/errors';
import { Contract } from 'src/cpq/domain/contract/contract';
import type { PricedLine, ProductQuantity } from 'src/cpq/domain/price-book/list-price';
import { PRODUCTS } from 'src/cpq/domain/price-book/price-book';
import { priceLine } from 'src/cpq/domain/price-book/pricing';
import { QuoteError } from 'src/cpq/domain/quote/error';

export type QuoteStatus = 'draft' | 'signed';

export type QuoteProps = {
  companyId: string;
  status: QuoteStatus;
  /** One per product, in the order of PRODUCTS. */
  lines: PricedLine[];
  /** The sum of the list prices of the lines. */
  yearlyTotalCents: number;
  createdAt: Date;
  updatedAt: Date;
};

/** The security products an AE offers to a company, at their list price. */
export class Quote extends Entity<QuoteProps> {
  /** A new quote has no line yet. */
  static createDraft({ companyId }: { companyId: string }, now: Date): Quote {
    return new Quote({
      companyId,
      status: 'draft',
      lines: [],
      yearlyTotalCents: 0,
      createdAt: now,
      updatedAt: now,
    });
  }

  static hydrate(props: QuoteProps, id: string): Quote {
    return new Quote(props, id);
  }

  private assertDraft(): void {
    if (this.props.status !== 'draft') {
      throw new ConflictError(QuoteError.NotEditable, 'A signed quote is read-only');
    }
  }

  /** Replaces the lines and prices them. Only a draft can change. */
  changeLines(quantities: ProductQuantity[], now: Date): void {
    this.assertDraft();
    if (new Set(quantities.map(({ product }) => product)).size !== quantities.length) {
      throw new BusinessRuleError(
        QuoteError.DuplicateProduct,
        'A product appears on a quote at most once',
      );
    }
    const lines = quantities
      .map((line) => priceLine(line))
      .sort((a, b) => PRODUCTS.indexOf(a.product) - PRODUCTS.indexOf(b.product));
    this.props.lines = lines;
    this.props.yearlyTotalCents = lines.reduce((sum, line) => sum + line.listPriceCents, 0);
    this.props.updatedAt = now;
  }

  /** Signs the draft: it becomes read-only and gives a contract starting today. */
  sign(now: Date): Contract {
    this.assertDraft();
    if (this.props.lines.length === 0) {
      throw new BusinessRuleError(QuoteError.Empty, 'A quote needs a product to be signed');
    }
    this.props.status = 'signed';
    this.props.updatedAt = now;
    return Contract.start(
      {
        quoteId: this.id,
        companyId: this.props.companyId,
        lines: this.props.lines,
        yearlyTotalCents: this.props.yearlyTotalCents,
      },
      startOfDayUtc(now),
    );
  }
}
