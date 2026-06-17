import type { SafetyClass } from '@open-aec/shared-types';

export interface ToolMetadata {
  name: string;
  purpose: string;
  operation: string;
  prerequisites: string[];
  safetyClass: SafetyClass;
  units: string;
  coordinateSystem: string;
  supportedAdapters: string[];
  versionRequirements: string;
  sideEffects: string[];
  requiresApproval: boolean;
  requiredCapabilities: string[];
  example: Record<string, unknown>;
}

export const toolCatalog: ToolMetadata[] = [
  {
    name: 'aec.system.list_applications', purpose: 'List connected AEC applications and adapter health.', operation: 'Reads the live adapter registry.',
    prerequisites: [], safetyClass: 'READ_ONLY', units: 'none', coordinateSystem: 'none', supportedAdapters: ['*'], versionRequirements: 'Adapter contract 0.1',
    sideEffects: [], requiresApproval: false, requiredCapabilities: ['system.read'], example: {}
  },
  {
    name: 'aec.system.list_capabilities', purpose: 'Report verified runtime capabilities for the connected adapter.', operation: 'Reads negotiated capability flags.',
    prerequisites: ['Connected adapter'], safetyClass: 'READ_ONLY', units: 'none', coordinateSystem: 'none', supportedAdapters: ['*'], versionRequirements: 'Adapter contract 0.1',
    sideEffects: [], requiresApproval: false, requiredCapabilities: ['system.read'], example: {}
  },
  {
    name: 'aec.document.list', purpose: 'List open documents without returning full drawing contents.', operation: 'Reads bounded document metadata.',
    prerequisites: ['Connected adapter'], safetyClass: 'READ_ONLY', units: 'Returned per document', coordinateSystem: 'Returned per document', supportedAdapters: ['*'], versionRequirements: 'Adapter contract 0.1',
    sideEffects: [], requiresApproval: false, requiredCapabilities: ['document.read'], example: { limit: 50 }
  },
  {
    name: 'aec.document.get_active', purpose: 'Read metadata for the active document.', operation: 'Resolves the active host document and returns metadata.',
    prerequisites: ['An open active document'], safetyClass: 'READ_ONLY', units: 'Returned from document', coordinateSystem: 'Returned from document', supportedAdapters: ['*'], versionRequirements: 'Adapter contract 0.1',
    sideEffects: [], requiresApproval: false, requiredCapabilities: ['document.read'], example: {}
  },
  {
    name: 'aec.document.get_metadata', purpose: 'Read one document by stable document identifier.', operation: 'Reads document metadata only.',
    prerequisites: ['Known documentId'], safetyClass: 'READ_ONLY', units: 'Returned from document', coordinateSystem: 'Returned from document', supportedAdapters: ['*'], versionRequirements: 'Adapter contract 0.1',
    sideEffects: [], requiresApproval: false, requiredCapabilities: ['document.read'], example: { documentId: 'fake-doc-1' }
  },
  {
    name: 'aec.geometry.create_line_plan', purpose: 'Validate and preview a typed line-creation operation.', operation: 'Creates an expiring change plan; it does not edit the host document.',
    prerequisites: ['Open writable document', 'Explicit length units', 'Expected document revision'], safetyClass: 'CALCULATION', units: 'Explicit length unit required', coordinateSystem: 'Explicit CRS or documented document-local coordinates', supportedAdapters: ['fake'], versionRequirements: 'geometry.create.line capability',
    sideEffects: ['Stores an in-memory expiring plan'], requiresApproval: false, requiredCapabilities: ['geometry.create.line'],
    example: { start: { x: 0, y: 0, z: 0 }, end: { x: 10, y: 0, z: 0 }, units: 'm', layer: 'ROAD', dryRun: true, planOnly: true, requireApproval: true, transactionName: 'Create road baseline', expectedDocumentId: 'fake-doc-1', expectedRevision: 0, idempotencyKey: 'example-line-0001', rollbackOnFailure: true }
  },
  {
    name: 'aec.transaction.approve_change_plan', purpose: 'Record an explicit, time-limited operator approval for a reviewed plan.', operation: 'Issues a single-plan approval token.',
    prerequisites: ['Assisted or automation mode', 'Unexpired plan'], safetyClass: 'ADMINISTRATIVE', units: 'inherited from plan', coordinateSystem: 'inherited from plan', supportedAdapters: ['*'], versionRequirements: 'Safety engine 0.1',
    sideEffects: ['Creates an expiring approval record'], requiresApproval: false, requiredCapabilities: [], example: { planId: '00000000-0000-4000-8000-000000000000', approvedBy: 'responsible-engineer' }
  },
  {
    name: 'aec.transaction.execute_change_plan', purpose: 'Execute exactly one approved plan through the native adapter transaction.', operation: 'Checks approval, revision, idempotency, limits, and document lock before dispatch.',
    prerequisites: ['Approved unexpired plan', 'Matching document revision'], safetyClass: 'REVERSIBLE_WRITE', units: 'inherited from plan', coordinateSystem: 'inherited from plan', supportedAdapters: ['fake'], versionRequirements: 'Native transaction capability',
    sideEffects: ['Creates host objects', 'Advances document revision'], requiresApproval: true, requiredCapabilities: ['transaction.write'], example: { planId: '00000000-0000-4000-8000-000000000000', approvalToken: '<returned only by explicit approval>' }
  },
  {
    name: 'aec.validation.run', purpose: 'Run enabled, versioned advisory rules against one document.', operation: 'Reads bounded object summaries and evaluates rules.',
    prerequisites: ['Known documentId'], safetyClass: 'CALCULATION', units: 'Rule-specific', coordinateSystem: 'Read from document', supportedAdapters: ['*'], versionRequirements: 'validation.read capability',
    sideEffects: ['Stores the latest in-memory report'], requiresApproval: false, requiredCapabilities: ['validation.read'], example: { documentId: 'fake-doc-1' }
  }
];

export function toolsForCapabilities(capabilities: Record<string, boolean>): ToolMetadata[] {
  return toolCatalog.filter((tool) => tool.requiredCapabilities.every((capability) => capabilities[capability] === true));
}

