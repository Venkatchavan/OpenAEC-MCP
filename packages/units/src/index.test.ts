import { describe, expect, it } from 'vitest';
import { convertLength } from './index.js';

describe('convertLength', () => {
  it('distinguishes international and US survey feet', () => {
    expect(convertLength(1, 'ft', 'm')).toBeCloseTo(0.3048, 12);
    expect(convertLength(1, 'us-survey-ft', 'm')).toBeCloseTo(1200 / 3937, 12);
    expect(convertLength(1, 'ft', 'm')).not.toBe(convertLength(1, 'us-survey-ft', 'm'));
  });
});

