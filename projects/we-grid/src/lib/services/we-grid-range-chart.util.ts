import { WeChartData } from '../we-chart/we-chart.util';
import { WeGridXlsxCell, WeGridXlsxChart, WeGridXlsxSheet } from './we-grid-xlsx.util';
import { weGridColumnLetter } from './we-grid-formula.util';

/** The chart types a range chart offers */
export type WeGridRangeChartType = 'column' | 'bar' | 'line' | 'area' | 'pie' | 'donut' | 'radialBar' | 'funnel' | 'waterfall' | 'heatmap' | 'combo' | 'scatter' | 'treemap';

export const WE_GRID_RANGE_CHART_TYPES: readonly WeGridRangeChartType[] = [
  'column',
  'bar',
  'line',
  'area',
  'combo',
  'pie',
  'donut',
  'treemap',
  'scatter',
  'radialBar',
  'funnel',
  'waterfall',
  'heatmap'
];

/** Category order of a range chart: as the rows come, by value (largest or smallest first) or by name */
export type WeGridRangeChartSort = 'none' | 'desc' | 'asc' | 'label';

/**
 * What the chart dialog remembers between openings, saved with the grid's layout and in saved
 * views — the look, not the data: which columns are charted depends on the selection.
 */
export interface WeGridChartSettings {
  type?: WeGridRangeChartType;
  stacked?: boolean;
  showValues?: boolean;
  sort?: WeGridRangeChartSort;
  /** The dashed average line */
  average?: boolean;
  /** Category and value axis titles from the column headers */
  axisTitles?: boolean;
  /** Smooth (true) or straight lines */
  smooth?: boolean;
}

/** The chart settings of a stored layout or a shared view — anything unknown is dropped */
export function weGridSanitizeChartSettings(input: unknown): WeGridChartSettings | undefined {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return undefined;
  const o = input as Record<string, unknown>;
  const out: WeGridChartSettings = {};
  if (WE_GRID_RANGE_CHART_TYPES.includes(o['type'] as WeGridRangeChartType)) out.type = o['type'] as WeGridRangeChartType;
  if (o['sort'] === 'none' || o['sort'] === 'desc' || o['sort'] === 'asc' || o['sort'] === 'label') out.sort = o['sort'];
  for (const key of ['stacked', 'showValues', 'average', 'axisTitles', 'smooth'] as const) {
    if (typeof o[key] === 'boolean') out[key] = o[key] as boolean;
  }
  return Object.keys(out).length ? out : undefined;
}

/** How rows that share a category become one point; `'none'` keeps one point per row */
export type WeGridRangeChartAggregate = 'none' | 'sum' | 'avg' | 'count' | 'min' | 'max';

export interface WeGridRangeChartSpec<T> {
  /** The category of a row: its label and the raw value behind it (what a click filters on); null charts rows in order */
  category: { label: (row: T) => string; raw: (row: T) => unknown } | null;
  series: { name: string; value: (row: T) => unknown }[];
  aggregate: WeGridRangeChartAggregate;
  /** Series become categories and categories series */
  switched?: boolean;
  /** Order of the categories — after combining and switching */
  sort?: WeGridRangeChartSort;
  /** Language whose alphabet `sort: 'label'` follows (BCP 47) — the runtime's by default */
  locale?: string;
}

export interface WeGridRangeChartResult {
  data: WeChartData;
  /** The raw category value behind each category — empty when switched or charted in row order */
  raws: unknown[];
}

/** Turns rows into chart data: one category per row (or per distinct category when aggregated), one series per value column */
export function weGridRangeChartData<T>(rows: readonly T[], spec: WeGridRangeChartSpec<T>): WeGridRangeChartResult {
  const { category, series, aggregate } = spec;
  const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const groups: { label: string; raw: unknown; rows: T[] }[] = [];
  if (category && aggregate !== 'none') {
    const byLabel = new Map<string, { label: string; raw: unknown; rows: T[] }>();
    for (const row of rows) {
      const label = category.label(row);
      let group = byLabel.get(label);
      if (!group) {
        group = { label, raw: category.raw(row), rows: [] };
        byLabel.set(label, group);
        groups.push(group);
      }
      group.rows.push(row);
    }
  } else {
    rows.forEach((row, i) => groups.push({ label: category ? category.label(row) : String(i + 1), raw: category?.raw(row), rows: [row] }));
  }
  const reduce = (values: (number | null)[]): number | null => {
    const nums = values.filter((v): v is number => v !== null);
    if (aggregate === 'none') return values[0] ?? null;
    if (aggregate === 'count') return nums.length;
    if (nums.length === 0) return null;
    if (aggregate === 'sum') return nums.reduce((a, b) => a + b, 0);
    if (aggregate === 'avg') return nums.reduce((a, b) => a + b, 0) / nums.length;
    return aggregate === 'min' ? Math.min(...nums) : Math.max(...nums);
  };
  const data: WeChartData = {
    categories: groups.map((g) => g.label),
    series: series.map((s) => ({ name: s.name, values: groups.map((g) => reduce(g.rows.map((r) => num(s.value(r))))) }))
  };
  const result: WeGridRangeChartResult = !spec.switched
    ? { data, raws: category ? groups.map((g) => g.raw) : [] }
    : {
        data: {
          categories: data.series.map((s) => s.name),
          series: data.categories.map((name, ci) => ({ name, values: data.series.map((s) => s.values[ci]) }))
        },
        raws: []
      };
  return spec.sort && spec.sort !== 'none' ? sortRangeChart(result, spec.sort, spec.locale) : result;
}

