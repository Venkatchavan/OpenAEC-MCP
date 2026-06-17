import { createHash } from 'node:crypto';
import { appendFile, mkdir, rename, stat } from 'node:fs/promises';
import { dirname } from 'node:path';
import { SafetyClassSchema } from '@open-aec/shared-types';
import { z } from 'zod';

export const AuditEventSchema = z.object({
  timestamp: z.iso.datetime(),
  sessionId: z.string(),
  toolName: z.string(),
  operationId: z.string(),
  clientIdentity: z.string().optional(),
  adapter: z.string().optional(),
  applicationVersion: z.string().optional(),
  documentId: z.string().optional(),
  safetyClass: SafetyClassSchema,
  approvalState: z.enum(['not_required', 'pending', 'approved', 'rejected', 'expired']),
  inputHash: z.string(),
  affectedObjectCount: z.number().int().nonnegative(),
  durationMs: z.number().nonnegative(),
  resultStatus: z.enum(['success', 'failure', 'denied']),
  errorCode: z.string().optional(),
  rollbackStatus: z.string().optional()
});
export type AuditEvent = z.infer<typeof AuditEventSchema>;

export interface AuditLogger {
  write(event: AuditEvent): Promise<void>;
  list(limit?: number): Promise<AuditEvent[]>;
}

const sensitiveKey = /token|secret|password|credential|authorization|signed.?url|drawing.?content/i;

export function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, nested]) => [key, sensitiveKey.test(key) ? '[REDACTED]' : redact(nested)]));
  }
  return value;
}

export function hashInput(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(redact(value))).digest('hex');
}

export class MemoryAuditLogger implements AuditLogger {
  protected readonly events: AuditEvent[] = [];

  async write(event: AuditEvent): Promise<void> {
    this.events.push(AuditEventSchema.parse(event));
  }

  async list(limit = 100): Promise<AuditEvent[]> {
    if (limit <= 0) return [];
    return this.events.slice(-limit);
  }
}

export class RotatingJsonAuditLogger extends MemoryAuditLogger {
  constructor(private readonly filePath: string, private readonly maxBytes = 5_000_000) {
    super();
  }

  override async write(event: AuditEvent): Promise<void> {
    await super.write(event);
    await mkdir(dirname(this.filePath), { recursive: true, mode: 0o700 });
    try {
      if ((await stat(this.filePath)).size >= this.maxBytes) {
        await rename(this.filePath, `${this.filePath}.1`);
      }
    } catch (error) {
      if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) throw error;
    }
    await appendFile(this.filePath, `${JSON.stringify(event)}\n`, { encoding: 'utf8', mode: 0o600 });
  }
}
