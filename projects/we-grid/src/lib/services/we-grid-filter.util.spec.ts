import { WeGridColumnFilterState, isWeGridFilterActive, weGridFilterValueKey } from '../models/we-grid-filter.model';
import { weGridLocaleEn, weGridLocaleTr } from '../models/we-grid-locale.model';
import {
  applyWeGridFilters,
  weGridFilterChipLabel,
  weGridFilterOperatorLabel,
  weGridInFilterValueLabel,
  weGridQuickFilterValueToInputString
} from './we-grid-filter.util';

interface Row {
  code: string;
  status: number | null;
  amount: number;
}

const columns = [
  { field: 'code', type: 'text' as const },
  { field: 'status', type: 'number' as const },
  { field: 'amount', type: 'currency' as const }
];

const rows: Row[] = [
  { code: 'A1', status: 1, amount: 10 },
  { code: 'B2', status: 2, amount: 20 },
  { code: 'C3', status: null, amount: 30 },
  { code: 'D4', status: 1, amount: 40 }
];

function filters(...states: WeGridColumnFilterState[]): Map<string, WeGridColumnFilterState> {
  return new Map(states.map((s) => [s.field, s]));
}

describe('we-grid-filter.util — the "in" operator', () => {
  it('should treat a non-empty array as an active filter and an empty one as inactive', () => {
    expect(isWeGridFilterActive({ field: 'status', operator: 'in', value: [1] })).toBe(true);
    expect(isWeGridFilterActive({ field: 'status', operator: 'in', value: [] })).toBe(false);
    expect(isWeGridFilterActive({ field: 'status', operator: 'in', value: null })).toBe(false);
  });

  it('should keep only the rows whose value is in the selection', () => {
    const result = applyWeGridFilters(rows, filters({ field: 'status', operator: 'in', value: [1] }), columns);
    expect(result.map((r) => r.code)).toEqual(['A1', 'D4']);
  });

  it('should match a selection that came back from the backend as strings', () => {
    const result = applyWeGridFilters(rows, filters({ field: 'status', operator: 'in', value: ['1', '2'] }), columns);
    expect(result.map((r) => r.code)).toEqual(['A1', 'B2', 'D4']);
  });

  it('should select the blank rows through the null entry', () => {
    const result = applyWeGridFilters(rows, filters({ field: 'status', operator: 'in', value: [null] }), columns);
    expect(result.map((r) => r.code)).toEqual(['C3']);
  });

  it('should combine with another column filter', () => {
    const result = applyWeGridFilters(
      rows,
      filters({ field: 'status', operator: 'in', value: [1] }, { field: 'amount', operator: 'gt', value: 20 }),
      columns
    );
    expect(result.map((r) => r.code)).toEqual(['D4']);
  });

  it('should normalize a Date to a stable key so a reloaded row still matches', () => {
    const first = new Date('2026-01-15T00:00:00.000Z');
    const reloaded = new Date('2026-01-15T00:00:00.000Z');
    expect(weGridFilterValueKey(first)).toBe(weGridFilterValueKey(reloaded));
    expect(weGridFilterValueKey(null)).toBe(weGridFilterValueKey(''));
  });
});

describe('we-grid-filter.util — "in" labels', () => {
  it('should shorten a long selection to "a, b (+n)"', () => {
    expect(weGridInFilterValueLabel(['a', 'b', 'c', 'd', 'e'], String)).toBe('a, b (+3)');
    expect(weGridInFilterValueLabel(['a', 'b'], String)).toBe('a, b');
    expect(weGridInFilterValueLabel([], String)).toBe('');
  });

  it('should build the chip label from the supplied readable labels', () => {
    const label = weGridFilterChipLabel(
      { type: 'number', header: 'Durum' },
      { field: 'status', operator: 'in', value: [1, 2, 3] },
      weGridLocaleTr,
      (value) => `Durum ${value}`
    );
    expect(label).toBe('Durum: Durum 1, Durum 2 (+1)');
  });

  it('should fall back to the locale\'s empty label for the blank entry', () => {
    const label = weGridFilterChipLabel(
      { type: 'text', header: 'Kod' },
      { field: 'code', operator: 'in', value: [null] },
      weGridLocaleTr
    );
    expect(label).toBe(`Kod: ${weGridLocaleTr.emptyGroupValue}`);
  });
});

