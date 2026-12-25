/** The chart forms `<we-chart>` draws */
export type WeChartType =
  | 'column'
  | 'bar'
  | 'line'
  | 'area'
  | 'pie'
  | 'donut'
  | 'gauge'
  | 'radialBar'
  | 'progress'
  | 'funnel'
  | 'sparkline'
  | 'waterfall'
  | 'heatmap'
  | 'combo'
  | 'scatter'
  | 'treemap';

/** How line and area series run between their points — `smooth` never overshoots a value */
export type WeChartCurve = 'smooth' | 'straight';

/**
 * `<we-chart>`'s `pointClick`. `series` is null when a whole category was clicked (the empty part
 * of a column/bar band, a line/area band) on a chart with more than one series — `value` is then
 * the category's sum. A gauge reports its one value with the series name as the category.
 */
export interface WeChartPointClickEvent {
  category: string;
  series: string | null;
  value: number;
  index: number;
}

/** One series — `values[i]` belongs to `categories[i]`; null leaves a gap */
export interface WeChartSeries {
  name: string;
  values: (number | null)[];
}

export interface WeChartData {
  categories: string[];
  series: WeChartSeries[];
}

/** Series colours come from the theme in this fixed order — `--we-grid-chart-1` … `-8` */
export const WE_CHART_MAX_SERIES = 8;

/** Light fallbacks of `--we-grid-chart-N` — see styles/we-grid-theme.scss */
const FALLBACK = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#4a3aa7', '#e34948'];

/** The CSS colour of series slot `index` (0-based) */
export function weChartColor(index: number): string {
  const slot = Math.min(index, WE_CHART_MAX_SERIES - 1);
  return `var(--we-grid-chart-${slot + 1}, ${FALLBACK[slot]})`;
}

/**
 * Round tick values covering `min … max` — 0 always included, about `count` steps of 1, 2, 2.5 or
 * 5 × 10ⁿ, so the axis reads 0 / 500 / 1,000 rather than 0 / 437 / 874.
 */
export function weChartTicks(min: number, max: number, count = 5): number[] {
  const lo = Math.min(0, min);
  const hi = Math.max(0, max);
  if (lo === hi) return [0, 1];
  const raw = (hi - lo) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  const ticks: number[] = [];
  for (let v = Math.floor(lo / step) * step; v <= hi + step * 1e-9; v += step) ticks.push(Math.round(v * 1e9) / 1e9);
  if (ticks[ticks.length - 1] < hi) ticks.push(Math.round((ticks[ticks.length - 1] + step) * 1e9) / 1e9);
  return ticks;
}

/**
 * Keeps at most `max` series; the rest are added up into one "Other" series — a ninth colour is
 * never invented. Pie and donut charts do the same with categories.
 */
export function weChartFold(data: WeChartData, max: number, otherLabel: string, byCategory = false): WeChartData {
  if (!byCategory) {
    if (data.series.length <= max) return data;
    const kept = data.series.slice(0, max - 1);
    const rest = data.series.slice(max - 1);
    const other = data.categories.map((_, i) => {
      const vs = rest.map((s) => s.values[i]).filter((v): v is number => v !== null && Number.isFinite(v));
      return vs.length ? vs.reduce((a, b) => a + b, 0) : null;
    });
    return { categories: data.categories, series: [...kept, { name: otherLabel, values: other }] };
  }
  if (data.categories.length <= max) return data;
  const series = data.series.map((s) => {
    const restSum = s.values.slice(max - 1).reduce<number>((a, v) => a + (v ?? 0), 0);
    return { name: s.name, values: [...s.values.slice(0, max - 1), restSum] };
  });
  return { categories: [...data.categories.slice(0, max - 1), otherLabel], series };
}

/** A pie or donut slice as an SVG path, angles in radians from 12 o'clock clockwise */
export function weChartArc(cx: number, cy: number, r: number, inner: number, start: number, end: number): string {
  // A full circle can't be one arc — split it in two halves
  if (end - start >= Math.PI * 2 - 1e-6) {
    const mid = start + Math.PI;
    return `${weChartArc(cx, cy, r, inner, start, mid)} ${weChartArc(cx, cy, r, inner, mid, end)}`;
  }
  const pt = (radius: number, a: number) => [cx + radius * Math.sin(a), cy - radius * Math.cos(a)].map((n) => Math.round(n * 100) / 100);
  const large = end - start > Math.PI ? 1 : 0;
  const [x1, y1] = pt(r, start);
  const [x2, y2] = pt(r, end);
  if (inner <= 0) return `M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${large} 1 ${x2},${y2} Z`;
  const [x3, y3] = pt(inner, end);
  const [x4, y4] = pt(inner, start);
  return `M${x1},${y1} A${r},${r} 0 ${large} 1 ${x2},${y2} L${x3},${y3} A${inner},${inner} 0 ${large} 0 ${x4},${y4} Z`;
}

