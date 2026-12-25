/**
 * Tallest scroll content the grid builds. Browsers cap an element's height (Firefox near 17.9M px,
 * Chrome near 33.5M px); past this the scrollbar is scaled, so a billion rows still fit.
 */
export const WE_GRID_MAX_SCROLL_PX = 10_000_000;

/** Row height `virtualScroll` assumes until it has measured a rendered row */
export const WE_GRID_DEFAULT_ROW_PX = 36;

/**
 * Most items whose heights are tracked one by one (8 bytes each). A longer list — a `dataSource`
 * of millions — lays every item out at the estimated height.
 */
export const WE_GRID_MAX_MEASURED_ITEMS = 4_000_000;

/** Which items are in the DOM and how tall the spacers around them are */
export interface WeGridVirtualWindow {
  /** First item rendered (inclusive) */
  start: number;
  /** Last item rendered (exclusive) */
  end: number;
  padTop: number;
  padBottom: number;
  /** The position, clamped to the list */
  pos: number;
  /** Where the scroll area's scrollTop belongs for `pos` */
  scrollTop: number;
}

/**
 * Heights of a virtual list: every item is `estimate` px tall until a measured height is `set`.
 * The differences sit in a Fenwick tree, so an item's top edge, an update and the item at a
 * position each cost O(log n) — and nothing is allocated while every item is at the estimate.
 */
export class WeGridVirtualHeights {
  /** Fenwick tree over each item's difference from `estimate` (1-based); null while there is none */
  private tree: Float64Array | null = null;

  constructor(
    public count = 0,
    public estimate = WE_GRID_DEFAULT_ROW_PX
  ) {}

  /** Starts over for `count` items; `known(i)` returns an earlier measured height of item `i` */
  reset(count: number, estimate: number, known?: (i: number) => number | undefined): void {
    this.count = count;
    this.estimate = estimate;
    this.tree = null;
    if (!known || count > WE_GRID_MAX_MEASURED_ITEMS) return;
    let tree: Float64Array | null = null;
    for (let i = 0; i < count; i++) {
      const px = known(i);
      if (px === undefined || px === estimate) continue;
      tree ??= new Float64Array(count + 1);
      tree[i + 1] = px - estimate;
    }
    if (!tree) return;
    for (let i = 1; i <= count; i++) {
      const parent = i + (i & -i);
      if (parent <= count) tree[parent] += tree[i];
    }
    this.tree = tree;
  }

  /** Top edge of item `i` (`i === count` gives the total height) */
  offset(i: number): number {
    let px = i * this.estimate;
    const tree = this.tree;
    if (tree) for (let j = i; j > 0; j -= j & -j) px += tree[j];
    return px;
  }

  get total(): number {
    return this.offset(this.count);
  }

  height(i: number): number {
    return this.offset(i + 1) - this.offset(i);
  }

  /** Records a measured height; false when it matches what was assumed */
  set(i: number, px: number): boolean {
    if (i < 0 || i >= this.count || this.count > WE_GRID_MAX_MEASURED_ITEMS) return false;
    const delta = px - this.height(i);
    if (Math.abs(delta) < 0.1) return false;
    const tree = (this.tree ??= new Float64Array(this.count + 1));
    for (let j = i + 1; j <= this.count; j += j & -j) tree[j] += delta;
    return true;
  }

  /** The item covering position `y` — the last one whose top edge is at or above it */
  indexAt(y: number): number {
    if (this.count === 0) return 0;
    const tree = this.tree;
    if (!tree) return Math.min(this.count - 1, Math.max(0, Math.floor(y / this.estimate)));
    let i = 0;
    let px = 0;
    // Binary lifting: a tree node of span `step` holds `step * estimate + tree[node]` px
    for (let step = 2 ** Math.floor(Math.log2(this.count)); step > 0; step >>= 1) {
      const next = i + step;
      if (next <= this.count && px + step * this.estimate + tree[next] <= y) {
        i = next;
        px += step * this.estimate + tree[next];
      }
    }
    return Math.min(i, this.count - 1);
  }

  /** First item whose top edge is at or below `y` (`count` past the end) */
  private indexFrom(y: number): number {
    if (y >= this.total) return this.count;
    const i = this.indexAt(y);
    return this.offset(i) >= y ? i : i + 1;
  }

  /**
   * Lays out the list for `pos`, the scroll position in unscaled px. It equals scrollTop until the
   * list outgrows WE_GRID_MAX_SCROLL_PX, after which the scrollbar maps linearly onto the list.
   */
  window(pos: number, viewportPx: number, overscan = 8): WeGridVirtualWindow {
    const natural = this.total;
    const total = Math.min(natural, WE_GRID_MAX_SCROLL_PX);
    pos = Math.min(Math.max(0, pos), Math.max(0, natural - viewportPx));
    const scrollTop = this.scrollTopForPos(pos, viewportPx);
    if (this.count === 0) return { start: 0, end: 0, padTop: 0, padBottom: 0, pos, scrollTop };
    const start = Math.max(0, this.indexAt(pos) - overscan);
    const end = Math.min(this.count, this.indexFrom(pos + viewportPx) + overscan);
    const startPx = this.offset(start);
    // The rendered items sit so that position `pos` is exactly at the top of the viewport
    const padTop = Math.max(0, scrollTop - (pos - startPx));
    const padBottom = Math.max(0, total - padTop - (this.offset(end) - startPx));
    return { start, end, padTop, padBottom, pos, scrollTop };
  }

  /** Inverse of the scrollbar mapping: the unscaled position for a scrollTop */
  posForScrollTop(scrollTop: number, viewportPx: number): number {
    const natural = this.total;
    if (natural <= WE_GRID_MAX_SCROLL_PX) return scrollTop;
    const maxScroll = WE_GRID_MAX_SCROLL_PX - viewportPx;
    return maxScroll > 0 ? (scrollTop / maxScroll) * (natural - viewportPx) : 0;
  }

  scrollTopForPos(pos: number, viewportPx: number): number {
    const natural = this.total;
    if (natural <= WE_GRID_MAX_SCROLL_PX) return pos;
    const maxPos = natural - viewportPx;
    return maxPos > 0 ? (pos / maxPos) * (WE_GRID_MAX_SCROLL_PX - viewportPx) : 0;
  }
}

/** Lays out a list of `count` items that are all `itemPx` tall — see `WeGridVirtualHeights.window` */
export function weGridVirtualWindow(count: number, itemPx: number, pos: number, viewportPx: number, overscan = 8): WeGridVirtualWindow {
  return new WeGridVirtualHeights(count, itemPx).window(pos, viewportPx, overscan);
}

export function weGridPosForScrollTop(count: number, itemPx: number, scrollTop: number, viewportPx: number): number {
  return new WeGridVirtualHeights(count, itemPx).posForScrollTop(scrollTop, viewportPx);
}

export function weGridScrollTopForPos(count: number, itemPx: number, pos: number, viewportPx: number): number {
  return new WeGridVirtualHeights(count, itemPx).scrollTopForPos(pos, viewportPx);
}
