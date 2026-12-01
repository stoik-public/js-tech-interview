import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { ProtectCompanyListItem, SecurityLevel } from '../../lib/types';
import { fakeApi, ok } from '../../test/fake-api';
import { report } from '../../test/protect-fixtures';
import { createQueryClient, pageWrapper } from '../../test/providers';
import { CompaniesPage } from './CompaniesPage';

const acme = (level: SecurityLevel): ProtectCompanyListItem => ({
  id: 'company-1',
  name: 'Acme Logistics',
  createdAt: '2025-10-01T00:00:00.000Z',
  latestReport: report({ score: 45, level }),
  draft: null,
});

describe('the disaster recovery plan', () => {
  it('recomputes the levels once confirmed, and shows the recomputed ones', async () => {
    let level: SecurityLevel = 'Good';
    const api = fakeApi({
      'GET /protect/companies': () => ok([acme(level)]),
      'POST /protect/reports/recovery-plan': () => {
        level = 'Weak';
        return ok({ reports: 3, changedLevels: 1 });
      },
    });
    render(<CompaniesPage />, { wrapper: pageWrapper(createQueryClient()) });
    const user = userEvent.setup();
    const row = await screen.findByRole('row', { name: /Acme Logistics/ });
    expect(within(row).getByText('Good')).toBeDefined();

    await user.click(screen.getByRole('button', { name: 'Disaster recovery plan' }));
    expect(api.callsTo('POST /protect/reports/recovery-plan')).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: 'Recompute levels' }));

    expect(await screen.findByText('3 reports recomputed, 1 level changed')).toBeDefined();
    expect(await within(row).findByText('Weak')).toBeDefined();
    expect(api.callsTo('POST /protect/reports/recovery-plan')).toHaveLength(1);
  });
});
