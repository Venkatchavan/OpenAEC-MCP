import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { hashInput, MemoryAuditLogger, redact, RotatingJsonAuditLogger, type AuditEvent } from './index.js';

const event: AuditEvent = {
  timestamp: new Date(0).toISOString(), sessionId: 'test', toolName: 'aec.system.list_applications', operationId: 'operation',
  safetyClass: 'READ_ONLY', approvalState: 'not_required', inputHash: 'hash', affectedObjectCount: 0, durationMs: 1, resultStatus: 'success'
};

describe('audit redaction', () => {
  it('redacts nested credentials before hashing', () => {
    expect(redact({ user: 'a', nested: { accessToken: 'secret', value: 4 } })).toEqual({ user: 'a', nested: { accessToken: '[REDACTED]', value: 4 } });
    expect(hashInput({ token: 'one' })).toBe(hashInput({ token: 'two' }));
  });

  it('stores bounded in-memory history and rotates JSON lines', async () => {
    const memory = new MemoryAuditLogger();
    await memory.write(event);
    expect(await memory.list(1)).toEqual([event]);
    expect(await memory.list(0)).toEqual([]);

    const directory = await mkdtemp(join(tmpdir(), 'open-aec-audit-'));
    const path = join(directory, 'audit.jsonl');
    const rotating = new RotatingJsonAuditLogger(path, 1);
    await rotating.write(event);
    await rotating.write({ ...event, operationId: 'operation-2' });
    expect(await readFile(`${path}.1`, 'utf8')).toContain('operation');
    expect(await readFile(path, 'utf8')).toContain('operation-2');
  });
});
