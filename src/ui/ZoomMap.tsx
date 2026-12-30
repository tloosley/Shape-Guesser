import { useImperativeHandle, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode, type Ref } from 'react';
import { MAP_HEIGHT, MAP_WIDTH } from './mapProjection.ts';

const ZOOMS = [1, 2, 4, 8, 14] as const;
const button =
  'inline-flex size-11 items-center justify-center rounded border-2 border-ink bg-card text-2xl leading-none font-semibold disabled:opacity-40';

export interface ZoomMapHandle {
  zoomBy: (steps: number) => void;
  /** Scrolls a point of the map into view, if it is not in view already or `centre` is set. */
  show: (point: readonly [number, number], centre?: boolean) => void;
}

/** The world map in a box that scrolls and zooms. */
export function ZoomMap({
  children,
  label,
  className,
  focus,
  onClick,
  onKeyDown,
  interactive = false,
  ref,
}: {
  children: (zoom: number) => ReactNode;
  label: string;
  className: string;
  /** Point of the map to zoom in on. Without one, zooming keeps the middle of the view. */
  focus?: readonly [number, number] | undefined;
  onClick?: (event: MouseEvent<SVGSVGElement>) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
  /** The arrow keys do something other than scroll. */
  interactive?: boolean;
  ref?: Ref<ZoomMapHandle>;
}) {
  // A phone held upright opens closer in, where countries are big enough to see and tap.
  const [step, setStep] = useState(() => (window.innerWidth < 640 ? 1 : 0));
  const box = useRef<HTMLDivElement>(null);
  /** The point of the map to hold in the middle while zooming, as fractions. */
  const centre = useRef<[number, number]>([0.5, 0.4]);
  const zoom = ZOOMS[step]!;

  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    node.scrollLeft = centre.current[0] * node.scrollWidth - node.clientWidth / 2;
    node.scrollTop = centre.current[1] * node.scrollHeight - node.clientHeight / 2;
  }, [zoom]);

  const zoomBy = (steps: number) => {
    const node = box.current;
    if (node) {
      centre.current = focus
        ? [focus[0] / MAP_WIDTH, focus[1] / MAP_HEIGHT]
        : [
            (node.scrollLeft + node.clientWidth / 2) / node.scrollWidth,
            (node.scrollTop + node.clientHeight / 2) / node.scrollHeight,
          ];
    }
    setStep((s) => Math.min(ZOOMS.length - 1, Math.max(0, s + steps)));
  };

  useImperativeHandle(ref, () => ({
    zoomBy,
    show([x, y], middle = false) {
      const node = box.current;
      if (!node) return;
      const left = (x / MAP_WIDTH) * node.scrollWidth - node.scrollLeft;
      const top = (y / MAP_HEIGHT) * node.scrollHeight - node.scrollTop;
      const margin = 24;
      const inView = left > margin && left < node.clientWidth - margin && top > margin && top < node.clientHeight - margin;
      if (inView && !middle) return;
      node.scrollLeft += left - node.clientWidth / 2;
      node.scrollTop += top - node.clientHeight / 2;
    },
  }));

  return (
    <div className={`relative ${className}`}>
      <div
        ref={box}
        tabIndex={0}
        role={interactive ? 'application' : 'region'}
        aria-label={label}
        className="flex size-full items-center overflow-auto border border-ink bg-card"
        onKeyDown={onKeyDown}
      >
        <svg
          viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
          className="m-auto block h-auto shrink-0"
          style={{ width: `${zoom * 100}%` }}
          onClick={onClick}
          aria-hidden="true"
        >
          {children(zoom)}
        </svg>
      </div>
      <div className="absolute right-2 bottom-2 flex flex-col gap-1.5 short:flex-row">
        <button type="button" className={button} onClick={() => zoomBy(1)} disabled={step === ZOOMS.length - 1} aria-label="Zoom in">
          +
        </button>
        <button type="button" className={button} onClick={() => zoomBy(-1)} disabled={step === 0} aria-label="Zoom out">
          −
        </button>
      </div>
    </div>
  );
}
