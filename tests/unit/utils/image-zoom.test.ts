import { describe, expect, it } from 'vitest';
import { MAX_ZOOM, RESET_VIEW, clampView, distance, stepIndex, zoomAt } from '@/lib/image-zoom';

const box = { width: 400, height: 200 };

describe('Image zoom geometry', () => {
  it('keeps the spot under the pointer in place', () => {
    const point = { x: 80, y: -30 };
    const view = zoomAt(RESET_VIEW, 2, point, box);
    // Content coordinate under the pointer before and after the zoom.
    expect((point.x - view.x) / view.scale).toBeCloseTo(80);
    expect((point.y - view.y) / view.scale).toBeCloseTo(-30);
  });

  it('limits the scale at both ends and recentres at 100%', () => {
    expect(zoomAt(RESET_VIEW, 99, { x: 0, y: 0 }, box).scale).toBe(MAX_ZOOM);
    expect(zoomAt({ scale: 2, x: 150, y: 60 }, 0.1, { x: 10, y: 10 }, box)).toEqual(RESET_VIEW);
  });

  it('does not let the image leave the stage', () => {
    expect(clampView({ scale: 2, x: 999, y: -999 }, box)).toEqual({ scale: 2, x: 200, y: -100 });
  });

  it('steps through images in a circle and measures pinch distance', () => {
    expect(stepIndex(2, 1, 3)).toBe(0);
    expect(stepIndex(0, -1, 3)).toBe(2);
    expect(distance({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(5);
  });
});
