import { z } from 'zod';

import { PRODUCTS } from 'src/cpq/domain/price-book/price-book';

/** Every line of a draft quote, sent on every change. */
export const HttpUpdateQuoteBodyDto = z.object({
  lines: z.array(z.object({ product: z.enum(PRODUCTS), quantity: z.number().int().positive() })),
});
export type HttpUpdateQuoteBodyDto = z.infer<typeof HttpUpdateQuoteBodyDto>;
