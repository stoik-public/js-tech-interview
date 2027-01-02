import type { INestApplication } from '@nestjs/common';
import request from 'supertest';

import type { Db } from 'src/core/infra/db/database';
import * as tables from 'src/cpq/infra/db/schema';

import { createTestApp } from './helpers';

describe('CPQ (e2e)', () => {
  let app: INestApplication;
  let db: Db;
  let quoteId: string;

  const api = () => request(app.getHttpServer());
  const lines = [
    { product: 'mdr', quantity: 80 },
    { product: 'email_security', quantity: 120 },
  ];
  const openQuote = async (companyName: string): Promise<string> =>
    (await api().post('/api/cpq/quotes').send({ companyName }).expect(201)).body.id;

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
  });
  beforeEach(async () => {
    quoteId = await openQuote('Acme Logistics');
  });
  afterAll(() => app.close());

  it('opens an empty draft quote', async () => {
    const { body } = await api().get(`/api/cpq/quotes/${quoteId}`).expect(200);

    expect(body).toMatchObject({
      status: 'draft',
      lines: [],
      yearlyTotalCents: 0,
      company: { name: 'Acme Logistics' },
      contractId: null,
    });
  });

  it('rejects an invalid body', async () => {
    await api().post('/api/cpq/quotes').send({ companyName: ' ' }).expect(400);
    await api()
      .put(`/api/cpq/quotes/${quoteId}`)
      .send({ lines: [{ product: 'antivirus', quantity: 1 }] })
      .expect(400);
  });

  it('saves the lines of a quote and prices them', async () => {
    const { body } = await api().put(`/api/cpq/quotes/${quoteId}`).send({ lines }).expect(200);

    expect(body).toMatchObject({
      lines: [
        {
          product: 'mdr',
          quantity: 80,
          tierUpTo: 250,
          unitPriceCents: 7_000,
          listPriceCents: 560_000,
        },
        { product: 'email_security', quantity: 120, listPriceCents: 300_000 },
      ],
      yearlyTotalCents: 860_000,
    });
    const { body: read } = await api().get(`/api/cpq/quotes/${quoteId}`);
    expect(read).toMatchObject(body);
  });

  it('rejects a quantity that is not sold', async () => {
    const { body } = await api()
      .put(`/api/cpq/quotes/${quoteId}`)
      .send({ lines: [{ product: 'mdr', quantity: 1_001 }] })
      .expect(422);

    expect(body.code).toBe('cpq.priceBook.quantityTooLarge');
  });

  it('lists the draft quotes by company, each with its own lines', async () => {
    await api().put(`/api/cpq/quotes/${quoteId}`).send({ lines }).expect(200);
    await openQuote('Abeille Conseil');

    const { body } = await api().get('/api/cpq/quotes').expect(200);

    expect(body).toEqual([
      expect.objectContaining({
        company: expect.objectContaining({ name: 'Abeille Conseil' }),
        lines: [],
      }),
      {
        id: quoteId,
        company: { id: expect.any(String), name: 'Acme Logistics' },
        lines,
        yearlyTotalCents: 860_000,
      },
    ]);
  });

  it('signs a quote into a contract, then keeps it read-only', async () => {
    await api().put(`/api/cpq/quotes/${quoteId}`).send({ lines }).expect(200);

    const { body: signed } = await api().post(`/api/cpq/quotes/${quoteId}/sign`).expect(201);

    const { body: contract } = await api().get(`/api/cpq/contracts/${signed.id}`).expect(200);
    expect(contract).toMatchObject({
      quoteId,
      company: { name: 'Acme Logistics' },
      lines: [
        { product: 'mdr', quantity: 80, listPriceCents: 560_000 },
        { product: 'email_security', quantity: 120, listPriceCents: 300_000 },
      ],
      yearlyTotalCents: 860_000,
    });
    const { body: quote } = await api().get(`/api/cpq/quotes/${quoteId}`);
    expect(quote).toMatchObject({ status: 'signed', contractId: signed.id });
    await api().put(`/api/cpq/quotes/${quoteId}`).send({ lines: [] }).expect(409);
    await api().post(`/api/cpq/quotes/${quoteId}/sign`).expect(409);
    expect((await api().get('/api/cpq/quotes')).body).toEqual([]);
    expect((await api().get('/api/cpq/contracts')).body).toEqual([
      expect.objectContaining({ id: signed.id, yearlyTotalCents: 860_000 }),
    ]);
  });

  it('refuses to sign an empty quote', async () => {
    const { body } = await api().post(`/api/cpq/quotes/${quoteId}/sign`).expect(422);

    expect(body.code).toBe('cpq.quote.empty');
  });

  it('signs a quote once when two requests sign it at the same time', async () => {
    await api().put(`/api/cpq/quotes/${quoteId}`).send({ lines }).expect(200);

    const answers = await Promise.all([
      api().post(`/api/cpq/quotes/${quoteId}/sign`),
      api().post(`/api/cpq/quotes/${quoteId}/sign`),
    ]);

    expect(answers.map((answer) => answer.status).sort()).toEqual([201, 409]);
    expect(await db.$count(tables.contract)).toBe(1);
  });

  it('keeps a signed quote and its contract in step when an update races the signature', async () => {
    await api().put(`/api/cpq/quotes/${quoteId}`).send({ lines }).expect(200);

    const [update, signature] = await Promise.all([
      api()
        .put(`/api/cpq/quotes/${quoteId}`)
        .send({ lines: [{ product: 'human_security', quantity: 10 }] }),
      api().post(`/api/cpq/quotes/${quoteId}/sign`),
    ]);

    expect([200, 409]).toContain(update.status);
    expect(signature.status).toBe(201);
    const { body: quote } = await api().get(`/api/cpq/quotes/${quoteId}`);
    const { body: contract } = await api().get(`/api/cpq/contracts/${signature.body.id}`);
    expect(contract.lines).toEqual(quote.lines);
    expect(contract.yearlyTotalCents).toBe(quote.yearlyTotalCents);
  });

  it('shows the price book', async () => {
    const { body } = await api().get('/api/cpq/price-book').expect(200);

    expect(body.products[0]).toEqual({
      product: 'mdr',
      tiers: [
        { minQuantity: 1, maxQuantity: 50, unitPriceCents: 8_000 },
        { minQuantity: 51, maxQuantity: 250, unitPriceCents: 7_000 },
        { minQuantity: 251, maxQuantity: 1_000, unitPriceCents: 6_000 },
      ],
    });
  });

  it('answers 404 for an unknown quote or contract', async () => {
    expect((await api().get('/api/cpq/quotes/unknown').expect(404)).body.code).toBe(
      'cpq.quote.notFound',
    );
    expect((await api().get('/api/cpq/contracts/unknown').expect(404)).body.code).toBe(
      'cpq.contract.notFound',
    );
  });
});
