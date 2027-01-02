import { z } from 'zod';

export const HttpCreateQuoteBodyDto = z.object({
  companyName: z.string().trim().min(1, 'Company name is required').max(200),
});
export type HttpCreateQuoteBodyDto = z.infer<typeof HttpCreateQuoteBodyDto>;