/** Reorders the categories, carrying every series' values and the raw values along */
function sortRangeChart(result: WeGridRangeChartResult, sort: WeGridRangeChartSort, locale?: string): WeGridRangeChartResult {
  const { categories, series } = result.data;
  const total = (c: number) => series.reduce((a, s) => a + (s.values[c] ?? 0), 0);
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' });
  const order = categories.map((_, i) => i);
  // Stable: equal totals keep the rows' order
  if (sort === 'label') order.sort((a, b) => collator.compare(categories[a], categories[b]) || a - b);
  else order.sort((a, b) => (sort === 'desc' ? total(b) - total(a) : total(a) - total(b)) || a - b);
  return {
    data: { categories: order.map((i) => categories[i]), series: series.map((s) => ({ name: s.name, values: order.map((i) => s.values[i]) })) },
    raws: result.raws.length ? order.map((i) => result.raws[i]) : []
  };
}

/**
 * The chart type that suits the data best, the dialog's suggestion: a line over an ordered axis
 * (dates, months), a scatter for two value columns charted row by row, a combo when two series
 * differ in size tenfold, a donut for a few positive parts of one whole, a bar chart for many or
 * long categories — a column chart otherwise.
 */
export function weGridRangeChartRecommend(data: WeChartData, hints: { ordered: boolean; rowOrder: boolean }): WeGridRangeChartType {
  const { categories, series } = data;
  const n = categories.length;
  if (!n || !series.length) return 'column';
  const finite = (v: number | null): v is number => v !== null && Number.isFinite(v);
  if (hints.rowOrder && series.length === 2 && n >= 3) return 'scatter';
  if (hints.ordered && n >= 3) return 'line';
  const peak = (s: (typeof series)[number]) => Math.max(0, ...s.values.filter(finite).map(Math.abs));
  if (series.length === 2) {
    const [a, b] = series.map(peak);
    if (a > 0 && b > 0 && Math.max(a, b) / Math.min(a, b) >= 10) return 'combo';
  }
  if (series.length === 1 && n >= 2 && n <= 6 && series[0].values.every((v) => v === null || v >= 0)) return 'donut';
  if (n > 12 || Math.max(...categories.map((c) => c.length)) > 14) return 'bar';
  return 'column';
}

/** Whether category values read as an ordered axis — dates, or ISO dates and months */
export function weGridRangeChartOrdered(raws: readonly unknown[]): boolean {
  return raws.length > 0 && raws.every((r) => r instanceof Date || (typeof r === 'string' && /^\d{4}-\d{2}(-\d{2})?/.test(r)));
}

/** Whether a category column repeats a label — then combining is the sensible default */
export function weGridRangeChartRepeats<T>(rows: readonly T[], label: (row: T) => string): boolean {
  const seen = new Set<string>();
  for (const row of rows) {
    const l = label(row);
    if (seen.has(l)) return true;
    seen.add(l);
  }
  return false;
}

/** Chart types Excel draws natively; the rest go into the workbook as data only */
const XLSX_TYPES: Partial<Record<WeGridRangeChartType, WeGridXlsxChart['type']>> = { column: 'column', bar: 'bar', line: 'line', area: 'area', pie: 'pie', donut: 'donut' };

/** A worksheet with the chart's data in a table and, for the types Excel has, a native Excel chart over it */
export function weGridRangeChartSheet(name: string, categoryHeader: string, data: WeChartData, type: WeGridRangeChartType): WeGridXlsxSheet {
  const cells: WeGridXlsxCell[] = [{ ref: 'A1', value: categoryHeader, bold: true }];
  data.series.forEach((s, si) => cells.push({ ref: `${weGridColumnLetter(si + 1)}1`, value: s.name, bold: true }));
  data.categories.forEach((c, ci) => {
    cells.push({ ref: `A${ci + 2}`, value: c });
    data.series.forEach((s, si) => cells.push({ ref: `${weGridColumnLetter(si + 1)}${ci + 2}`, value: s.values[ci] ?? null }));
  });
  const last = data.categories.length + 1;
  const xlsxType = XLSX_TYPES[type];
  const sheet: WeGridXlsxSheet = { name, cells, widths: { 0: 180 } };
  if (xlsxType && data.categories.length > 0 && data.series.length > 0) {
    // A pie draws one series, as on screen
    const series = (xlsxType === 'pie' || xlsxType === 'donut' ? data.series.slice(0, 1) : data.series).map((_, si) => {
      const col = weGridColumnLetter(si + 1);
      return { name: `${col}1`, values: `${col}2:${col}${last}` };
    });
    sheet.chart = { type: xlsxType, categories: `A2:A${last}`, series, at: { col: data.series.length + 2, row: 1 } };
  }
  return sheet;
}