/**
 * A bar with a 4px rounded data end and a square base, as a path — vertical (`column`) or
 * horizontal (`bar`), growing from `base` towards `tip`.
 */
export function weChartBarPath(orientation: 'column' | 'bar', across: number, thickness: number, base: number, tip: number, radius = 4): string {
  const len = Math.abs(tip - base);
  const r = Math.min(radius, thickness / 2, len);
  const dir = tip < base ? -1 : 1;
  const a0 = across;
  const a1 = across + thickness;
  if (orientation === 'column') {
    // y grows downwards: a positive value has tip < base
    return `M${a0},${base} L${a0},${tip - dir * r} Q${a0},${tip} ${a0 + r},${tip} L${a1 - r},${tip} Q${a1},${tip} ${a1},${tip - dir * r} L${a1},${base} Z`;
  }
  return `M${base},${a0} L${tip - dir * r},${a0} Q${tip},${a0} ${tip},${a0 + r} L${tip},${a1 - r} Q${tip},${a1} ${tip - dir * r},${a1} L${base},${a1} Z`;
}

/** A rectangle with all four corners rounded by `radius` (clamped to fit), as a path */
export function weChartRoundRect(x: number, y: number, w: number, h: number, radius = 4): string {
  const r = Math.max(0, Math.min(radius, w / 2, h / 2));
  const x1 = x + w;
  const y1 = y + h;
  return `M${x + r},${y} L${x1 - r},${y} Q${x1},${y} ${x1},${y + r} L${x1},${y1 - r} Q${x1},${y1} ${x1 - r},${y1} L${x + r},${y1} Q${x},${y1} ${x},${y1 - r} L${x},${y + r} Q${x},${y} ${x + r},${y} Z`;
}

/** Status colour of a value-to-target ratio: on target (≥ 100%) success, ≥ 70% warning, below that danger */
export function weChartStatusColor(ratio: number): string {
  if (ratio >= 1) return 'var(--we-grid-success-color, #0ab39c)';
  if (ratio >= 0.7) return 'var(--we-grid-warning-color, #f7b84b)';
  return 'var(--we-grid-danger-color, #f06548)';
}

/** `rrggbb` relative luminance (WCAG formula), used only to pick readable label text */
function relativeLuminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const chan = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * chan((n >> 16) & 255) + 0.7152 * chan((n >> 8) & 255) + 0.0722 * chan(n & 255);
}

/** Readable label text colour (dark or white) over series colour `index`'s fallback hue */
export function weChartLabelColor(index: number): string {
  const slot = Math.min(index, WE_CHART_MAX_SERIES - 1);
  return relativeLuminance(FALLBACK[slot]) > 0.45 ? '#1a1a1a' : '#fff';
}

/**
 * A heatmap cell's fill opacity: `lo` faintest (0.12, still visible against the background), `hi`
 * full colour. Every cell is full colour when all values are equal.
 */
export function weChartHeatShade(value: number, lo: number, hi: number): number {
  const t = hi > lo ? (value - lo) / (hi - lo) : 1;
  return Math.round((0.12 + 0.88 * Math.min(1, Math.max(0, t))) * 100) / 100;
}

/** Whether a stacked column/bar segment is tall/wide enough (px) to hold its value label inside */
export function weChartStackedLabelFits(segmentLength: number, min = 14): boolean {
  return segmentLength >= min;
}

/** Whether a pie/donut slice is wide enough to show its value label — default threshold ~12° */
export function weChartPieLabelFits(sweepRadians: number, minDegrees = 12): boolean {
  return sweepRadians >= (minDegrees * Math.PI) / 180;
}

/** Whether a column's value label fits above the bar (needs `margin` px between the tip and the plot top) */
export function weChartColumnLabelFits(tip: number, plotTop: number, margin = 14): boolean {
  return tip - plotTop >= margin;
}

/** Whether a bar's value label fits to the right of its end, given the estimated label width */
export function weChartBarLabelFits(tip: number, plotRight: number, textWidth: number, gap = 6): boolean {
  return plotRight - tip >= textWidth + gap;
}

/** Rough label width in px for the "fits outside" checks — same character-width estimate used for axis labels */
export function weChartLabelWidth(text: string): number {
  return text.length * 6.5;
}

