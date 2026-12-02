import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';

import { fakeApi, ok, type Reply } from '../../../test/fake-api';
import { companyDetail, draftReport, report, scale } from '../../../test/protect-fixtures';
import { createQueryClient, pageWrapper } from '../../../test/providers';
import { CompanyPage } from './CompanyPage';

function renderCompanyPage(route = '/protect/companies/company-1') {
  render(
    <Routes>
      <Route path="/protect/companies/:companyId" element={<CompanyPage />} />
    </Routes>,
    { wrapper: pageWrapper(createQueryClient(), route) },
  );
  return { user: userEvent.setup() };
}

const withOpenDraft = '/protect/companies/company-1?draft';
const drawer = () => screen.getByRole('dialog', { name: 'Draft report · Acme Logistics' });
const scoreCard = () => within(drawer()).getByRole('complementary', { name: 'Score' });
// The first term: "Security score" is also the last line of the breakdown.
const figure = (term: string) =>
  within(scoreCard()).getAllByText(term, { selector: 'dt' })[0]?.nextElementSibling?.textContent;
const publishButton = () => within(scoreCard()).getByRole('button', { name: 'Publish report' });

describe('a company with a draft report', () => {
  it('shows its published reports, and flags the draft without its score', async () => {
    fakeApi({
      'GET /scoring/scale': () => ok(scale()),
      'GET /protect/companies/company-1': () => ok(companyDetail()),
    });

    renderCompanyPage();

    expect(
      await screen.findByText('A draft report is in progress. It is not sent to the client yet.'),
    ).toBeDefined();
    expect(screen.getByRole('button', { name: 'Edit draft report' })).toBeDefined();
    expect(screen.getByRole('heading', { name: 'Published reports' })).toBeDefined();
    expect(screen.getByRole('link', { name: 'Nov 2026: 45, Weak' })).toBeDefined();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByText('55')).toBeNull();
  });

  it('opens the draft in a drawer, with its score line by line', async () => {
    fakeApi({
      'GET /scoring/scale': () => ok(scale()),
      'GET /protect/companies/company-1': () => ok(companyDetail()),
      'GET /protect/companies/company-1/draft-report': () => ok(draftReport()),
    });
    const { user } = renderCompanyPage();

    await user.click(await screen.findByRole('button', { name: 'Edit draft report' }));

    await waitFor(() => expect(figure('Security score')).toBe('55'));
    expect(figure('Security level')).toBe('Weak');
    expect(within(scoreCard()).getAllByText('−20', { selector: 'dd' })).toHaveLength(2);
    expect(within(scoreCard()).getByText('3, tier up to 5')).toBeDefined();
    expect(
      within(drawer()).getByText('Not sent to the client yet. Changes are saved automatically.'),
    ).toBeDefined();
  });

  it('re-scores the draft when a signal changes, and cannot be published meanwhile', async () => {
    let release: (reply: Reply) => void = () => {};
    const saving = new Promise<Reply>((done) => (release = done));
    const api = fakeApi({
      'GET /scoring/scale': () => ok(scale()),
      'GET /protect/companies/company-1': () => ok(companyDetail()),
      'GET /protect/companies/company-1/draft-report': () => ok(draftReport()),
      'PUT /protect/reports/report-1': () => saving,
    });
    const { user } = renderCompanyPage(withOpenDraft);
    const leaked = await screen.findByRole('textbox', { name: 'Leaked passwords' });

    await user.clear(leaked);
    await user.type(leaked, '0');
    await waitFor(() => expect(publishButton().getAttribute('aria-disabled')).toBe('true'));
    await user.click(publishButton());
    expect(screen.queryByRole('dialog', { name: 'Publish this report?' })).toBeNull();

    release(ok(draftReport({ score: 75, level: 'Good', updatedAt: '2026-11-21T10:00:00.000Z' })));

    await waitFor(() => expect(publishButton().getAttribute('aria-disabled')).toBe('false'));
    expect(figure('Security score')).toBe('75');
    expect(figure('Security level')).toBe('Good');
    expect(api.callsTo('PUT /protect/reports/report-1').at(-1)?.body).toEqual({
      phishingClickRatePct: 18,
      leakedPasswords: 0,
      unhandledAlerts: 2,
    });
  });

  it('does not send a signal out of range, and says why next to the field', async () => {
    const api = fakeApi({
      'GET /scoring/scale': () => ok(scale()),
      'GET /protect/companies/company-1': () => ok(companyDetail()),
      'GET /protect/companies/company-1/draft-report': () => ok(draftReport()),
    });
    const { user } = renderCompanyPage(withOpenDraft);
    const rate = await screen.findByRole('textbox', { name: 'Phishing click rate' });

    await user.clear(rate);
    await user.type(rate, '150');
    await user.tab();

    expect(await screen.findByText('Enter a percentage up to 100')).toBeDefined();
    expect(publishButton().getAttribute('aria-disabled')).toBe('true');
    expect(api.callsTo('PUT /protect/reports/report-1')).toHaveLength(0);
  });

  it('is published after confirmation, which closes the drawer and lists it', async () => {
    let published = false;
    const api = fakeApi({
      'GET /scoring/scale': () => ok(scale()),
      'GET /protect/companies/company-1': () =>
        ok(
          published
            ? companyDetail({
                hasDraft: false,
                reports: [report({ id: 'report-1', score: 55 }), report({ id: 'report-0' })],
              })
            : companyDetail(),
        ),
      'GET /protect/companies/company-1/draft-report': () => ok(draftReport()),
      'POST /protect/reports/report-1/publish': () => {
        published = true;
        return ok(draftReport({ status: 'published', publishedAt: '2026-11-25T10:00:00.000Z' }));
      },
    });
    const { user } = renderCompanyPage(withOpenDraft);
    await screen.findByRole('textbox', { name: 'Leaked passwords' });

    await user.click(publishButton());
    const dialog = screen.getByRole('dialog', { name: 'Publish this report?' });
    expect(api.callsTo('POST /protect/reports/report-1/publish')).toHaveLength(0);
    await user.click(within(dialog).getByRole('button', { name: 'Publish report' }));

    expect(await screen.findByText('Report published')).toBeDefined();
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Draft report · Acme Logistics' })).toBeNull(),
    );
    expect(await screen.findByRole('button', { name: 'New draft report' })).toBeDefined();
    expect(
      screen.queryByText('A draft report is in progress. It is not sent to the client yet.'),
    ).toBeNull();
  });
});

describe('a company without a draft report', () => {
  it('creates one and opens it in the drawer', async () => {
    let created = false;
    const api = fakeApi({
      'GET /scoring/scale': () => ok(scale()),
      'GET /protect/companies/company-1': () => ok(companyDetail({ hasDraft: created })),
      'POST /protect/companies/company-1/draft-report': () => {
        created = true;
        return ok(draftReport());
      },
      'GET /protect/companies/company-1/draft-report': () => ok(draftReport()),
    });
    const { user } = renderCompanyPage();

    await user.click(await screen.findByRole('button', { name: 'New draft report' }));

    expect(await screen.findByText('Draft report started')).toBeDefined();
    await waitFor(() => expect(figure('Security score')).toBe('55'));
    expect(api.callsTo('POST /protect/companies/company-1/draft-report')).toHaveLength(1);
  });
});
