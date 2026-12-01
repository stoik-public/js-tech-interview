import { ProtectFixture } from 'src/protect/tests/fixtures/protect.fixture';

describe('RunRecoveryPlanUseCase', () => {
  let fixture: ProtectFixture;

  beforeEach(() => {
    fixture = new ProtectFixture();
  });

  it('changes nothing when every level matches its breakdown', async () => {
    const { reportId } = await fixture.givenADraftReport();
    const report = fixture.report(reportId);

    await expect(fixture.runRecoveryPlan.execute()).resolves.toEqual({
      reports: 1,
      changedLevels: 0,
    });
    expect(fixture.report(reportId)).toEqual(report);
  });

  it('puts back the level of its breakdown, in a published report too', async () => {
    const { reportId } = await fixture.givenADraftReport();
    await fixture.publishReport.execute({ reportId });
    const published = structuredClone(fixture.report(reportId));
    fixture.report(reportId).result.level = 'Good';
    fixture.clock.current = new Date('2026-04-01T08:00:00Z');

    await expect(fixture.runRecoveryPlan.execute()).resolves.toEqual({
      reports: 1,
      changedLevels: 1,
    });
    expect(fixture.report(reportId)).toEqual({
      ...published,
      updatedAt: new Date('2026-04-01T08:00:00Z'),
    });
  });
});
