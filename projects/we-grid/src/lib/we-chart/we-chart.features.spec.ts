import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WeChartComponent } from './we-chart.component';
import { WeChartCurve, WeChartData, WeChartType, weChartAverage, weChartCurveCommands, weChartMonotone, weChartTreemap } from './we-chart.util';

describe('weChartMonotone', () => {
  it('passes through every point and never overshoots its neighbours', () => {
    const pts: [number, number][] = [
      [0, 100],
      [50, 20],
      [100, 20],
      [150, 90],
      [200, 10]
    ];
    const segs = weChartMonotone(pts);
    expect(segs.map((s) => s.to)).toEqual(pts.slice(1));
    segs.forEach((seg, i) => {
      const lo = Math.min(pts[i][1], pts[i + 1][1]);
      const hi = Math.max(pts[i][1], pts[i + 1][1]);
      // Both control points stay within the two points' range — the curve can't leave it
      for (const [, y] of [seg.c1, seg.c2]) {
        expect(y).toBeGreaterThanOrEqual(lo - 0.05);
        expect(y).toBeLessThanOrEqual(hi + 0.05);
      }
    });
    // A flat stretch stays flat
    expect(segs[1].c1[1]).toBe(20);
    expect(segs[1].c2[1]).toBe(20);
  });

  it('draws straight segments when asked, or with fewer than three points', () => {
    const pts: [number, number][] = [
      [0, 0],
      [10, 5],
      [20, 0]
    ];
    expect(weChartCurveCommands(pts, 'straight')).toBe('L10,5 L20,0');
    expect(weChartCurveCommands(pts.slice(0, 2), 'smooth')).toBe('L10,5');
    expect(weChartCurveCommands(pts, 'smooth')).toMatch(/^C/);
  });
});

describe('weChartTreemap', () => {
  it('tiles the box with areas in proportion to the values, skipping empty and negative ones', () => {
    const cells = weChartTreemap([60, null, 30, -5, 10], 0, 0, 200, 100);
    expect(cells.map((c) => c.index).sort()).toEqual([0, 2, 4]);
    const area = (i: number) => cells.filter((c) => c.index === i).reduce((a, c) => a + c.w * c.h, 0);
    expect(area(0)).toBeCloseTo(12000, 3);
    expect(area(2)).toBeCloseTo(6000, 3);
    expect(area(4)).toBeCloseTo(2000, 3);
    for (const c of cells) {
      expect(c.x).toBeGreaterThanOrEqual(-1e-9);
      expect(c.y).toBeGreaterThanOrEqual(-1e-9);
      expect(c.x + c.w).toBeLessThanOrEqual(200 + 1e-9);
      expect(c.y + c.h).toBeLessThanOrEqual(100 + 1e-9);
    }
    expect(weChartTreemap([0, null], 0, 0, 100, 100)).toEqual([]);
  });
});

describe('weChartAverage', () => {
  it('averages every value, or the category totals when stacked', () => {
    const series = [
      { name: 'A', values: [10, 20, null] },
      { name: 'B', values: [30, null, 40] }
    ];
    expect(weChartAverage(series, false)).toBe(25);
    expect(weChartAverage(series, true)).toBeCloseTo((40 + 20 + 40) / 3, 6);
    expect(weChartAverage([{ name: 'A', values: [null] }], false)).toBeNull();
  });
});

@Component({
  standalone: true,
  imports: [WeChartComponent],
  template: `
    <div style="width: 640px">
      <we-chart
        [type]="type"
        [data]="data"
        title="Sales"
        [curve]="curve"
        [showAverage]="showAverage"
        [target]="target"
        [categoryAxisTitle]="categoryAxisTitle"
        [valueAxisTitle]="valueAxisTitle"
        [animated]="animated"
      />
    </div>
  `
})
class FeaturesHostComponent {
  type: WeChartType = 'column';
  curve: WeChartCurve = 'smooth';
  showAverage = false;
  target: number | undefined;
  categoryAxisTitle = '';
  valueAxisTitle = '';
  animated = true;
  data: WeChartData = {
    categories: ['Jan', 'Feb', 'Mar', 'Apr'],
    series: [
      { name: 'North', values: [10, 20, 30, 40] },
      { name: 'South', values: [5, 15, 25, 35] }
    ]
  };
}