describe('we-grid-filter.util — text matching', () => {
  const cities = [
    { code: 'IST', city: 'İSTANBUL' },
    { code: 'IZM', city: 'İzmir' },
    { code: 'ANK', city: 'Ankara' }
  ];
  const cityColumns = [{ field: 'city', type: 'text' as const }];

  function matching(operator: 'contains' | 'startsWith' | 'equals', value: string, locale?: typeof weGridLocaleEn): string[] {
    return applyWeGridFilters(cities, filters({ field: 'city', operator, value }), cityColumns, locale).map((r) => r.code);
  }

  it('should match contains / startsWith / equals case-insensitively with the English default', () => {
    expect(matching('contains', 'KAR')).toEqual(['ANK']);
    expect(matching('startsWith', 'ank')).toEqual(['ANK']);
    expect(matching('equals', 'ankara')).toEqual(['ANK']);
    expect(matching('equals', 'ankar')).toEqual([]);
  });

  it('should match "İSTANBUL" against "istanbul" with the Turkish locale', () => {
    expect(matching('contains', 'istanbul', weGridLocaleTr)).toEqual(['IST']);
    expect(matching('startsWith', 'iz', weGridLocaleTr)).toEqual(['IZM']);
    expect(matching('equals', 'İZMİR', weGridLocaleTr)).toEqual(['IZM']);
  });

  it('should match "İSTANBUL" against "istanbul" with the English default too — the combining dot its lowercasing leaves on "İ" is dropped', () => {
    expect(matching('contains', 'istanbul')).toEqual(['IST']);
    expect(matching('contains', 'istanbul', weGridLocaleEn)).toEqual(['IST']);
    expect(matching('equals', 'izmir', weGridLocaleEn)).toEqual(['IZM']);
  });
});

describe('we-grid-filter.util — locale-aware chip labels', () => {
  it('should format number bounds with the locale\'s separators and currency', () => {
    const label = weGridFilterChipLabel({ type: 'currency', header: 'Tutar' }, { field: 'amount', operator: 'gt', value: 1234.5 }, weGridLocaleTr);
    expect(label).toContain('Tutar > ');
    expect(label).toContain('1.234,50');
    expect(label).toContain('₺');
  });

  it('should lowercase the before/after word with the locale\'s rules', () => {
    const label = weGridFilterChipLabel({ type: 'date', header: 'Tarih' }, { field: 'at', operator: 'before', value: '2026-09-11' }, weGridLocaleTr);
    expect(label).toContain('(öncesi)');
  });

  it('should keep the English chip text as it was', () => {
    expect(weGridFilterChipLabel({ type: 'number', header: 'Qty' }, { field: 'qty', operator: 'lt', value: 1234.5 })).toBe('Qty < 1,234.5');
  });
});

describe('weGridFilterOperatorLabel', () => {
  it('should read number comparisons as symbols and the rest as locale words', () => {
    expect(weGridFilterOperatorLabel('eq', 'number')).toBe('=');
    expect(weGridFilterOperatorLabel('eq', 'date')).toBe('Equals');
    expect(weGridFilterOperatorLabel('between', 'currency', weGridLocaleTr)).toBe('Aralık');
    expect(weGridFilterOperatorLabel('startsWith', 'text', weGridLocaleTr)).toBe('İle Başlar');
  });
});

describe('weGridQuickFilterValueToInputString', () => {
  it('should use the local calendar day of a date value, not the UTC day', () => {
    // 00:30 local is the previous UTC day anywhere east of UTC, 23:30 local the next one anywhere
    // west of it — 0.3.0 used the UTC day and got one of the two wrong outside UTC.
    expect(weGridQuickFilterValueToInputString(new Date(2026, 8, 11, 0, 30), 'datetime')).toBe('2026-09-11');
    expect(weGridQuickFilterValueToInputString(new Date(2026, 8, 11, 23, 30).toISOString(), 'date')).toBe('2026-09-11');
  });

  it('should return null for a value that is not a date', () => {
    expect(weGridQuickFilterValueToInputString('not a date', 'date')).toBeNull();
  });
});

