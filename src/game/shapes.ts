import shapesJson from '../data/shapes.json' with { type: 'json' };
import type { Shape } from './types.ts';

export const SHAPES = shapesJson as unknown as Readonly<Record<string, Shape>>;

export function shapeOf(id: string): Shape {
  const shape = SHAPES[id];
  if (!shape) throw new Error(`No shape for ${id}`);
  return shape;
}