describe('WeChartComponent — 0.66.0 features', () => {
  let fixture: ComponentFixture<FeaturesHostComponent>;
  let host: FeaturesHostComponent;
  const el = (): HTMLElement => fixture.nativeElement;
  const all = (selector: string): Element[] => Array.from(el().querySelectorAll(selector));
  const set = (patch: Partial<FeaturesHostComponent>): void => {
    Object.assign(host, patch);
    fixture.detectChanges();
  };
  const legendButtons = (): HTMLButtonElement[] => all('.we-chart__legend-item') as HTMLButtonElement[];

  beforeEach(() => {
    fixture = TestBed.createComponent(FeaturesHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((c) => c.replaceChildren()));

  it('hides a series from the legend, keeps the other colours, and never hides the last one', () => {
    expect(all('.we-chart__mark').length).toBe(8);
    const southColor = (all('.we-chart__mark')[1] as SVGPathElement).style.fill;
    legendButtons()[0].click();
    fixture.detectChanges();
    expect(legendButtons()[0].getAttribute('aria-pressed')).toBe('false');
    expect(all('.we-chart__mark').length).toBe(4);
    expect((all('.we-chart__mark')[0] as SVGPathElement).style.fill).toBe(southColor);
    // The table still carries every number
    expect(el().querySelector('.we-chart__table')).toBeNull();
    legendButtons()[1].click();
    fixture.detectChanges();
    expect(all('.we-chart__mark').length).toBe(4);
    legendButtons()[0].click();
    fixture.detectChanges();
    expect(all('.we-chart__mark').length).toBe(8);
  });

  it('hides a pie slice from the legend', () => {
    set({ type: 'pie' });
    expect(all('.we-chart__mark--slice').length).toBe(4);
    legendButtons()[2].click();
    fixture.detectChanges();
    expect(all('.we-chart__mark--slice').length).toBe(3);
  });

  it('fades the other series while a legend entry is pointed at', () => {
    legendButtons()[1].dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    const dim = all('.we-chart__mark').map((m) => m.classList.contains('we-chart__mark--dim'));
    expect(dim).toEqual([true, false, true, false, true, false, true, false]);
  });

  it('draws the average and target lines with their labels, within the value axis', () => {
    set({ showAverage: true, target: 90 });
    const labels = all('.we-chart__ref-label').map((t) => t.textContent);
    expect(labels).toEqual(['Average: 22.5', 'Target: 90']);
    expect(all('.we-chart__ref--target').length).toBe(1);
    const top = Math.min(...all('.we-chart__grid').map((l) => Number(l.getAttribute('y1'))));
    expect(Number(all('.we-chart__ref')[1].getAttribute('y1'))).toBeGreaterThanOrEqual(top);
  });

  it('names the axes, the value axis turned up the left', () => {
    set({ categoryAxisTitle: 'Month', valueAxisTitle: 'Revenue' });
    const titles = all('.we-chart__axis-title');
    expect(titles.map((t) => t.textContent)).toEqual(['Revenue', 'Month']);
    expect(titles[0].getAttribute('transform')).toContain('rotate(-90');
    expect(titles[1].getAttribute('transform')).toBeNull();
  });

  it('turns crowded category labels instead of dropping most of them', () => {
    const categories = Array.from({ length: 24 }, (_, i) => `Category number ${i + 1}`);
    set({ data: { categories, series: [{ name: 'A', values: categories.map((_, i) => i + 1) }] } });
    const ticks = all('text.we-chart__tick[transform]');
    expect(ticks.length).toBeGreaterThan(12);
    expect(ticks[0].getAttribute('transform')).toContain('rotate(-40');
  });

  it('runs lines through smooth curves, or straight ones when asked', () => {
    set({ type: 'line' });
    expect(all('.we-chart__line')[0].getAttribute('d')).toContain('C');
    set({ curve: 'straight' });
    expect(all('.we-chart__line')[0].getAttribute('d')).not.toContain('C');
  });

  it('fills an area with a fading gradient of its own colour', () => {
    set({ type: 'area' });
    const area = all('.we-chart__area')[0];
    const id = /url\(#([^)]+)\)/.exec(area.getAttribute('fill') ?? '')![1];
    expect(el().querySelector(`linearGradient[id="${id}"]`)).not.toBeNull();
  });

  it('draws a combo: columns for the first series, a line on its own right-hand axis for the rest', () => {
    set({
      type: 'combo',
      data: {
        categories: ['Q1', 'Q2', 'Q3'],
        series: [
          { name: 'Revenue', values: [120000, 150000, 90000] },
          { name: 'Margin %', values: [12, 18, 9] }
        ]
      }
    });
    expect(all('.we-chart__mark').length).toBe(3);
    expect(all('.we-chart__line').length).toBe(1);
    expect(all('.we-chart__dot').length).toBe(3);
    const right = all('text.we-chart__tick[text-anchor="start"]').map((t) => t.textContent);
    expect(right).toContain('20');
    expect(legendButtons().map((b) => b.textContent?.trim())).toEqual(['Revenue', 'Margin %']);
  });

  it('draws a scatter: one point per category at (first series, second series), with both values in the tooltip', () => {
    set({
      type: 'scatter',
      data: {
        categories: ['Bolt', 'Nut', 'Gear', 'Pin'],
        series: [
          { name: 'Price', values: [2, 4, null, 8] },
          { name: 'Sold', values: [50, 30, 20, 10] }
        ]
      }
    });
    const dots = all('.we-chart__dot');
    expect(dots.length).toBe(3);
    const xs = dots.map((d) => Number(d.getAttribute('cx')));
    expect(xs[0]).toBeLessThan(xs[1]);
    expect(el().querySelector('.we-chart__legend')).toBeNull();
    dots[1].dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    const tip = document.querySelector('.we-chart__tip')!.textContent ?? '';
    expect(tip).toContain('Nut');
    expect(tip).toContain('Price');
    expect(tip).toContain('Sold');
  });

  it('draws a treemap of the first series with names inside the rectangles that fit them', () => {
    set({
      type: 'treemap',
      data: { categories: ['Laptops', 'Audio', 'Cables'], series: [{ name: 'Revenue', values: [600, 300, 100] }] }
    });
    expect(all('.we-chart__mark').length).toBe(3);
    expect(all('.we-chart__value-label').map((t) => t.textContent)).toContain('Laptops');
    expect(el().querySelector('.we-chart__legend')).toBeNull();
  });

  it('grows the marks in again when the data changes, unless switched off', () => {
    const layer = (): Element => el().querySelector('.we-chart__layer')!;
    expect(el().querySelector('.we-chart--animated')).not.toBeNull();
    expect(layer().classList).toContain('we-chart__layer--y');
    const again = layer().classList.contains('we-chart__layer--again');
    set({ data: { ...host.data } });
    expect(layer().classList.contains('we-chart__layer--again')).toBe(!again);
    set({ animated: false });
    expect(el().querySelector('.we-chart--animated')).toBeNull();
  });
});
