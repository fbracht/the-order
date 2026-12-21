/**
 * The one corner shape of the app: the smooth "squircle" corner of the logo,
 * where the curve eases into the straight edge instead of meeting it like a
 * circle does. Every rounded thing (boxes, buttons, pills, images, the share
 * picture) is drawn with this, so they read as one family.
 */

interface PathSink {
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  bezierCurveTo(c1x: number, c1y: number, c2x: number, c2y: number, x: number, y: number): void;
  closePath(): void;
}

/**
 * Traces a squircle onto a canvas context or any sink with the same methods.
 * `r` is the radius a plain rounded corner would have; the smooth curve
 * starts further along each edge (60% smoothing, as in Figma and iOS), and is
 * limited to half the shorter side, where it becomes a full pill or the logo.
 */
export function traceSquircle(sink: PathSink, x: number, y: number, w: number, h: number, r: number) {
  const R = Math.max(0, Math.min(w / 2, h / 2, r * 1.6));
  const k = R * 0.9; // how far the control points pull towards the corner
  sink.moveTo(x, y + R);
  sink.bezierCurveTo(x, y + R - k, x + R - k, y, x + R, y);
  sink.lineTo(x + w - R, y);
  sink.bezierCurveTo(x + w - R + k, y, x + w, y + R - k, x + w, y + R);
  sink.lineTo(x + w, y + h - R);
  sink.bezierCurveTo(x + w, y + h - R + k, x + w - R + k, y + h, x + w - R, y + h);
  sink.lineTo(x + R, y + h);
  sink.bezierCurveTo(x + R - k, y + h, x, y + h - R + k, x, y + h - R);
  sink.closePath();
}

/** The same shape as SVG path data, for <path d> and CSS clip-path. */
export function squirclePath(w: number, h: number, r: number, inset = 0): string {
  if (w - inset * 2 <= 0 || h - inset * 2 <= 0) return '';
  const parts: string[] = [];
  const n = (value: number) => Math.round(value * 100) / 100;
  traceSquircle(
    {
      moveTo: (px, py) => parts.push(`M${n(px)} ${n(py)}`),
      lineTo: (px, py) => parts.push(`L${n(px)} ${n(py)}`),
      bezierCurveTo: (a, b, c, d, e, f) => parts.push(`C${n(a)} ${n(b)} ${n(c)} ${n(d)} ${n(e)} ${n(f)}`),
      closePath: () => parts.push('Z')
    },
    inset, inset, w - inset * 2, h - inset * 2, Math.max(0, r - inset)
  );
  return parts.join(' ');
}

// One observer keeps every clipped element's shape in step with its size
const clipRadii = new WeakMap<Element, number>();
let clipObserver: ResizeObserver | null = null;

const applyClip = (element: HTMLElement) => {
  const radius = clipRadii.get(element);
  if (radius === undefined) return;
  const d = squirclePath(element.offsetWidth, element.offsetHeight, radius);
  element.style.clipPath = d ? `path("${d}")` : '';
};

/**
 * A ref that clips an element (an image, a tile, a row) to a squircle.
 * Clipping also cuts off outlines and shadows, so use it only on things
 * without them; buttons and outlined boxes use SquircleContainer instead.
 *
 *   <img ref={squircleClip(16)} ... />
 */
export const squircleClip = (radius: number) => (element: HTMLElement | null) => {
  if (!element) return;
  clipObserver ??= new ResizeObserver(entries => entries.forEach(entry => applyClip(entry.target as HTMLElement)));
  clipRadii.set(element, radius);
  applyClip(element);
  clipObserver.observe(element);
  return () => clipObserver?.unobserve(element);
};
