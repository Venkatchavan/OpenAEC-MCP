import { AecError } from '@open-aec/shared-types';
import { z } from 'zod';

export const CoordinateReferenceSystemSchema = z.object({
  authority: z.string().min(1),
  code: z.string().min(1),
  name: z.string().min(1),
  wkt: z.string().optional(),
  axisOrder: z.enum(['xy', 'yx']),
  verticalDatum: z.string().optional()
});
export type CoordinateReferenceSystem = z.infer<typeof CoordinateReferenceSystemSchema>;

export function requireCoordinateSystem(value: CoordinateReferenceSystem | undefined): CoordinateReferenceSystem {
  if (value === undefined) {
    throw new AecError({
      code: 'CRS_REQUIRED',
      message: 'This operation requires an explicit coordinate reference system.',
      recoverable: true,
      suggestedAction: 'Provide an authority, code, axis order, and datum context.'
    });
  }
  return value;
}

