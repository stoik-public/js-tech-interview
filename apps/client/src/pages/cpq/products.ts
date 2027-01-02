import type { Product } from '../../lib/types';

export const PRODUCTS: Product[] = ['mdr', 'email_security', 'human_security'];

export const PRODUCT_LABELS: Record<Product, string> = {
  mdr: 'MDR',
  email_security: 'Email Security',
  human_security: 'Human Security',
};

/** What a quantity of the product counts. */
export const PRODUCT_UNITS: Record<Product, { one: string; many: string }> = {
  mdr: { one: 'endpoint', many: 'endpoints' },
  email_security: { one: 'mailbox', many: 'mailboxes' },
  human_security: { one: 'employee', many: 'employees' },
};

const number = new Intl.NumberFormat('en-GB');

/** 1000 -> "1,000" */
export const formatNumber = (value: number) => number.format(value);

/** `mdr, 80` -> "80 endpoints" */
export const formatQuantity = (product: Product, quantity: number) => {
  const { one, many } = PRODUCT_UNITS[product];
  return `${formatNumber(quantity)} ${quantity === 1 ? one : many}`;
};