/** Whether a label fits inside a mark `room` px across, with 2px to spare on each side */
export function weChartLabelFitsInside(text: string, room: number): boolean {
  return weChartLabelWidth(text) + 4 <= room;
}

/** True when a line/area point label at `x` would overlap the previously placed one — skip it */
export function weChartLabelCollides(prevX: number | null, x: number, minGap = 24): boolean {
  return prevX !== null && Math.abs(x - prevX) < minGap;
}

/** Turns rows into chart data: one category per row, one series per value field */
export function weChartFromRows<T>(
  rows: readonly T[],
  categoryOf: (row: T) => string,
  series: { name: string; value: (row: T) => unknown }[]
): WeChartData {
  return {
    categories: rows.map(categoryOf),
    series: series.map((s) => ({
      name: s.name,
      values: rows.map((r) => {
        const v = s.value(r);
        return typeof v === 'number' && Number.isFinite(v) ? v : null;
      })
    }))
  };
}

/** One bar of a waterfall: where it starts and ends on the value axis, and what it shows */
export interface WeChartWaterfallStep {
  from: number;
  to: number;
  kind: 'up' | 'down' | 'total';
}

/**
 * A waterfall from the first series: each category moves the running total by its value, and a
 * last bar shows where it ends. Empty values move nothing.
 */
export function weChartWaterfall(values: readonly (number | null)[]): WeChartWaterfallStep[] {
  const steps: WeChartWaterfallStep[] = [];
  let at = 0;
  for (const v of values) {
    const delta = v ?? 0;
    steps.push({ from: at, to: at + delta, kind: delta < 0 ? 'down' : 'up' });
    at += delta;
  }
  steps.push({ from: 0, to: at, kind: 'total' });
  return steps;
}

/** What a chart says in words — the facts behind `<we-chart>`'s text summary */
export interface WeChartSummary {
  /** The point with the highest value, and with the lowest */
  high: { category: string; series: string; value: number };
  low: { category: string; series: string; value: number };
  total: number;
  /** The first series from its first to its last value: up or down by more than 5 %, else flat; null under 3 categories */
  trend: 'up' | 'down' | 'flat' | null;
}

/** The facts for a chart's text summary; null when it has no values */
export function weChartSummary(data: WeChartData): WeChartSummary | null {
  let high: WeChartSummary['high'] | null = null;
  let low: WeChartSummary['low'] | null = null;
  let total = 0;
  for (const s of data.series) {
    s.values.forEach((v, c) => {
      if (v === null || !Number.isFinite(v)) return;
      total += v;
      const point = { category: data.categories[c] ?? '', series: s.name, value: v };
      if (!high || v > high.value) high = point;
      if (!low || v < low.value) low = point;
    });
  }
  if (!high || !low) return null;
  const first = data.series[0]?.values.filter((v): v is number => v !== null && Number.isFinite(v)) ?? [];
  let trend: WeChartSummary['trend'] = null;
  if (data.categories.length >= 3 && first.length >= 2) {
    const a = first[0];
    const b = first[first.length - 1];
    const change = (b - a) / (Math.abs(a) || Math.abs(b) || 1);
    trend = change > 0.05 ? 'up' : change < -0.05 ? 'down' : 'flat';
  }
  return { high, low, total, trend };
}

/** One cubic segment of a smoothed line: two control points and where it ends */
export interface WeChartCurveSegment {
  c1: [number, number];
  c2: [number, number];
  to: [number, number];
}

/**
 * A monotone cubic through points ordered by x (Fritsch–Carlson, as d3's `curveMonotoneX`): the
 * curve passes through every point and never rises above or dips below its neighbours, so a
 * smooth line still reads the true highs and lows.
 */
export function weChartMonotone(points: readonly [number, number][]): WeChartCurveSegment[] {
  const n = points.length;
  if (n < 2) return [];
  const h: number[] = [];
  const s: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    h.push(points[i + 1][0] - points[i][0]);
    s.push(h[i] ? (points[i + 1][1] - points[i][1]) / h[i] : 0);
  }
  const m = new Array<number>(n);
  for (let i = 1; i < n - 1; i++) {
    if (s[i - 1] * s[i] <= 0) m[i] = 0;
    else {
      const p = (s[i - 1] * h[i] + s[i] * h[i - 1]) / (h[i - 1] + h[i]);
      m[i] = (Math.sign(s[i - 1]) + Math.sign(s[i])) * Math.min(Math.abs(s[i - 1]), Math.abs(s[i]), 0.5 * Math.abs(p));
    }
  }
  m[0] = n > 2 ? (3 * s[0] - m[1]) / 2 : s[0];
  m[n - 1] = n > 2 ? (3 * s[n - 2] - m[n - 2]) / 2 : s[0];
  // The end tangents must not point against the first and last step either
  if (Math.sign(m[0]) !== Math.sign(s[0])) m[0] = 0;
  if (Math.sign(m[n - 1]) !== Math.sign(s[n - 2])) m[n - 1] = 0;
  const r = (v: number) => Math.round(v * 10) / 10;
  return s.map((_, i) => {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const third = h[i] / 3;
    return { c1: [r(x0 + third), r(y0 + m[i] * third)], c2: [r(x1 - third), r(y1 - m[i + 1] * third)], to: [x1, y1] };
  });
}

