import { WE_GRID_MAX_SCROLL_PX, WeGridVirtualHeights, weGridPosForScrollTop, weGridScrollTopForPos, weGridVirtualWindow } from './we-grid-virtual.util';

describe('weGridVirtualWindow', () => {
  it('renders the rows in view plus overscan, with spacers for the rest', () => {
    const w = weGridVirtualWindow(1000, 30, 3000, 300, 5);
    expect(w.start).toBe(95);
    expect(w.end).toBe(115);
    expect(w.padTop).toBe(95 * 30);
    expect(w.padBottom).toBe((1000 - 115) * 30);
    expect(w.scrollTop).toBe(3000);
  });

  it('clamps at both ends', () => {
    expect(weGridVirtualWindow(1000, 30, -50, 300, 5)).toEqual(jasmine.objectContaining({ start: 0, padTop: 0, pos: 0 }));
    const end = weGridVirtualWindow(1000, 30, 1e9, 300, 5);
    expect(end.end).toBe(1000);
    expect(end.padBottom).toBe(0);
    expect(end.pos).toBe(1000 * 30 - 300);
  });

  it('handles an empty list and a list shorter than the viewport', () => {
    expect(weGridVirtualWindow(0, 30, 100, 300)).toEqual({ start: 0, end: 0, padTop: 0, padBottom: 0, pos: 0, scrollTop: 0 });
    const short = weGridVirtualWindow(5, 30, 0, 300);
    expect([short.start, short.end, short.padTop, short.padBottom]).toEqual([0, 5, 0, 0]);
  });

  it('scales the scrollbar for a billion rows and keeps the content within the cap', () => {
    const count = 1_000_000_000;
    const mid = weGridVirtualWindow(count, 32, (count * 32) / 2, 600, 4);
    expect(mid.start).toBeGreaterThan(count / 2 - 10);
    expect(mid.end - mid.start).toBeLessThan(40);
    expect(mid.padTop + (mid.end - mid.start) * 32 + mid.padBottom).toBeCloseTo(WE_GRID_MAX_SCROLL_PX, 0);
    const last = weGridVirtualWindow(count, 32, Infinity, 600, 4);
    expect(last.end).toBe(count);
    expect(last.padBottom).toBeCloseTo(0, 3);
    expect(last.scrollTop).toBeCloseTo(WE_GRID_MAX_SCROLL_PX - 600, 3);
  });

  it('maps scrollTop and position both ways', () => {
    const count = 50_000_000;
    const pos = weGridPosForScrollTop(count, 32, 4_000_000, 600);
    expect(weGridScrollTopForPos(count, 32, pos, 600)).toBeCloseTo(4_000_000, 3);
    expect(weGridPosForScrollTop(1000, 32, 1234, 600)).toBe(1234);
  });
});

describe('WeGridVirtualHeights', () => {
  /** Item heights the slow way, to check the tree against */
  const naiveOffset = (px: number[], i: number): number => px.slice(0, i).reduce((a, b) => a + b, 0);

  it('lays out like the uniform window while every item is at the estimate', () => {
    const heights = new WeGridVirtualHeights(1000, 30);
    expect(heights.window(3000, 300, 5)).toEqual(weGridVirtualWindow(1000, 30, 3000, 300, 5));
    expect(heights.window(1e9, 300, 5)).toEqual(weGridVirtualWindow(1000, 30, 1e9, 300, 5));
    // Measured at the estimate: nothing changes
    expect(heights.set(10, 30)).toBeFalse();
    expect(heights.total).toBe(30_000);
  });

  it('keeps top edges, the total and position lookups exact for mixed heights', () => {
    const px = Array.from({ length: 1000 }, (_, i) => [30, 60, 110][i % 3] + (i === 10 ? 300 : 0));
    const heights = new WeGridVirtualHeights(1000, 30);
    px.forEach((h, i) => heights.set(i, h));
    for (const i of [0, 1, 10, 11, 333, 999, 1000]) expect(heights.offset(i)).toBe(naiveOffset(px, i));
    expect(heights.total).toBe(naiveOffset(px, 1000));
    for (const i of [0, 10, 11, 500, 999]) {
      expect(heights.indexAt(heights.offset(i))).toBe(i);
      expect(heights.indexAt(heights.offset(i) + px[i] - 1)).toBe(i);
    }
  });

  it('puts the spacers exactly around the items it renders', () => {
    const heights = new WeGridVirtualHeights(1000, 30);
    heights.set(10, 330);
    const w = heights.window(2000, 300, 5);
    expect(w.padTop).toBe(heights.offset(w.start));
    expect(w.padTop + (heights.offset(w.end) - heights.offset(w.start)) + w.padBottom).toBe(heights.total);
    // The tall item scrolling out at the top moves the top spacer by its own height, not by 30
    const before = heights.window(300, 300, 0);
    const after = heights.window(300 + 330, 300, 0);
    expect(before.start).toBe(10);
    expect(after.padTop - before.padTop).toBe(330);
  });

  it('carries measured heights over a reset and leaves the estimate to the rest', () => {
    const heights = new WeGridVirtualHeights();
    heights.reset(100, 40, (i) => (i === 3 ? 100 : undefined));
    expect(heights.offset(4)).toBe(3 * 40 + 100);
    expect(heights.total).toBe(99 * 40 + 100);
    heights.reset(100, 40);
    expect(heights.total).toBe(4000);
  });

  it('allocates nothing per item past WE_GRID_MAX_MEASURED_ITEMS and stays uniform', () => {
    const heights = new WeGridVirtualHeights(1_000_000_000, 32);
    expect(heights.set(5, 300)).toBeFalse();
    expect(heights.total).toBe(32_000_000_000);
    expect(heights.indexAt(320)).toBe(10);
  });
});
