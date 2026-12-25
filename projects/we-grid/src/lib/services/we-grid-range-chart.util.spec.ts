import {
  weGridRangeChartData,
  weGridRangeChartOrdered,
  weGridRangeChartRecommend,
  weGridRangeChartRepeats,
  weGridRangeChartSheet,
  WeGridRangeChartSpec,
  weGridSanitizeChartSettings
} from './we-grid-range-chart.util';

interface Sale {
  city: string;
  code: number;
  qty: number | null;
  amount: number;
}

describe('we-grid-range-chart.util', () => {
  const rows: Sale[] = [
    { city: 'İzmir', code: 35, qty: 2, amount: 10 },
    { city: 'Ankara', code: 6, qty: null, amount: 4 },
    { city: 'İzmir', code: 35, qty: 5, amount: 1 }
  ];
  const spec = (over: Partial<WeGridRangeChartSpec<Sale>> = {}): WeGridRangeChartSpec<Sale> => ({
    category: { label: (r) => r.city, raw: (r) => r.code },
    series: [
      { name: 'Qty', value: (r) => r.qty },
      { name: 'Amount', value: (r) => r.amount }
    ],
    aggregate: 'none',
    ...over
  });

  it('charts one point per row without combining', () => {
    const { data, raws } = weGridRangeChartData(rows, spec());
    expect(data.categories).toEqual(['İzmir', 'Ankara', 'İzmir']);
    expect(data.series[0].values).toEqual([2, null, 5]);
    expect(raws).toEqual([35, 6, 35]);
  });

  it('combines rows of the same category with each function, first-seen order', () => {
    const run = (aggregate: WeGridRangeChartSpec<Sale>['aggregate']) => weGridRangeChartData(rows, spec({ aggregate })).data;
    expect(run('sum').categories).toEqual(['İzmir', 'Ankara']);
    expect(run('sum').series.map((s) => s.values)).toEqual([[7, null], [11, 4]]);
    expect(run('avg').series[1].values).toEqual([5.5, 4]);
    expect(run('count').series[0].values).toEqual([2, 0]);
    expect(run('min').series[1].values).toEqual([1, 4]);
    expect(run('max').series[1].values).toEqual([10, 4]);
    expect(weGridRangeChartData(rows, spec({ aggregate: 'sum' })).raws).toEqual([35, 6]);
  });

  it('numbers the rows when there is no category column', () => {
    const { data, raws } = weGridRangeChartData(rows, spec({ category: null }));
    expect(data.categories).toEqual(['1', '2', '3']);
    expect(raws).toEqual([]);
  });

  it('swaps series and categories', () => {
    const { data, raws } = weGridRangeChartData(rows, spec({ aggregate: 'sum', switched: true }));
    expect(data.categories).toEqual(['Qty', 'Amount']);
    expect(data.series).toEqual([
      { name: 'İzmir', values: [7, 11] },
      { name: 'Ankara', values: [null, 4] }
    ]);
    expect(raws).toEqual([]);
  });

  it('tells whether a category repeats', () => {
    expect(weGridRangeChartRepeats(rows, (r) => r.city)).toBeTrue();
    expect(weGridRangeChartRepeats(rows.slice(0, 2), (r) => r.city)).toBeFalse();
  });

  it('writes the data as a table with a native Excel chart beside it', () => {
    const data = weGridRangeChartData(rows, spec({ aggregate: 'sum' })).data;
    const sheet = weGridRangeChartSheet('Chart', 'City', data, 'column');
    expect(sheet.cells.find((c) => c.ref === 'C3')?.value).toBe(4);
    expect(sheet.chart).toEqual({
      type: 'column',
      categories: 'A2:A3',
      series: [
        { name: 'B1', values: 'B2:B3' },
        { name: 'C1', values: 'C2:C3' }
      ],
      at: { col: 4, row: 1 }
    });
    expect(weGridRangeChartSheet('Chart', 'City', data, 'pie').chart?.series.length).toBe(1);
    expect(weGridRangeChartSheet('Chart', 'City', data, 'funnel').chart).toBeUndefined();
  });
});

