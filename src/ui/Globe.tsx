import { geoContains, geoDistance, geoGraticule10, geoOrthographic, geoPath } from 'd3-geo';
import { useCallback, useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { COUNTRIES } from '../game/countries.ts';
import type { CountryRecord } from '../game/mastery.ts';
import type { LonLat } from '../game/types.ts';
import { useSave } from '../state/store.ts';
import type { WorldFeature } from '../state/world.ts';

const TAP_SLOP = 6;
const DOT_AREA = 6000;
const graticule = geoGraticule10();
const small = COUNTRIES.filter((c) => c.area < DOT_AREA);

/** A globe to turn by dragging or with the arrow keys. The List tab is its accessible alternative. */
export default function Globe({
  world,
  records,
  onPick,
}: {
  world: WorldFeature[];
  records: Readonly<Record<string, CountryRecord>>;
  onPick: (id: string) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const turn = useRef<[number, number]>([-15, -25]);
  const zoom = useRef(1);
  const frame = useRef(0);
  const drag = useRef<{ x: number; y: number; from: [number, number]; moved: boolean }>(undefined);
  const { settings } = useSave();

  const projection = useCallback(() => {
    const node = canvas.current!;
    const { clientWidth: w, clientHeight: h } = node;
    return geoOrthographic()
      .rotate(turn.current)
      .translate([w / 2, h / 2])
      .scale((Math.min(w, h) / 2 - 8) * zoom.current)
      .precision(0.6);
  }, []);

  const draw = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const node = canvas.current;
      const c = node?.getContext('2d');
      if (!node || !c) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const [w, h] = [node.clientWidth, node.clientHeight];
      if (node.width !== Math.round(w * ratio) || node.height !== Math.round(h * ratio)) {
        node.width = Math.round(w * ratio);
        node.height = Math.round(h * ratio);
      }
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.clearRect(0, 0, w, h);
      const style = getComputedStyle(document.documentElement);
      const colour = (name: string) => style.getPropertyValue(name).trim();
      const levels = [0, 1, 2, 3, 4].map((n) => colour(`--level-${n}`));
      const p = projection();
      const path = geoPath(p, c);
      const fillPath = (object: Parameters<typeof path>[0], fill: string) => {
        c.beginPath();
        path(object);
        c.fillStyle = fill;
        c.fill();
      };
      fillPath({ type: 'Sphere' }, colour('--card'));
      c.beginPath();
      path(graticule);
      c.strokeStyle = colour('--rule');
      c.lineWidth = 0.6;
      c.stroke();
      c.strokeStyle = colour('--card');
      c.lineWidth = 0.7;
      for (const f of world) {
        fillPath(f, f.id ? levels[records[String(f.id)]?.level ?? 0]! : colour('--rule'));
        c.stroke();
      }
      const facing: LonLat = [-turn.current[0], -turn.current[1]];
      c.strokeStyle = colour('--ink');
      for (const country of small) {
        if (geoDistance(country.centre, facing) > Math.PI / 2 - 0.05) continue;
        const [x, y] = p(country.centre)!;
        c.beginPath();
        c.arc(x, y, 3.5, 0, 2 * Math.PI);
        c.fillStyle = levels[records[country.id]?.level ?? 0]!;
        c.fill();
        c.stroke();
      }
      c.beginPath();
      path({ type: 'Sphere' });
      c.lineWidth = 1.5;
      c.stroke();
    });
  }, [projection, records, world]);

  useEffect(() => {
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas.current!);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
    };
    // Redraw when the colours change as well.
  }, [draw, settings.theme, settings.palette]);

  const rotateTo = (lon: number, lat: number) => {
    turn.current = [lon % 360, Math.max(-89, Math.min(89, lat))];
    draw();
  };
  const onPointerDown = (event: PointerEvent) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.clientX, y: event.clientY, from: turn.current, moved: false };
  };
  const onPointerMove = (event: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const [dx, dy] = [event.clientX - d.x, event.clientY - d.y];
    if (Math.hypot(dx, dy) > TAP_SLOP) d.moved = true;
    if (!d.moved) return;
    const degrees = 57.3 / projection().scale();
    rotateTo(d.from[0] + dx * degrees, d.from[1] - dy * degrees);
  };
  const onPointerUp = (event: PointerEvent) => {
    const d = drag.current;
    drag.current = undefined;
    if (!d || d.moved) return;
    const area = canvas.current!.getBoundingClientRect();
    const p = projection();
    const [x, y] = [event.clientX - area.left, event.clientY - area.top];
    if (Math.hypot(x - area.width / 2, y - area.height / 2) > p.scale()) return;
    const point = p.invert!([x, y]);
    if (!point) return;
    // A tap near a dot means the dot, even inside a larger neighbour.
    const near = small
      .map((c) => ({ id: c.id, away: geoDistance(c.centre, point) * p.scale() }))
      .sort((a, b) => a.away - b.away)[0];
    if (near && near.away < 12) return onPick(near.id);
    const hit = world.find((f) => f.id && geoContains(f, point));
    if (hit) onPick(String(hit.id));
  };
  const setZoom = (factor: number) => {
    zoom.current = Math.min(6, Math.max(1, zoom.current * factor));
    draw();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const step = 12 / zoom.current;
    const [lon, lat] = turn.current;
    const actions: Record<string, () => void> = {
      ArrowLeft: () => rotateTo(lon + step, lat),
      ArrowRight: () => rotateTo(lon - step, lat),
      ArrowUp: () => rotateTo(lon, lat - step),
      ArrowDown: () => rotateTo(lon, lat + step),
      '+': () => setZoom(1.4),
      '=': () => setZoom(1.4),
      '-': () => setZoom(1 / 1.4),
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  };
  const button = 'inline-flex size-11 items-center justify-center rounded border-2 border-ink bg-card text-2xl leading-none font-semibold';

  return (
    <div className="relative">
      <canvas
        ref={canvas}
        tabIndex={0}
        role="img"
        aria-label="Globe coloured by mastery. Turn it with the arrow keys, and zoom with plus and minus. The List tab has the same information."
        className="block h-[56vh] w-full cursor-grab touch-none active:cursor-grabbing"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (drag.current = undefined)}
        onKeyDown={onKeyDown}
      />
      <div className="absolute right-2 bottom-2 flex flex-col gap-1.5">
        <button type="button" className={button} onClick={() => setZoom(1.5)} aria-label="Zoom in">
          +
        </button>
        <button type="button" className={button} onClick={() => setZoom(1 / 1.5)} aria-label="Zoom out">
          −
        </button>
      </div>
    </div>
  );
}
