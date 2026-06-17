import { describe, expect, it } from 'vitest';
import { requireCoordinateSystem } from './index.js';

describe('requireCoordinateSystem', () => {
  it('returns an explicit CRS and rejects ambiguity', () => {
    const crs = { authority: 'EPSG', code: '32643', name: 'WGS 84 / UTM zone 43N', axisOrder: 'xy' as const };
    expect(requireCoordinateSystem(crs)).toBe(crs);
    expect(() => requireCoordinateSystem(undefined)).toThrow(/explicit coordinate reference system/);
  });
});