describe('range chart order, suggestion and remembered settings', () => {
  const rows = [
    { city: 'Bursa', amount: 5 },
    { city: 'adana', amount: 30 },
    { city: 'Çorum', amount: 12 }
  ];
  const spec = (sort: 'none' | 'desc' | 'asc' | 'label') => ({
    category: { label: (r: (typeof rows)[number]) => r.city, raw: (r: (typeof rows)[number]) => `raw-${r.city}` },
    series: [{ name: 'Amount', value: (r: (typeof rows)[number]) => r.amount }],
    aggregate: 'sum' as const,
    sort,
    locale: 'tr-TR'
  });

  it('orders categories by value or by name, carrying the raw values that a click filters on', () => {
    const desc = weGridRangeChartData(rows, spec('desc'));
    expect(desc.data.categories).toEqual(['adana', 'Çorum', 'Bursa']);
    expect(desc.data.series[0].values).toEqual([30, 12, 5]);
    expect(desc.raws).toEqual(['raw-adana', 'raw-Çorum', 'raw-Bursa']);
    expect(weGridRangeChartData(rows, spec('asc')).data.categories).toEqual(['Bursa', 'Çorum', 'adana']);
    // Turkish alphabet: Ç after C, case ignored
    expect(weGridRangeChartData(rows, spec('label')).data.categories).toEqual(['adana', 'Bursa', 'Çorum']);
    expect(weGridRangeChartData(rows, spec('none')).data.categories).toEqual(['Bursa', 'adana', 'Çorum']);
  });

  it('suggests the type that suits the data', () => {
    const one = (categories: string[], values: number[]) => ({ categories, series: [{ name: 'A', values }] });
    expect(weGridRangeChartRecommend(one(['2026-01', '2026-02', '2026-03'], [1, 2, 3]), { ordered: true, rowOrder: false })).toBe('line');
    expect(weGridRangeChartRecommend(one(['A', 'B', 'C'], [1, 2, 3]), { ordered: false, rowOrder: false })).toBe('donut');
    expect(weGridRangeChartRecommend(one(['A', 'B', 'C'], [1, -2, 3]), { ordered: false, rowOrder: false })).toBe('column');
    const many = Array.from({ length: 15 }, (_, i) => `C${i}`);
    expect(weGridRangeChartRecommend(one(many, many.map((_, i) => i)), { ordered: false, rowOrder: false })).toBe('bar');
    const two = { categories: ['A', 'B', 'C'], series: [{ name: 'Revenue', values: [10000, 20000, 15000] }, { name: 'Margin', values: [10, 20, 15] }] };
    expect(weGridRangeChartRecommend(two, { ordered: false, rowOrder: false })).toBe('combo');
    expect(weGridRangeChartRecommend(two, { ordered: false, rowOrder: true })).toBe('scatter');
    expect(weGridRangeChartRecommend({ categories: [], series: [] }, { ordered: false, rowOrder: false })).toBe('column');
  });

  it('reads dates and ISO months as an ordered axis', () => {
    expect(weGridRangeChartOrdered([new Date(), '2026-03', '2026-04-01'])).toBeTrue();
    expect(weGridRangeChartOrdered(['İzmir', '2026-03'])).toBeFalse();
    expect(weGridRangeChartOrdered([])).toBeFalse();
  });

  it('keeps only known chart settings from storage', () => {
    expect(weGridSanitizeChartSettings({ type: 'combo', sort: 'desc', average: true, smooth: 'yes', type2: 1 })).toEqual({ type: 'combo', sort: 'desc', average: true });
    expect(weGridSanitizeChartSettings({ type: 'radar' })).toBeUndefined();
    expect(weGridSanitizeChartSettings('combo')).toBeUndefined();
    expect(weGridSanitizeChartSettings(null)).toBeUndefined();
  });
});
