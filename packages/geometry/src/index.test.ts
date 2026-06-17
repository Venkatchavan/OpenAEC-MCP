import { describe, expect, it } from 'vitest';
import { assertNonZeroLine } from './index.js';

describe('assertNonZeroLine', () => {
  it('accepts a real line and rejects coincident endpoints', () => {
    expect(() => assertNonZeroLine({ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 })).not.toThrow();
    expect(() => assertNonZeroLine({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 })).toThrow(/distinct/);
  });
});

