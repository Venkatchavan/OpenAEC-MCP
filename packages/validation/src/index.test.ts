import { FakeAdapter } from '@open-aec/test-fixtures';
import { describe, expect, it } from 'vitest';
import { ValidationEngine } from './index.js';

describe('ValidationEngine', () => {
  it('returns a traceable report with the professional-review disclaimer', async () => {
    const adapter = new FakeAdapter();
    const report = new ValidationEngine().run(await adapter.getActiveDocument(), []);
    expect(report.revision).toBe(0);
    expect(report.disclaimer).toMatch(/qualified professional/);
  });
});

