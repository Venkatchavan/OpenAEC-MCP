import { PolicySchema, CreateLineInputSchema } from '@open-aec/contracts';
import { FakeAdapter } from '@open-aec/test-fixtures';
import { describe, expect, it } from 'vitest';
import { SafetyEngine } from './index.js';

function input(revision = 0, key = 'safety-test-line-0001') {
  return CreateLineInputSchema.parse({
    start: { x: 0, y: 0, z: 0 }, end: { x: 10, y: 5, z: 0 }, units: 'm', layer: 'ROAD',
    dryRun: true, planOnly: true, requireApproval: true, transactionName: 'Test line', expectedDocumentId: 'fake-doc-1',
    expectedRevision: revision, idempotencyKey: key, rollbackOnFailure: true
  });
}

function engine(mode: 'inspect' | 'assisted' = 'assisted') {
  return new SafetyEngine(PolicySchema.parse({ mode, allowedAdapters: ['fake'], allowedToolGroups: ['aec.geometry'], approvalTtlMs: 60_000 }));
}

describe('SafetyEngine', () => {
  it('blocks write approval in default inspect mode', () => {
    const safety = engine('inspect');
    const plan = safety.createLinePlan(input(), new FakeAdapter());
    expect(() => safety.approve(plan.planId, 'engineer')).toThrow(/Inspect mode/);
  });

  it('requires approval and executes an approved plan once', async () => {
    const adapter = new FakeAdapter();
    const safety = engine();
    const plan = safety.createLinePlan(input(), adapter);
    await expect(safety.execute(plan.planId, 'not-valid', adapter)).rejects.toThrow(/approval/i);
    const approval = safety.approve(plan.planId, 'engineer');
    const first = await safety.execute(plan.planId, approval.approvalToken, adapter);
    expect(first.status).toBe('completed');
    expect(first.revisionAfter).toBe(1);
    const replayPlan = safety.createLinePlan(input(), adapter);
    const replayApproval = safety.approve(replayPlan.planId, 'engineer');
    const replay = await safety.execute(replayPlan.planId, replayApproval.approvalToken, adapter);
    expect(replay.status).toBe('already_completed');
    expect((await adapter.listObjects('fake-doc-1'))).toHaveLength(1);
  });

  it('rejects a stale document revision', async () => {
    const adapter = new FakeAdapter();
    const safety = engine();
    const first = safety.createLinePlan(input(0, 'stale-first-0001'), adapter);
    const firstApproval = safety.approve(first.planId, 'engineer');
    await safety.execute(first.planId, firstApproval.approvalToken, adapter);
    const stale = safety.createLinePlan(input(0, 'stale-second-0002'), adapter);
    const approval = safety.approve(stale.planId, 'engineer');
    await expect(safety.execute(stale.planId, approval.approvalToken, adapter)).rejects.toThrow(/Expected document revision/);
  });

  it('rolls back the fake transaction after an injected failure', async () => {
    const adapter = new FakeAdapter();
    adapter.failNextWrite = true;
    const safety = engine();
    const plan = safety.createLinePlan(input(0, 'rollback-test-0001'), adapter);
    const approval = safety.approve(plan.planId, 'engineer');
    await expect(safety.execute(plan.planId, approval.approvalToken, adapter)).rejects.toThrow(/rolled back/);
    expect((await adapter.getDocument('fake-doc-1')).revision).toBe(0);
    expect(await adapter.listObjects('fake-doc-1')).toHaveLength(0);
  });
});
