import { AecError } from '@open-aec/shared-types';
import { LengthUnitSchema } from '@open-aec/units';
import { z } from 'zod';

export const Point2DSchema = z.object({ x: z.number(), y: z.number() });
export const Point3DSchema = Point2DSchema.extend({ z: z.number() });
export const Vector2DSchema = Point2DSchema;
export const Vector3DSchema = Point3DSchema;
export const BoundingBoxSchema = z.object({ min: Point3DSchema, max: Point3DSchema });
export const LineStringSchema = z.object({
  points: z.array(Point3DSchema).min(2),
  units: LengthUnitSchema,
  coordinateSystem: z.string().min(1).optional()
});
export const PolygonSchema = z.object({
  rings: z.array(z.array(Point3DSchema).min(4)).min(1),
  units: LengthUnitSchema,
  coordinateSystem: z.string().min(1).optional()
});
export const CircleSchema = z.object({
  center: Point3DSchema,
  radius: z.number().positive(),
  normal: Vector3DSchema.optional(),
  units: LengthUnitSchema
});
export const MeshSchema = z.object({
  vertices: z.array(Point3DSchema),
  triangles: z.array(z.tuple([z.number().int().nonnegative(), z.number().int().nonnegative(), z.number().int().nonnegative()])),
  units: LengthUnitSchema
});

export type Point3D = z.infer<typeof Point3DSchema>;
export type LineString = z.infer<typeof LineStringSchema>;

export function assertNonZeroLine(start: Point3D, end: Point3D): void {
  if (start.x === end.x && start.y === end.y && start.z === end.z) {
    throw new AecError({
      code: 'INVALID_GEOMETRY',
      message: 'A line requires distinct start and end points.',
      recoverable: true,
      suggestedAction: 'Change either endpoint and submit a new change plan.'
    });
  }
}
