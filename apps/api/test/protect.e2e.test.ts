import type { INestApplication } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import request from 'supertest';

import type { Db } from 'src/core/infra/db/database';
import * as tables from 'src/protect/infra/db/schema';

import { createTestApp } from './helpers';

describe('Protect: draft and published reports (e2e)', () => {
  let app: INestApplication;
  let db: Db;
  let companyId: string;

  const api = () => request(app.getHttpServer());
  const acme = { phishingClickRatePct: 18, leakedPasswords: 3, unhandledAlerts: 2 };

  /** Starts a draft and gives it the signals of Acme Logistics. */
  async function givenADraft(): Promise<string> {
    const { body } = await api()
      .post(`/api/protect/companies/${companyId}/draft-report`)
      .expect(201);
    await api().put(`/api/protect/reports/${body.id}`).send(acme).expect(200);
    return body.id;
  }

  beforeAll(async () => {
    ({ app, db } = await createTestApp());
  });
  beforeEach(async () => {
    [{ id: companyId }] = await db
      .insert(tables.company)
      .values({ name: 'Acme Logistics' })
      .returning({ id: tables.company.id });
  });
  afterAll(() => app.close());

  it('starts a first report with no signals', async () => {
    const { body } = await api()
      .post(`/api/protect/companies/${companyId}/draft-report`)
      .expect(201);

    expect(body).toMatchObject({
      companyId,
      status: 'draft',
      signals: { phishingClickRatePct: 0, leakedPasswords: 0, unhandledAlerts: 0 },
      score: 100,
      level: 'Good',
      publishedAt: null,
    });
    await api().post(`/api/protect/companies/${companyId}/draft-report`).expect(409);
    await api().post('/api/protect/companies/unknown/draft-report').expect(404);
  });

  it('re-scores a draft when its signals change, with a breakdown that adds up', async () => {
    const { body: draft } = await api()
      .post(`/api/protect/companies/${companyId}/draft-report`)
      .expect(201);

    const { body } = await api().put(`/api/protect/reports/${draft.id}`).send(acme).expect(200);

    expect(body).toMatchObject({ signals: acme, score: 55, level: 'Weak' });
    expect(body.scoreBreakdown).toEqual({
      lines: [
        { signal: 'phishingClickRatePct', value: 18, tierUpTo: 30, penalty: 20 },
        { signal: 'leakedPasswords', value: 3, tierUpTo: 5, penalty: 20 },
        { signal: 'unhandledAlerts', value: 2, tierUpTo: 3, penalty: 5 },
      ],
      totalPenalty: 45,
    });
    const { body: read } = await api()
      .get(`/api/protect/companies/${companyId}/draft-report`)
      .expect(200);
    expect(read).toMatchObject({ id: draft.id, score: 55, level: 'Weak' });
    expect(read.scoreBreakdown).toEqual(body.scoreBreakdown);
  });

  it('reads the draft report of a company, only while it is a draft', async () => {
    await api()
      .get(`/api/protect/companies/${companyId}/draft-report`)
      .expect(404)
      .expect(({ body }) => expect(body.code).toBe('protect.report.draftNotFound'));
    await api()
      .get('/api/protect/companies/unknown/draft-report')
      .expect(404)
      .expect(({ body }) => expect(body.code).toBe('protect.company.notFound'));

    const reportId = await givenADraft();
    const { body: detail } = await api().get(`/api/protect/companies/${companyId}`).expect(200);
    expect(detail).toMatchObject({ hasDraft: true, reports: [] });
    expect(detail).not.toHaveProperty('draft');

    await api().post(`/api/protect/reports/${reportId}/publish`).expect(201);
    await api().get(`/api/protect/companies/${companyId}/draft-report`).expect(404);
  });

  it('rejects signals out of range', async () => {
    const reportId = await givenADraft();

    await api()
      .put(`/api/protect/reports/${reportId}`)
      .send({ ...acme, phishingClickRatePct: 101 })
      .expect(400);
    await api()
      .put(`/api/protect/reports/${reportId}`)
      .send({ ...acme, leakedPasswords: -1 })
      .expect(400);
  });

  it('publishes a draft as a report, which is never re-scored', async () => {
    const reportId = await givenADraft();

    const { body: report } = await api()
      .post(`/api/protect/reports/${reportId}/publish`)
      .expect(201);
    expect(report).toMatchObject({ status: 'published', score: 55, level: 'Weak' });
    expect(report.publishedAt).toEqual(expect.any(String));

    const { body } = await api()
      .put(`/api/protect/reports/${reportId}`)
      .send({ phishingClickRatePct: 0, leakedPasswords: 0, unhandledAlerts: 0 })
      .expect(409);
    expect(body.code).toBe('protect.report.published');
    await api().post(`/api/protect/reports/${reportId}/publish`).expect(409);

    const { body: read } = await api().get(`/api/protect/reports/${reportId}`).expect(200);
    expect(read).toMatchObject({
      score: 55,
      level: 'Weak',
      signals: acme,
      company: { id: companyId, name: 'Acme Logistics' },
    });
  });

  it('recomputes the levels from the breakdowns, published reports included', async () => {
    const reportId = await givenADraft();
    await api().post(`/api/protect/reports/${reportId}/publish`).expect(201);
    await db.update(tables.report).set({ level: 'Good' }).where(eq(tables.report.id, reportId));

    const { body } = await api().post('/api/protect/reports/recovery-plan').expect(201);
    expect(body).toEqual({ reports: 1, changedLevels: 1 });

    const { body: read } = await api().get(`/api/protect/reports/${reportId}`).expect(200);
    expect(read).toMatchObject({ status: 'published', score: 55, level: 'Weak' });
    await api()
      .post('/api/protect/reports/recovery-plan')
      .expect(201, { reports: 1, changedLevels: 0 });
  });

  it('starts the next draft from the signals of the latest report', async () => {
    const reportId = await givenADraft();
    await api().post(`/api/protect/reports/${reportId}/publish`).expect(201);

    const { body } = await api()
      .post(`/api/protect/companies/${companyId}/draft-report`)
      .expect(201);

    expect(body).toMatchObject({ status: 'draft', signals: acme, score: 55 });
  });

  it('shows a draft as a report only once published', async () => {
    const reportId = await givenADraft();

    await api().get(`/api/protect/reports/${reportId}`).expect(404);
    await api().get('/api/protect/reports/unknown').expect(404);
  });

  it('lists the companies with their latest published report and whether they have a draft', async () => {
    const first = await givenADraft();
    await api().post(`/api/protect/reports/${first}/publish`).expect(201);
    const { body: second } = await api()
      .post(`/api/protect/companies/${companyId}/draft-report`)
      .expect(201);
    await api()
      .put(`/api/protect/reports/${second.id}`)
      .send({ ...acme, leakedPasswords: 0 })
      .expect(200);
    await db.insert(tables.company).values({ name: 'Zeta Corp' });

    const { body } = await api().get('/api/protect/companies').expect(200);

    expect(body).toEqual([
      expect.objectContaining({
        id: companyId,
        name: 'Acme Logistics',
        latestReport: expect.objectContaining({ id: first, score: 55, level: 'Weak' }),
        hasDraft: true,
      }),
      expect.objectContaining({ name: 'Zeta Corp', latestReport: null, hasDraft: false }),
    ]);
  });

  it('gives the reports of a company, newest first', async () => {
    const first = await givenADraft();
    await api().post(`/api/protect/reports/${first}/publish`).expect(201);
    const { body: second } = await api()
      .post(`/api/protect/companies/${companyId}/draft-report`)
      .expect(201);
    await api().post(`/api/protect/reports/${second.id}/publish`).expect(201);

    const { body } = await api().get(`/api/protect/companies/${companyId}`).expect(200);

    expect(body.hasDraft).toBe(false);
    expect(body.reports.map((report: { id: string }) => report.id)).toEqual([second.id, first]);
    await api().get('/api/protect/companies/unknown').expect(404);
  });

  it('gives the security level legend of the scoring rules in force', async () => {
    const { body } = await api().get('/api/scoring/scale').expect(200);

    expect(body.levels.map((level: { level: string }) => level.level)).toEqual(['Weak', 'Good']);
  });
});
