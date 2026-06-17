import { describe, expect, it } from 'vitest';
import { ServerConfigSchema, validateTransportSecurity } from './config.js';

describe('transport security', () => {
  it('rejects unauthenticated HTTP', () => {
    const config = ServerConfigSchema.parse({ transport: 'http' });
    expect(() => validateTransportSecurity(config)).toThrow(/bearer token/);
  });

  it('rejects public binding unless explicitly enabled', () => {
    const config = ServerConfigSchema.parse({ transport: 'stdio', host: '0.0.0.0' });
    expect(() => validateTransportSecurity(config)).toThrow(/binding is disabled/);
  });
});

