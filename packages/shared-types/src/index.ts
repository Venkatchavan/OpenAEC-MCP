import { z } from 'zod';

export const ApplicationKindSchema = z.enum([
  'autocad',
  'civil3d',
  'revit',
  'qgis',
  'freecad',
  'aps',
  'fake'
]);
export type ApplicationKind = z.infer<typeof ApplicationKindSchema>;

export const SafetyClassSchema = z.enum([
  'READ_ONLY',
  'CALCULATION',
  'REVERSIBLE_WRITE',
  'DESTRUCTIVE_WRITE',
  'EXTERNAL_SIDE_EFFECT',
  'ADMINISTRATIVE'
]);
export type SafetyClass = z.infer<typeof SafetyClassSchema>;

export const OperatingModeSchema = z.enum(['inspect', 'assisted', 'automation']);
export type OperatingMode = z.infer<typeof OperatingModeSchema>;

export const AecErrorCodeSchema = z.enum([
  'APP_NOT_RUNNING',
  'ADAPTER_NOT_CONNECTED',
  'UNSUPPORTED_APPLICATION_VERSION',
  'CAPABILITY_NOT_SUPPORTED',
  'DOCUMENT_NOT_FOUND',
  'DOCUMENT_NOT_ACTIVE',
  'DOCUMENT_LOCKED',
  'DOCUMENT_CHANGED',
  'OBJECT_NOT_FOUND',
  'OBJECT_TYPE_MISMATCH',
  'INVALID_GEOMETRY',
  'INVALID_UNITS',
  'CRS_REQUIRED',
  'TRANSACTION_FAILED',
  'USER_APPROVAL_REQUIRED',
  'OPERATION_CANCELLED',
  'OPERATION_TIMEOUT',
  'RESULT_LIMIT_EXCEEDED',
  'PERMISSION_DENIED',
  'PATH_NOT_ALLOWED',
  'FILE_ALREADY_EXISTS',
  'CLOUD_AUTH_REQUIRED',
  'CLOUD_SCOPE_INSUFFICIENT',
  'API_UNAVAILABLE',
  'PARTIAL_RESULT',
  'HOST_APPLICATION_ERROR',
  'INVALID_REQUEST'
]);
export type AecErrorCode = z.infer<typeof AecErrorCodeSchema>;

export const ErrorResponseSchema = z.object({
  code: AecErrorCodeSchema,
  message: z.string(),
  recoverable: z.boolean(),
  retryable: z.boolean(),
  suggestedAction: z.string(),
  operationId: z.string(),
  adapter: z.string().optional(),
  documentId: z.string().optional(),
  technicalDetails: z.string().optional()
});
export type ErrorResponse = z.infer<typeof ErrorResponseSchema>;

export interface AecErrorOptions {
  code: AecErrorCode;
  message: string;
  recoverable?: boolean;
  retryable?: boolean;
  suggestedAction: string;
  operationId?: string;
  adapter?: string;
  documentId?: string;
  technicalDetails?: string;
}

export class AecError extends Error {
  readonly details: ErrorResponse;

  constructor(options: AecErrorOptions) {
    super(options.message);
    this.name = 'AecError';
    this.details = {
      code: options.code,
      message: options.message,
      recoverable: options.recoverable ?? false,
      retryable: options.retryable ?? false,
      suggestedAction: options.suggestedAction,
      operationId: options.operationId ?? crypto.randomUUID(),
      ...(options.adapter === undefined ? {} : { adapter: options.adapter }),
      ...(options.documentId === undefined ? {} : { documentId: options.documentId }),
      ...(options.technicalDetails === undefined ? {} : { technicalDetails: options.technicalDetails })
    };
  }
}

export function asAecError(error: unknown, operationId: string = crypto.randomUUID()): AecError {
  if (error instanceof AecError) return error;
  return new AecError({
    code: 'HOST_APPLICATION_ERROR',
    message: 'The host application could not complete the operation.',
    suggestedAction: 'Inspect the audit log and host application state, then retry.',
    operationId
  });
}
