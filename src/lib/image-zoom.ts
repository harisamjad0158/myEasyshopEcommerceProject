/** Pure zoom and pan geometry for the product image viewer. */
export type ZoomView = { scale: number; x: number; y: number };
export type Box = { width: number; height: number };
export type Point = { x: number; y: number };

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 5;
export const ZOOM_STEP = 1.5;
export const CLICK_ZOOM = 2.5;
export const RESET_VIEW: ZoomView = { scale: 1, x: 0, y: 0 };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Keeps the scale in range and the image covering the stage. */
export function clampView(view: ZoomView, box: Box): ZoomView {
  const scale = clamp(view.scale, MIN_ZOOM, MAX_ZOOM);
  const maxX = ((scale - 1) * box.width) / 2;
  const maxY = ((scale - 1) * box.height) / 2;
  // "+ 0" turns -0 into 0.
  return { scale, x: clamp(view.x, -maxX, maxX) + 0, y: clamp(view.y, -maxY, maxY) + 0 };
}

/** Zooms so the spot under `point` (relative to the stage centre) stays put. */
export function zoomAt(view: ZoomView, scale: number, point: Point, box: Box): ZoomView {
  const next = clamp(scale, MIN_ZOOM, MAX_ZOOM);
  const ratio = next / view.scale;
  return clampView(
    { scale: next, x: point.x - (point.x - view.x) * ratio, y: point.y - (point.y - view.y) * ratio },
    box
  );
}

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Next image index, wrapping around at both ends. */
export const stepIndex = (index: number, step: number, count: number) => (index + step + count) % count;
