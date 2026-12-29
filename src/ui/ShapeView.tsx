import { shapeOf } from '../game/shapes.ts';
import { SHAPE_SIZE } from '../game/types.ts';

/** The outline on its own. The label never says which country it is. */
export function ShapeView({ id, className = '', label = 'Outline of a country' }: { id: string; className?: string; label?: string }) {
  return (
    <svg viewBox={`0 0 ${SHAPE_SIZE} ${SHAPE_SIZE}`} className={className} role="img" aria-label={label}>
      <path d={shapeOf(id).path} fill="var(--ink)" />
    </svg>
  );
}
