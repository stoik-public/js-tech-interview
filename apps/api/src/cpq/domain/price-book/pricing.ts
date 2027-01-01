import {
  computeListPrice,
  type PricedLine,
  type ProductQuantity,
} from 'src/cpq/domain/price-book/list-price';
import { PRICE_BOOK } from 'src/cpq/domain/price-book/price-book';
import { viewOf, type PriceBookView } from 'src/cpq/domain/price-book/price-book-view';

// The only place that decides which price book is in force.

/** A product at its list price under the price book in force. */
export const priceLine = (line: ProductQuantity): PricedLine => computeListPrice(line, PRICE_BOOK);

/** What an AE can sell under the price book in force. */
export const currentPriceBook = (): PriceBookView => viewOf(PRICE_BOOK);
