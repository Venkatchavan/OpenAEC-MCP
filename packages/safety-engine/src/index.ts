import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import type { AecAdapter, Approval, ChangePlan, CreateLineInput, ExecutionResult, Policy } from '@open-aec/contracts';
import { assertNonZeroLine } from '@open-aec/geometry';
import { AecError } from '@open-aec/shared-types';

interface ApprovalRecord {
  hash: Buffer;
  expiresAt: number;
}

export class SafetyEngine {
  private readonly plans = new Map<string, ChangePlan>();
  private readonly approvals = new Map<string, ApprovalRecord>();
  private readonly completed = new Map<string, ExecutionResult>();
  private readonly locks = new Set<string>();

  constructor(readonly policy: Policy) {}

  createLinePlan(input: CreateLineInput, adapter: AecAdapter): ChangePlan {
    this.assertToolAllowed('aec.geometry', adapter.id);
    assertNonZeroLine(input.start, input.end);
    const prior = [...this.plans.values()].find((plan) => plan.idempotencyKey === input.idempotencyKey);
    if (prior !== undefined) return prior;

    const now = Date.now();
    const plan: ChangePlan = {
      planId: randomUUID(),
      operationId: input.operationId,
      idempotencyKey: input.idempotencyKey,
      transactionName: input.transactionName,
      adapter: adapter.id,
      documentId: input.expectedDocumentId,
      expectedRevision: input.expectedRevision,
      safetyClass: 'REVERSIBLE_WRITE',
      status: 'pending_approval',
      operation: 'geometry.create_line',
      objectsToCreate: 1,
      objectsToModify: 0,
      objectsToDelete: 0,
      expectedUnits: input.units,
      coordinateSystem: input.coordinateSystem ?? null,
      estimatedAffectedObjectCount: 1,
      expectedFilesChanged: [],
      warnings: input.coordinateSystem === undefined ? ['Coordinates use document-local axes because no CRS was supplied.'] : [],
      requiredApprovals: ['Explicit approval by an identified operator'],
      rollbackStrategy: 'Host-native transaction rollback; fake adapter restores its pre-operation snapshot.',
      details: { start: input.start, end: input.end, layer: input.layer },
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + this.policy.approvalTtlMs).toISOString()
    };
    this.assertPlanWithinLimits(plan);
    this.plans.set(plan.planId, plan);
    return plan;
  }

  getPlan(planId: string): ChangePlan {
    const plan = this.plans.get(planId);
    if (plan === undefined) {
      throw new AecError({ code: 'OBJECT_NOT_FOUND', message: 'Change plan was not found.', recoverable: true, suggestedAction: 'Create a new change plan.' });
    }
    this.assertNotExpired(plan);
    return plan;
  }

  approve(planId: string, approvedBy: string): Approval {
    const plan = this.getPlan(planId);
    if (this.policy.mode === 'inspect') {
      throw new AecError({
        code: 'PERMISSION_DENIED',
        message: 'Inspect mode does not permit approving write operations.',
        recoverable: true,
        suggestedAction: 'An administrator must explicitly switch the server to assisted mode.'
      });
    }
    const token = randomBytes(32).toString('base64url');
    const expiresAt = Math.min(Date.parse(plan.expiresAt), Date.now() + this.policy.approvalTtlMs);
    this.approvals.set(planId, { hash: this.hashToken(token), expiresAt });
    const approved: ChangePlan = { ...plan, status: 'approved', approvalExpiresAt: new Date(expiresAt).toISOString() };
    this.plans.set(planId, approved);
    return { planId, approvedBy, approvalToken: token, expiresAt: new Date(expiresAt).toISOString() };
  }

  async execute(planId: string, approvalToken: string, adapter: AecAdapter): Promise<ExecutionResult> {
    const plan = this.getPlan(planId);
    const existing = this.completed.get(plan.idempotencyKey);
    if (existing !== undefined) return { ...existing, status: 'already_completed' };
    this.verifyApproval(plan, approvalToken);
    if (this.locks.has(plan.documentId)) {
      throw new AecError({ code: 'DOCUMENT_LOCKED', message: 'Another write is active for this document.', recoverable: true, retryable: true, suggestedAction: 'Wait for the active operation to complete and retry.' });
    }
    const document = await adapter.getDocument(plan.documentId);
    if (document.revision !== plan.expectedRevision) {
      throw new AecError({
        code: 'DOCUMENT_CHANGED',
        message: `Expected document revision ${String(plan.expectedRevision)}, but found ${String(document.revision)}.`,
        recoverable: true,
        suggestedAction: 'Inspect the changed document and create a fresh change plan.',
        documentId: plan.documentId,
        operationId: plan.operationId,
        adapter: adapter.id
      });
    }

    this.locks.add(plan.documentId);
    this.plans.set(planId, { ...plan, status: 'executing' });
    try {
      const result = await this.withTimeout(adapter.executeChange(plan), plan, adapter.id);
      this.completed.set(plan.idempotencyKey, result);
      this.plans.set(planId, { ...plan, status: 'completed' });
      return result;
    } catch (error) {
      this.plans.set(planId, { ...plan, status: 'failed' });
      throw error;
    } finally {
      this.locks.delete(plan.documentId);
      this.approvals.delete(planId);
    }
  }

  private assertToolAllowed(group: string, adapter: string): void {
    if (!this.policy.allowedAdapters.includes(adapter) || !this.policy.allowedToolGroups.includes(group)) {
      throw new AecError({ code: 'PERMISSION_DENIED', message: 'Policy does not allow this adapter or tool group.', suggestedAction: 'Ask an administrator to review the safety policy.' });
    }
  }

  private assertPlanWithinLimits(plan: ChangePlan): void {
    if (plan.estimatedAffectedObjectCount > this.policy.maxObjectsPerWrite || plan.objectsToDelete > this.policy.maxObjectsPerDelete) {
      throw new AecError({ code: 'PERMISSION_DENIED', message: 'Change plan exceeds configured object limits.', recoverable: true, suggestedAction: 'Reduce the batch size or ask an administrator to adjust the policy.' });
    }
  }

  private assertNotExpired(plan: ChangePlan): void {
    if (Date.parse(plan.expiresAt) <= Date.now()) {
      this.plans.set(plan.planId, { ...plan, status: 'expired' });
      throw new AecError({ code: 'USER_APPROVAL_REQUIRED', message: 'The change plan has expired.', recoverable: true, suggestedAction: 'Create and review a fresh change plan.', operationId: plan.operationId });
    }
  }

  private verifyApproval(plan: ChangePlan, token: string): void {
    const approval = this.approvals.get(plan.planId);
    const supplied = this.hashToken(token);
    if (approval === undefined || approval.expiresAt <= Date.now() || supplied.length !== approval.hash.length || !timingSafeEqual(supplied, approval.hash)) {
      throw new AecError({ code: 'USER_APPROVAL_REQUIRED', message: 'A valid, unexpired approval is required.', recoverable: true, suggestedAction: 'Review and explicitly approve the current change plan.', operationId: plan.operationId });
    }
  }

  private hashToken(token: string): Buffer {
    return createHash('sha256').update(token).digest();
  }

  private async withTimeout<T>(promise: Promise<T>, plan: ChangePlan, adapter: string): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => reject(new AecError({
        code: 'OPERATION_TIMEOUT', message: 'Operation exceeded the configured time limit.', recoverable: true, retryable: true,
        suggestedAction: 'Inspect host state before retrying.', operationId: plan.operationId, adapter, documentId: plan.documentId
      })), this.policy.maxOperationDurationMs);
    });
    try {
      return await Promise.race([promise, timeout]);
    } finally {
      if (timer !== undefined) clearTimeout(timer);
    }
  }
}
