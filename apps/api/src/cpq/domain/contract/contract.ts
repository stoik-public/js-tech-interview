import { addMonthsUtc } from 'src/core/domain/dates';
import { Entity } from 'src/core/domain/entity';
import type { PricedLine } from 'src/cpq/domain/price-book/list-price';

export type ContractProps = {
  quoteId: string;
  companyId: string;
  startDate: Date;
  endDate: Date;
  lines: PricedLine[];
  yearlyTotalCents: number;
};

/** A signed quote: what the company bought for 12 months. Its lines and prices are copied from the quote. */
export class Contract extends Entity<ContractProps> {
  static start(from: Omit<ContractProps, 'startDate' | 'endDate'>, startDate: Date): Contract {
    return new Contract({
      ...from,
      lines: structuredClone(from.lines),
      startDate,
      endDate: addMonthsUtc(startDate, 12),
    });
  }

  static hydrate(props: ContractProps, id: string): Contract {
    return new Contract(props, id);
  }
}
