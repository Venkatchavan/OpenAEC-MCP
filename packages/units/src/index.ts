import { AecError } from '@open-aec/shared-types';
import { z } from 'zod';

export const LengthUnitSchema = z.enum(['mm', 'cm', 'm', 'km', 'in', 'ft', 'us-survey-ft', 'yd', 'mi']);
export const AreaUnitSchema = z.enum(['mm2', 'm2', 'ha', 'ft2', 'acre']);
export const VolumeUnitSchema = z.enum(['mm3', 'm3', 'l', 'ft3', 'yd3']);
export const AngleUnitSchema = z.enum(['degrees', 'radians', 'gradians']);
export const SlopeFormatSchema = z.enum(['ratio', 'decimal', 'percent', 'angle']);
export type LengthUnit = z.infer<typeof LengthUnitSchema>;

export const UnitContextSchema = z.object({
  length: LengthUnitSchema,
  area: AreaUnitSchema.optional(),
  volume: VolumeUnitSchema.optional(),
  angle: AngleUnitSchema.default('degrees'),
  slope: SlopeFormatSchema.default('percent'),
  source: z.enum(['explicit', 'document'])
});
export type UnitContext = z.infer<typeof UnitContextSchema>;

const metres: Record<LengthUnit, number> = {
  mm: 0.001,
  cm: 0.01,
  m: 1,
  km: 1000,
  in: 0.0254,
  ft: 0.3048,
  'us-survey-ft': 1200 / 3937,
  yd: 0.9144,
  mi: 1609.344
};

export function convertLength(value: number, from: LengthUnit, to: LengthUnit): number {
  if (!Number.isFinite(value)) {
    throw new AecError({
      code: 'INVALID_UNITS',
      message: 'Length must be a finite number.',
      suggestedAction: 'Provide a finite numeric length with an explicit unit.'
    });
  }
  return (value * metres[from]) / metres[to];
}

