import { CoordinateReferenceSystemSchema } from '@open-aec/coordinate-systems';
import { Point3DSchema } from '@open-aec/geometry';
import { ApplicationKindSchema, OperatingModeSchema, SafetyClassSchema } from '@open-aec/shared-types';
import { LengthUnitSchema, UnitContextSchema } from '@open-aec/units';
import { z } from 'zod';

export const ApplicationInfoSchema = z.object({
  application: ApplicationKindSchema,
  adapter: z.string(),
  applicationVersion: z.string(),
  pluginVersion: z.string(),
  status: z.enum(['ready', 'busy', 'disconnected', 'degraded']),
  connectedAt: z.iso.datetime()
});
export type ApplicationInfo = z.infer<typeof ApplicationInfoSchema>;

export const CapabilitySetSchema = z.object({
  adapter: z.string(),
  applicationVersion: z.string(),
  pluginVersion: z.string(),
  capabilities: z.record(z.string(), z.boolean())
});
export type CapabilitySet = z.infer<typeof CapabilitySetSchema>;

export const DocumentInfoSchema = z.object({
  application: ApplicationKindSchema,
  adapter: z.string(),
  documentId: z.string(),
  name: z.string(),
  path: z.string().nullable(),
  active: z.boolean(),
  readOnly: z.boolean(),
  revision: z.number().int().nonnegative(),
  units: UnitContextSchema,
  coordinateSystem: CoordinateReferenceSystemSchema.nullable(),
  modified: z.boolean()
});
export type DocumentInfo = z.infer<typeof DocumentInfoSchema>;

export const AecObjectSchema = z.object({
  application: ApplicationKindSchema,
  adapter: z.string(),
  documentId: z.string(),
  objectId: z.string(),
  stableHandle: z.string(),
  objectType: z.string(),
  name: z.string().optional(),
  layer: z.string().optional(),
  style: z.string().optional(),
  geometrySummary: z.string().optional(),
  coordinateSystem: CoordinateReferenceSystemSchema.nullable(),
  units: UnitContextSchema,
  created: z.iso.datetime(),
  modified: z.iso.datetime(),
  warnings: z.array(z.string()),
  sourceOperationId: z.string()
});
export type AecObject = z.infer<typeof AecObjectSchema>;

export const WriteControlsSchema = z.object({
  dryRun: z.boolean().default(true),
  planOnly: z.boolean().default(true),
  requireApproval: z.literal(true).default(true),
  transactionName: z.string().min(1).max(120),
  expectedDocumentId: z.string().min(1),
  expectedRevision: z.number().int().nonnegative(),
  idempotencyKey: z.string().min(8).max(200),
  operationId: z.uuid().default(() => crypto.randomUUID()),
  rollbackOnFailure: z.literal(true).default(true)
});
export type WriteControls = z.infer<typeof WriteControlsSchema>;

export const CreateLineInputSchema = WriteControlsSchema.extend({
  start: Point3DSchema,
  end: Point3DSchema,
  units: LengthUnitSchema,
  coordinateSystem: CoordinateReferenceSystemSchema.optional(),
  layer: z.string().min(1).max(255).default('0')
});
export type CreateLineInput = z.infer<typeof CreateLineInputSchema>;

export const ChangePlanSchema = z.object({
  planId: z.uuid(),
  operationId: z.uuid(),
  idempotencyKey: z.string(),
  transactionName: z.string(),
  adapter: z.string(),
  documentId: z.string(),
  expectedRevision: z.number().int().nonnegative(),
  safetyClass: SafetyClassSchema,
  status: z.enum(['pending_approval', 'approved', 'executing', 'completed', 'failed', 'expired']),
  operation: z.enum(['geometry.create_line']),
  objectsToCreate: z.number().int().nonnegative(),
  objectsToModify: z.number().int().nonnegative(),
  objectsToDelete: z.number().int().nonnegative(),
  expectedUnits: LengthUnitSchema,
  coordinateSystem: CoordinateReferenceSystemSchema.nullable(),
  estimatedAffectedObjectCount: z.number().int().nonnegative(),
  expectedFilesChanged: z.array(z.string()),
  warnings: z.array(z.string()),
  requiredApprovals: z.array(z.string()),
  rollbackStrategy: z.string(),
  details: z.record(z.string(), z.unknown()),
  createdAt: z.iso.datetime(),
  expiresAt: z.iso.datetime(),
  approvalExpiresAt: z.iso.datetime().optional()
});
export type ChangePlan = z.infer<typeof ChangePlanSchema>;

export const ApprovalSchema = z.object({
  planId: z.uuid(),
  approvedBy: z.string().min(1).max(200),
  approvalToken: z.string().min(32),
  expiresAt: z.iso.datetime()
});
export type Approval = z.infer<typeof ApprovalSchema>;

export const ExecutionResultSchema = z.object({
  operationId: z.uuid(),
  planId: z.uuid(),
  status: z.enum(['completed', 'failed', 'already_completed']),
  adapter: z.string(),
  documentId: z.string(),
  revisionBefore: z.number().int().nonnegative(),
  revisionAfter: z.number().int().nonnegative(),
  affectedObjectCount: z.number().int().nonnegative(),
  createdObjects: z.array(AecObjectSchema),
  rollbackStatus: z.enum(['not_required', 'completed', 'failed', 'unsupported']),
  warnings: z.array(z.string())
});
export type ExecutionResult = z.infer<typeof ExecutionResultSchema>;

export const ValidationFindingSchema = z.object({
  ruleId: z.string(),
  ruleVersion: z.string(),
  severity: z.enum(['info', 'warning', 'error']),
  advisory: z.boolean(),
  message: z.string(),
  objectIds: z.array(z.string()),
  jurisdiction: z.string().nullable(),
  units: z.string().nullable()
});
export type ValidationFinding = z.infer<typeof ValidationFindingSchema>;

export const ValidationReportSchema = z.object({
  reportId: z.uuid(),
  documentId: z.string(),
  revision: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
  findings: z.array(ValidationFindingSchema),
  disclaimer: z.string()
});
export type ValidationReport = z.infer<typeof ValidationReportSchema>;

export const PolicySchema = z.object({
  mode: OperatingModeSchema.default('inspect'),
  maxObjectsPerWrite: z.number().int().positive().default(100),
  maxObjectsPerDelete: z.number().int().nonnegative().default(0),
  maxQueryResults: z.number().int().positive().max(10_000).default(500),
  maxOperationDurationMs: z.number().int().min(100).default(30_000),
  approvalTtlMs: z.number().int().min(1_000).max(3_600_000).default(300_000),
  allowedAdapters: z.array(z.string()).default(['fake']),
  allowedToolGroups: z.array(z.string()).default(['aec.system', 'aec.document', 'aec.geometry', 'aec.transaction', 'aec.validation'])
});
export type Policy = z.infer<typeof PolicySchema>;

export interface AecAdapter {
  readonly id: string;
  listApplications(): Promise<ApplicationInfo[]>;
  listCapabilities(): Promise<CapabilitySet>;
  listDocuments(): Promise<DocumentInfo[]>;
  getActiveDocument(): Promise<DocumentInfo>;
  getDocument(documentId: string): Promise<DocumentInfo>;
  listObjects(documentId: string): Promise<AecObject[]>;
  executeChange(plan: ChangePlan): Promise<ExecutionResult>;
}