/** SVG path commands for `points` — after the caller's M (or L) to the first one */
export function weChartCurveCommands(points: readonly [number, number][], curve: WeChartCurve): string {
  if (curve === 'straight' || points.length < 3) return points.slice(1).map(([x, y]) => `L${x},${y}`).join(' ');
  return weChartMonotone(points)
    .map((seg) => `C${seg.c1[0]},${seg.c1[1]} ${seg.c2[0]},${seg.c2[1]} ${seg.to[0]},${seg.to[1]}`)
    .join(' ');
}

/** One rectangle of a treemap; `index` is the value's position in the input */
export interface WeChartTreemapCell {
  x: number;
  y: number;
  w: number;
  h: number;
  index: number;
}

/**
 * Squarified treemap (Bruls, Huizing, van Wijk): the positive values tile the `w × h` box, largest
 * first, each rectangle's area in proportion to its value and as close to square as the row allows.
 */
export function weChartTreemap(values: readonly (number | null)[], x: number, y: number, w: number, h: number): WeChartTreemapCell[] {
  const items = values
    .map((v, index) => ({ v: v && v > 0 && Number.isFinite(v) ? v : 0, index }))
    .filter((it) => it.v > 0)
    .sort((a, b) => b.v - a.v);
  const total = items.reduce((a, it) => a + it.v, 0);
  if (!total || w <= 0 || h <= 0) return [];
  const scale = (w * h) / total;
  const cells: WeChartTreemapCell[] = [];
  let box = { x, y, w, h };
  let row: { a: number; index: number }[] = [];
  const worst = (r: { a: number }[], side: number): number => {
    const sum = r.reduce((acc, it) => acc + it.a, 0);
    const max = Math.max(...r.map((it) => it.a));
    const min = Math.min(...r.map((it) => it.a));
    return Math.max((side * side * max) / (sum * sum), (sum * sum) / (side * side * min));
  };
  const place = (r: { a: number; index: number }[]): void => {
    const sum = r.reduce((acc, it) => acc + it.a, 0);
    if (box.w >= box.h) {
      // A column along the left edge
      const cw = sum / box.h;
      let cy = box.y;
      for (const it of r) {
        const ch = it.a / cw;
        cells.push({ x: box.x, y: cy, w: cw, h: ch, index: it.index });
        cy += ch;
      }
      box = { x: box.x + cw, y: box.y, w: box.w - cw, h: box.h };
    } else {
      const rh = sum / box.w;
      let cx = box.x;
      for (const it of r) {
        const cw = it.a / rh;
        cells.push({ x: cx, y: box.y, w: cw, h: rh, index: it.index });
        cx += cw;
      }
      box = { x: box.x, y: box.y + rh, w: box.w, h: box.h - rh };
    }
  };
  for (const it of items) {
    const next = { a: it.v * scale, index: it.index };
    const side = Math.min(box.w, box.h);
    if (row.length && worst([...row, next], side) > worst(row, side)) {
      place(row);
      row = [];
    }
    row.push(next);
  }
  if (row.length) place(row);
  return cells;
}

/**
 * The average a reference line marks: of every value, or with `stacked` of every category's total.
 * Null when there is nothing to average.
 */
export function weChartAverage(series: readonly WeChartSeries[], stacked: boolean): number | null {
  const values: number[] = [];
  if (stacked) {
    const n = Math.max(0, ...series.map((s) => s.values.length));
    for (let c = 0; c < n; c++) {
      const vs = series.map((s) => s.values[c]).filter((v): v is number => v !== null && v !== undefined && Number.isFinite(v));
      if (vs.length) values.push(vs.reduce((a, b) => a + b, 0));
    }
  } else {
    for (const s of series) for (const v of s.values) if (v !== null && v !== undefined && Number.isFinite(v)) values.push(v);
  }
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
}