describe('we-grid-filter.util — the newer column types', () => {
  const typed = [
    { field: 'qty', type: 'integer' as const },
    { field: 'rate', type: 'percent' as const },
    { field: 'price', type: 'currency' as const, minorUnits: true },
    { field: 'mail', type: 'email' as const }
  ];
  const data = [
    { qty: 3, rate: 0.1, price: 1999, mail: 'ada@example.com' },
    { qty: 8, rate: 0.35, price: 45000, mail: 'bob@example.org' }
  ];

  it('compares integer, percent and minor-unit columns numerically, in stored units', () => {
    expect(applyWeGridFilters(data, filters({ field: 'qty', operator: 'gt', value: 5 }), typed).length).toBe(1);
    expect(applyWeGridFilters(data, filters({ field: 'rate', operator: 'lt', value: 0.2 }), typed).length).toBe(1);
    expect(applyWeGridFilters(data, filters({ field: 'price', operator: 'between', value: 1000, value2: 5000 }), typed)).toEqual([data[0]]);
  });

  it('searches an email column as text', () => {
    expect(applyWeGridFilters(data, filters({ field: 'mail', operator: 'contains', value: '.org' }), typed)).toEqual([data[1]]);
  });

  it('labels a minor-unit chip in major units and a percent chip as a percentage', () => {
    expect(weGridFilterChipLabel({ type: 'currency', minorUnits: true, header: 'Price' }, { field: 'price', operator: 'gt', value: 1999 })).toBe(
      'Price > $19.99'
    );
    expect(weGridFilterChipLabel({ type: 'percent', header: 'Rate' }, { field: 'rate', operator: 'lt', value: 0.2 })).toBe('Rate < 20%');
  });

  it('labels a chip through the column formatter', () => {
    const label = weGridFilterChipLabel(
      { type: 'number', header: 'Weight', formatter: (v) => `${v} kg` },
      { field: 'w', operator: 'eq', value: 5 }
    );
    expect(label).toBe('Weight = 5 kg');
  });

  it('shows the = symbol for every numeric type', () => {
    expect(weGridFilterOperatorLabel('eq', 'integer')).toBe('=');
    expect(weGridFilterOperatorLabel('eq', 'percent')).toBe('=');
  });
});

describe('we-grid-filter.util — date filters', () => {
  it('leave the row dates alone', () => {
    const at = new Date(2024, 4, 10, 15, 30);
    const dated = [{ when: at }];
    const result = applyWeGridFilters(dated, filters({ field: 'when', operator: 'eq', value: '2024-05-10' }), [{ field: 'when', type: 'date' as const }]);
    expect(result.length).toBe(1);
    expect(at.getHours()).toBe(15);
    expect(at.getMinutes()).toBe(30);
  });
});

describe('we-grid-filter.util — the "allWords" operator', () => {
  const products = [
    { name: 'Benzin deposu OEM siyah drif' },
    { name: 'benzin deposu oem beyaz cg' },
    { name: 'Yağ filtresi OEM' }
  ];
  const nameColumn = [{ field: 'name', type: 'text' as const }];
  const find = (value: string) =>
    applyWeGridFilters(products, filters({ field: 'name', operator: 'allWords', value }), nameColumn).map((p) => p.name);

  it('matches every typed word in any order, as part of a word, ignoring case', () => {
    expect(find('deposu benzin')).toEqual(['Benzin deposu OEM siyah drif', 'benzin deposu oem beyaz cg']);
    expect(find('oem depo benzin')).toEqual(['Benzin deposu OEM siyah drif', 'benzin deposu oem beyaz cg']);
    expect(find('  oem   siyah ')).toEqual(['Benzin deposu OEM siyah drif']);
    expect(find('oem')).toEqual(products.map((p) => p.name));
  });

  it('drops a row when any one word is missing, and passes everything for blank input', () => {
    expect(find('benzin kırmızı')).toEqual([]);
    expect(find('   ')).toEqual(products.map((p) => p.name));
  });

  it('is labelled in both languages', () => {
    expect(weGridFilterOperatorLabel('allWords', 'text', weGridLocaleEn)).toBe('All words');
    expect(weGridFilterOperatorLabel('allWords', 'text', weGridLocaleTr)).toBe('Tüm Kelimeler');
  });
});
