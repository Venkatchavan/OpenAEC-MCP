import { randomUUID } from 'node:crypto';
import type { AecAdapter, AecObject, ApplicationInfo, CapabilitySet, ChangePlan, DocumentInfo, ExecutionResult } from '@open-aec/contracts';
import { AecError } from '@open-aec/shared-types';

export class FakeAdapter implements AecAdapter {
  readonly id = 'fake';
  private readonly objects = new Map<string, AecObject[]>();
  private readonly documents = new Map<string, DocumentInfo>();
  failNextWrite = false;

  constructor() {
    const document: DocumentInfo = {
      application: 'fake', adapter: this.id, documentId: 'fake-doc-1', name: 'Synthetic Site Plan', path: null,
      active: true, readOnly: false, revision: 0,
      units: { length: 'm', area: 'm2', volume: 'm3', angle: 'degrees', slope: 'percent', source: 'document' },
      coordinateSystem: { authority: 'EPSG', code: '32643', name: 'WGS 84 / UTM zone 43N', axisOrder: 'xy' }, modified: false
    };
    this.documents.set(document.documentId, document);
    this.objects.set(document.documentId, []);
  }

  async listApplications(): Promise<ApplicationInfo[]> {
    return [{ application: 'fake', adapter: this.id, applicationVersion: '1.0.0', pluginVersion: '0.1.0', status: 'ready', connectedAt: new Date(0).toISOString() }];
  }

  async listCapabilities(): Promise<CapabilitySet> {
    return {
      adapter: this.id, applicationVersion: '1.0.0', pluginVersion: '0.1.0',
      capabilities: { 'system.read': true, 'document.read': true, 'geometry.create.line': true, 'transaction.write': true, 'validation.read': true, 'pressureNetwork.create': false }
    };
  }

  async listDocuments(): Promise<DocumentInfo[]> {
    return [...this.documents.values()].map((document) => structuredClone(document));
  }

  async getActiveDocument(): Promise<DocumentInfo> {
    const document = [...this.documents.values()].find((candidate) => candidate.active);
    if (document === undefined) throw new AecError({ code: 'DOCUMENT_NOT_ACTIVE', message: 'No document is active.', recoverable: true, suggestedAction: 'Activate an open document.' });
    return structuredClone(document);
  }

  async getDocument(documentId: string): Promise<DocumentInfo> {
    const document = this.documents.get(documentId);
    if (document === undefined) throw new AecError({ code: 'DOCUMENT_NOT_FOUND', message: 'Document was not found.', recoverable: true, suggestedAction: 'Call aec.document.list and use a returned documentId.', documentId, adapter: this.id });
    return structuredClone(document);
  }

  async listObjects(documentId: string): Promise<AecObject[]> {
    await this.getDocument(documentId);
    return structuredClone(this.objects.get(documentId) ?? []);
  }

  async executeChange(plan: ChangePlan): Promise<ExecutionResult> {
    const document = await this.getDocument(plan.documentId);
    const before = structuredClone(this.objects.get(plan.documentId) ?? []);
    try {
      if (this.failNextWrite) {
        this.failNextWrite = false;
        throw new Error('Injected adapter failure');
      }
      const now = new Date().toISOString();
      const start = plan.details['start'] as { x: number; y: number; z: number };
      const end = plan.details['end'] as { x: number; y: number; z: number };
      const length = Math.hypot(end.x - start.x, end.y - start.y, end.z - start.z);
      const object: AecObject = {
        application: 'fake', adapter: this.id, documentId: plan.documentId, objectId: randomUUID(), stableHandle: randomUUID().slice(0, 12).toUpperCase(),
        objectType: 'Line', layer: String(plan.details['layer']), geometrySummary: `line length=${String(length)} ${plan.expectedUnits}`,
        coordinateSystem: plan.coordinateSystem, units: { length: plan.expectedUnits, angle: 'degrees', slope: 'percent', source: 'explicit' },
        created: now, modified: now, warnings: [], sourceOperationId: plan.operationId
      };
      this.objects.set(plan.documentId, [...before, object]);
      const updated: DocumentInfo = { ...document, revision: document.revision + 1, modified: true };
      this.documents.set(plan.documentId, updated);
      return {
        operationId: plan.operationId, planId: plan.planId, status: 'completed', adapter: this.id, documentId: plan.documentId,
        revisionBefore: document.revision, revisionAfter: updated.revision, affectedObjectCount: 1, createdObjects: [object], rollbackStatus: 'not_required', warnings: []
      };
    } catch (error) {
      this.objects.set(plan.documentId, before);
      this.documents.set(plan.documentId, document);
      void error;
      throw new AecError({ code: 'TRANSACTION_FAILED', message: 'The fake transaction failed and was rolled back.', recoverable: true, retryable: true, suggestedAction: 'Inspect the audit event and retry with a fresh plan if appropriate.', adapter: this.id, documentId: plan.documentId, operationId: plan.operationId });
    }
  }
}
