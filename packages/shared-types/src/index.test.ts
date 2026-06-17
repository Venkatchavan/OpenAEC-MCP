import { describe, expect, it } from 'vitest';
import { AecError, asAecError } from './index.js';

describe('stable errors', () => {
  it('preserves structured AEC errors and sanitizes unknown errors', () => {
    const known = new AecError({ code: 'DOCUMENT_NOT_FOUND', message: 'Missing', suggestedAction: 'List documents.' });
    expect(asAecError(known)).toBe(known);
    const sanitized = asAecError(new Error('filesystem secret'), 'test-operation');
    expect(sanitized.details).toMatchObject({ code: 'HOST_APPLICATION_ERROR', operationId: 'test-operation' });
    expect(JSON.stringify(sanitized.details)).not.toContain('filesystem secret');
  });
});
