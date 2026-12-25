import { FlexibleConnectedPositionStrategy, Overlay, OverlayRef } from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  EmbeddedViewRef,
  EventEmitter,
  Inject,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  TemplateRef,
  ViewChild,
  ViewContainerRef
} from '@angular/core';
import { WE_GRID_LOCALE, WeGridLocale } from '../models/we-grid-locale.model';
import {
  WE_CHART_MAX_SERIES,
  WeChartCurve,
  WeChartData,
  WeChartPointClickEvent,
  WeChartType,
  weChartArc,
  weChartAverage,
  weChartBarLabelFits,
  weChartBarPath,
  weChartColor,
  weChartColumnLabelFits,
  weChartCurveCommands,
  weChartFold,
  weChartHeatShade,
  weChartLabelCollides,
  weChartLabelColor,
  weChartLabelFitsInside,
  weChartLabelWidth,
  weChartPieLabelFits,
  weChartRoundRect,
  weChartStackedLabelFits,
  weChartStatusColor,
  weChartSummary,
  weChartTicks,
  weChartTreemap,
  weChartWaterfall
} from './we-chart.util';

let nextChartId = 0;

interface Mark {
  /** SVG path of the mark */
  d: string;
  color: string;
  series: number;
  category: number;
  /** Heatmap cells: the value as the colour's strength */
  opacity?: number;
}

interface ValueLabel {
  x: number;
  y: number;
  text: string;
  anchor: 'start' | 'middle' | 'end';
  /** Set only when the label sits inside a coloured mark and needs contrasting text */
  color?: string;
  /** Extra class — the big centre value of a gauge or donut, its caption, progress row texts */
  cls?: string;
}

/** A line across the plot at a value — the average, or the target */
interface RefLine {
  pos: number;
  label: string;
  kind: 'average' | 'target';
}

/** A legend entry — `key` is what hiding it hides: a series name, or a category on a pie */
interface LegendItem {
  key: string;
  label: string;
  color: string;
  /** Series index, or category index on a pie — what the hover highlights */
  index: number;
  off: boolean;
}

interface Hit {
  x: number;
  y: number;
  w: number;
  h: number;
  category: number;
  series: number | null;
}

const PIE_LIKE: readonly WeChartType[] = ['pie', 'donut', 'radialBar', 'funnel', 'treemap'];
const SPARKLINE_HEIGHT = 40;
/** Category labels of a crowded axis turn by this much (degrees) instead of dropping most of them */
const LABEL_TURN = 40;

/**
 * `<we-chart>` — column, bar, line, area, pie, donut, gauge, radial bar, progress, funnel,
 * sparkline, waterfall, heatmap, combo, scatter and treemap charts in plain SVG, themed by the grid's
 * CSS variables (`--we-grid-chart-1` … `-8`). Hovering shows the values, the legend names every
 * series, and a table view carries the same numbers for screen readers and print.
 */
@Component({
  selector: 'we-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './we-chart.component.html',
  styleUrls: ['./we-chart.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WeChartComponent implements OnChanges, AfterViewInit, OnDestroy {
  @Input() type: WeChartType = 'column';
  @Input() data: WeChartData = { categories: [], series: [] };
  /** Stack the series (column, bar, area) instead of placing them side by side */
  @Input() stacked = false;
  /** Shown above the chart; also the chart's accessible name */
  @Input() title = '';
  @Input() height = 300;
  /** Value text in tooltips, labels and the table — the locale's number format otherwise */
  @Input() valueFormatter?: (value: number) => string;
  /** Start in the table view */
  @Input() showTable = false;
  /** Draw each data point's value on the chart, using `valueFormatter` */
  @Input() showValues = false;
  /** Gauge, radial bar and progress (without a target series): the value of a full arc/bar — the data's own maximum otherwise */
  @Input() max?: number;
  /**
   * Gauge: the target, marked on the arc; the arc turns green at ≥ 100%, amber at ≥ 70%, red below.
   * Column, bar, line, area and combo: a dashed line at this value.
   */
  @Input() target?: number;
  /** Donut: show the total in the middle, with this caption under it (`''` for the total alone) */
  @Input() centerLabel?: string;
  /** Shows the chart's text summary (highest, lowest, total, trend) under it — screen readers get it either way */
  @Input() showSummary = false;
  /** How line, area and combo lines run between points — `smooth` never overshoots a value */
  @Input() curve: WeChartCurve = 'smooth';
  /** Grow the marks in when the chart appears or its data changes — never under `prefers-reduced-motion` */
  @Input() animated = true;
  /** Column, bar, line, area and combo: a dashed line at the average of the values (stacked: of the category totals) */
  @Input() showAverage = false;
  /** Title of the category axis — on a scatter chart, of the horizontal value axis */
  @Input() categoryAxisTitle = '';
  /** Title of the value axis */
  @Input() valueAxisTitle = '';

  /** A mark (bar, point, slice, ring, row, funnel step) or a category band was clicked, or Enter pressed on it */
  @Output() pointClick = new EventEmitter<WeChartPointClickEvent>();

  @ViewChild('tipTpl', { static: true }) private tipTpl?: TemplateRef<unknown>;

  width = 600;
  /** What is plotted — `full` with the series (or pie categories) the user hid from the legend emptied */
  shown: WeChartData = { categories: [], series: [] };
  /** The data after folding into "Other", before hiding — the legend and the table show all of it */
  full: WeChartData = { categories: [], series: [] };
  /** Legend keys the user switched off */
  readonly hidden = new Set<string>();
  /** The legend entry under the pointer or focus — the rest of the chart fades back */
  legendHover: number | null = null;
  /** Bumped when the data or the type changes — its parity switches the animation, so the marks grow in again */
  animKey = 0;
  /** Where the marks grow from: the baseline, the centre of a ring, or nowhere (they fade in) */
  anim: { kind: 'y' | 'x' | 'pop' | 'fade'; origin: string } = { kind: 'fade', origin: '0 0' };
  /** The chart in one sentence — the plot's accessible description */
  summaryText = '';
  private readonly uid = nextChartId++;
  readonly summaryId = `we-chart-summary-${this.uid}`;
  /** The value the arrow keys are on, while the plot has keyboard focus */
  kbd: { category: number; series: number } | null = null;
  /** What the polite live region last announced */
  liveText = '';
  marks: Mark[] = [];
  lines: { d: string; area: string | null; color: string; series: number }[] = [];
  dots: { x: number; y: number; color: string; series: number; category: number }[] = [];
  /** Background rails of gauge, radial bar and progress — and target markers */
  tracks: { d: string; target?: boolean }[] = [];
  labels: ValueLabel[] = [];
  hits: Hit[] = [];
  ticks: { value: number; pos: number; label: string }[] = [];
  xLabels: { pos: number; text: string; anchor: 'middle' | 'end'; turned?: boolean }[] = [];
  /** Scatter: the horizontal value axis; combo: the right-hand axis of the line series */
  xTicks: { value: number; pos: number; label: string }[] = [];
  rightTicks: { value: number; pos: number; label: string }[] = [];
  refLines: RefLine[] = [];
  axisTitles: { x: number; y: number; text: string; turned: boolean }[] = [];
  /** Heatmap: the series names down the left, and the colour scale from lowest to highest value */
  rowLabels: { pos: number; text: string }[] = [];
  swatches: { x: number; y: number; w: number; h: number; opacity: number }[] = [];
  plot = { left: 0, top: 12, right: 0, bottom: 0 };
  baseline = 0;
  hover: { x: number; y: number; category: number; series: number | null; band?: Hit } | null = null;
  total = 0;
  /** The drawn height — `height`, or 40px for a sparkline left at the default height */
  h = 300;

  private observer?: ResizeObserver;
  /** The tooltip lives in the CDK overlay container on `body`, so no `overflow` or `transform` ancestor clips or offsets it */
  private tipRef?: OverlayRef;
  private tipPosition?: FlexibleConnectedPositionStrategy;
  private tipView?: EmbeddedViewRef<unknown>;
  // The tooltip sits at fixed viewport coordinates — any scroll or resize hides it rather than leave it behind
  private readonly onViewportChange = () =>
    this.zone.run(() => {
      this.hideTip();
      this.cdr.markForCheck();
    });

  constructor(
    @Inject(WE_GRID_LOCALE) readonly locale: WeGridLocale,
    private readonly host: ElementRef<HTMLElement>,
    private readonly zone: NgZone,
    private readonly cdr: ChangeDetectorRef,
    private readonly overlay: Overlay,
    private readonly viewContainerRef: ViewContainerRef
  ) {}

  get isPie(): boolean {
    return this.type === 'pie' || this.type === 'donut';
  }

  /** One series over categories, coloured by category: pie, donut, radial bar, funnel */
  get categorical(): boolean {
    return PIE_LIKE.includes(this.type);
  }

  /** Charts with value and category axes */
  get axes(): boolean {
    return (
      this.type === 'column' || this.type === 'bar' || this.type === 'line' || this.type === 'area' || this.type === 'waterfall' || this.type === 'combo' || this.type === 'scatter'
    );
  }

  /** Charts whose hover lights up the whole category band behind the bars */
  get banded(): boolean {
    return this.type === 'column' || this.type === 'bar' || this.type === 'waterfall' || this.type === 'combo';
  }

  get clickable(): boolean {
    return this.pointClick.observed;
  }

  get horizontal(): boolean {
    return this.type === 'bar';
  }

  /** Legend entries — series, or for a pie the categories; a click hides or shows one */
  get legend(): LegendItem[] {
    const item = (key: string, color: string, index: number): LegendItem => ({ key, label: key, color, index, off: this.hidden.has(key) });
    if (this.type === 'treemap') return [];
    if (this.categorical) return this.full.categories.map((label, i) => item(label, weChartColor(i), i));
    if (this.type === 'gauge' || this.type === 'progress' || this.type === 'sparkline' || this.type === 'heatmap') return [];
    // A scatter's first series is the horizontal axis, not something drawn
    if (this.type === 'scatter') return this.full.series.length > 2 ? this.full.series.slice(1).map((s, i) => item(s.name, weChartColor(i), i + 1)) : [];
    return this.full.series.length > 1 ? this.full.series.map((s, i) => item(s.name, weChartColor(i), i)) : [];
  }

  /** The colour of series `i` — on a scatter chart the first series is the x axis and has none */
  seriesColor(i: number): string {
    return weChartColor(this.type === 'scatter' ? i - 1 : i);
  }

  /** The area fill of series `i` — unique per chart, as several charts share a page */
  gradientId(i: number): string {
    return `we-chart-${this.uid}-fill-${i}`;
  }

  /** Hides or shows a legend entry — never the last one showing */
  toggleLegend(key: string): void {
    if (this.hidden.has(key)) this.hidden.delete(key);
    else if (this.legend.filter((l) => !l.off).length > 1) this.hidden.add(key);
    else return;
    this.layout();
    this.cdr.markForCheck();
  }

  /** Faded while a legend entry is pointed at — everything but that series (or pie category) */
  legendDim(series: number, category: number): boolean {
    if (this.legendHover === null) return false;
    return this.categorical ? category !== this.legendHover : series !== this.legendHover;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['data'] || changes['type'] || changes['stacked']) this.animKey++;
    this.layout();
  }

  ngAfterViewInit(): void {
    if (typeof ResizeObserver === 'undefined') return;
    this.observer = new ResizeObserver((entries) => {
      const w = Math.floor(entries[0]?.contentRect.width ?? 0);
      if (w > 0 && Math.abs(w - this.width) > 1) {
        this.zone.run(() => {
          this.width = w;
          this.layout();
          this.cdr.markForCheck();
        });
      }
    });
    this.observer.observe(this.host.nativeElement);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.hideTip();
    this.tipRef?.dispose();
  }

  format(value: number | null | undefined): string {
    if (value === null || value === undefined) return '—';
    return this.valueFormatter ? this.valueFormatter(value) : new Intl.NumberFormat(this.locale.intlLocale, { maximumFractionDigits: 2 }).format(value);
  }

  share(value: number | null): string {
    if (!value || !this.total) return '';
    return new Intl.NumberFormat(this.locale.intlLocale, { style: 'percent', maximumFractionDigits: 1 }).format(value / this.total);
  }

  color(i: number): string {
    return weChartColor(i);
  }

  onHit(hit: Hit): void {
    this.hover = { x: hit.x + hit.w / 2, y: hit.y, category: hit.category, series: hit.series, band: this.banded ? hit : undefined };
    this.showTip();
  }

  hideTip(): void {
    this.hover = null;
    if (!this.tipRef?.hasAttached()) return;
    this.tipRef.detach();
    this.tipView = undefined;
    window.removeEventListener('scroll', this.onViewportChange, true);
    window.removeEventListener('resize', this.onViewportChange);
  }

  /** Above the hovered point, below it when there is no room, kept 8px inside the viewport */
  private showTip(): void {
    const matrix = this.host.nativeElement.querySelector('svg')?.getScreenCTM();
    if (!this.hover || !matrix || !this.tipTpl) return;
    // SVG units to viewport pixels — through the viewBox scaling and any ancestor transform
    const { x, y } = new DOMPoint(this.hover.x, this.hover.y).matrixTransform(matrix);
    const origin = { x, y };
    if (!this.tipRef || !this.tipPosition) {
      this.tipPosition = this.overlay
        .position()
        .flexibleConnectedTo(origin)
        .withPositions([
          { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom', offsetY: -8 },
          { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: 8 }
        ])
        .withFlexibleDimensions(false)
        .withPush(true)
        .withViewportMargin(8);
      this.tipRef = this.overlay.create({ positionStrategy: this.tipPosition });
      // The pane must not take the pointer, or it would end the hover it shows
      this.tipRef.overlayElement.style.pointerEvents = 'none';
    } else {
      this.tipPosition.setOrigin(origin);
    }
    if (!this.tipRef.hasAttached()) {
      this.tipView = this.tipRef.attach(new TemplatePortal(this.tipTpl, this.viewContainerRef));
      this.zone.runOutsideAngular(() => {
        window.addEventListener('scroll', this.onViewportChange, true);
        window.addEventListener('resize', this.onViewportChange);
      });
    }
    this.tipView?.detectChanges();
    this.tipRef.updatePosition();
  }

  /** Hover from a mark or dot drawn over the category bands */
  /**
   * Arrow keys on the plot: along the categories, and across the series (Up/Down; on a bar chart the
   * other way round). Home/End jump to the ends, Enter or Space selects, Esc leaves.
   */
  onPlotKey(event: KeyboardEvent): void {
    const n = this.shown.categories.length;
    if (!n || !this.steppable) return;
    const seriesCount = this.categorical || this.type === 'waterfall' ? 1 : Math.max(1, this.shown.series.length);
    const at = this.kbd ?? { category: -1, series: 0 };
    const along = this.horizontal ? { next: 'ArrowDown', prev: 'ArrowUp' } : { next: 'ArrowRight', prev: 'ArrowLeft' };
    // A heatmap's first series is the top row
    const across = this.horizontal
      ? { next: 'ArrowRight', prev: 'ArrowLeft' }
      : this.type === 'heatmap'
        ? { next: 'ArrowDown', prev: 'ArrowUp' }
        : { next: 'ArrowUp', prev: 'ArrowDown' };
    let { category, series } = at;
    if (event.key === along.next) category = Math.min(n - 1, category + 1);
    else if (event.key === along.prev) category = Math.max(0, category - 1);
    else if (event.key === across.next) series = (series + 1) % seriesCount;
    else if (event.key === across.prev) series = (series - 1 + seriesCount) % seriesCount;
    else if (event.key === 'Home') category = 0;
    else if (event.key === 'End') category = n - 1;
    else if ((event.key === 'Enter' || event.key === ' ') && this.kbd) {
      this.onPoint(this.kbd.category, this.kbd.series, event);
      return;
    } else if (event.key === 'Escape') {
      this.onPlotBlur();
      return;
    } else return;
    event.preventDefault();
    this.kbd = { category: Math.max(0, category), series };
    this.liveText = this.pointLabel(this.kbd.category, this.kbd.series);
    this.hoverCategory(this.kbd.category, this.kbd.series);
  }

  onPlotBlur(): void {
    this.kbd = null;
    this.hideTip();
  }

  /** Whether the arrow keys have values to step through — not on a sparkline, nor on a gauge's one value */
  get steppable(): boolean {
    return this.type !== 'sparkline' && this.type !== 'gauge';
  }

  /** A mark faded while another is hovered — another category, or on a heatmap another cell — or another legend entry pointed at */
  dimmed(m: Mark): boolean {
    if (this.legendDim(m.series, m.category)) return true;
    return !!this.hover && (this.hover.category !== m.category || (this.type === 'heatmap' && this.hover.series !== m.series));
  }

  /** The mark or dot the arrow keys are on */
  isKbd(category: number, series: number): boolean {
    return !!this.kbd && this.kbd.category === category && (this.categorical || this.kbd.series === series);
  }

  /** Hover for a category — the one cell of `series` where the chart has one per series (heatmap) */
  hoverCategory(category: number, series?: number): void {
    const hit = this.hits.find((h) => h.category === category && h.series === series) ?? this.hits.find((h) => h.category === category);
    if (hit) this.onHit(hit);
  }

  /** The click payload of category `category` — of one series, or of the whole category when `series` is null */
  point(category: number, series: number | null): WeChartPointClickEvent {
    const list = this.shown.series;
    if (this.type === 'gauge') return { category: list[0].name, series: list[0].name, value: this.total, index: 0 };
    // Progress always reports the value series — the second one is the target
    const s = series ?? (list.length === 1 || this.type === 'progress' ? 0 : null);
    const value = s !== null ? list[s].values[category] ?? 0 : list.reduce((a, x) => a + (x.values[category] ?? 0), 0);
    return { category: this.shown.categories[category], series: s !== null ? list[s].name : null, value, index: category };
  }

  pointLabel(category: number, series: number | null): string {
    const p = this.point(category, series);
    return `${p.category}${p.series && this.shown.series.length > 1 ? ` · ${p.series}` : ''}: ${this.format(p.value)}`;
  }

  onPoint(category: number, series: number | null, event?: Event): void {
    if (!this.clickable) return;
    event?.preventDefault();
    this.pointClick.emit(this.point(category, series));
  }

  toggleTable(): void {
    this.showTable = !this.showTable;
  }

  private layout(): void {
    const otherLabel = this.locale.chartOther;
    const byCategory = (count: number) => weChartFold({ categories: this.data.categories, series: this.data.series.slice(0, count) }, WE_CHART_MAX_SERIES, otherLabel, true);
    this.h = this.type === 'sparkline' && this.height === 300 ? SPARKLINE_HEIGHT : this.height;
    if (this.type === 'treemap') {
      // Largest first, so "Other" gathers the smallest rectangles, not whatever came last
      const first = this.data.series[0];
      const order = this.data.categories.map((_, i) => i).sort((a, b) => (first?.values[b] ?? 0) - (first?.values[a] ?? 0));
      const sorted = { categories: order.map((i) => this.data.categories[i]), series: first ? [{ name: first.name, values: order.map((i) => first.values[i]) }] : [] };
      this.shown = weChartFold(sorted, WE_CHART_MAX_SERIES, otherLabel, true);
    } else if (this.categorical) this.shown = byCategory(1);
    else if (this.type === 'progress') this.shown = byCategory(2);
    else if (this.type === 'gauge') this.shown = { categories: this.data.categories, series: this.data.series.slice(0, 1) };
    else if (this.type === 'waterfall') {
      // The first series' changes, and a last bar for where they end
      const first = this.data.series[0];
      const steps = weChartWaterfall(first?.values ?? []);
      this.shown = first
        ? { categories: [...this.data.categories, this.locale.chartTotal], series: [{ name: first.name, values: [...first.values, steps[steps.length - 1].to] }] }
        : { categories: [], series: [] };
    } else if (this.type === 'heatmap') {
      // Every series is a row of its own: folding rows into "Other" would add up unrelated cells
      this.shown = this.data;
    } else if (this.type === 'scatter') {
      // The first series is the x axis — the other eight keep their colours
      this.shown = this.data.series.length > WE_CHART_MAX_SERIES + 1 ? { categories: this.data.categories, series: [this.data.series[0], ...weChartFold({ categories: this.data.categories, series: this.data.series.slice(1) }, WE_CHART_MAX_SERIES, otherLabel).series] } : this.data;
    } else this.shown = weChartFold(this.data, WE_CHART_MAX_SERIES, otherLabel);
    this.full = this.shown;
    this.shown = this.withoutHidden(this.shown);
    this.kbd = null;
    this.summaryText = this.summarize();
    this.tracks = [];
    this.marks = [];
    this.lines = [];
    this.dots = [];
    this.labels = [];
    this.hits = [];
    this.ticks = [];
    this.xLabels = [];
    this.rowLabels = [];
    this.swatches = [];
    this.xTicks = [];
    this.rightTicks = [];
    this.refLines = [];
    this.axisTitles = [];
    this.anim = { kind: 'fade', origin: '0 0' };
    this.hideTip();
    if (!this.shown.categories.length || !this.shown.series.length) return;
    if (this.isPie) this.layoutPie();
    else if (this.type === 'treemap') this.layoutTreemap();
    else if (this.type === 'scatter') this.layoutScatter();
    else if (this.type === 'gauge') this.layoutGauge();
    else if (this.type === 'radialBar') this.layoutRadialBar();
    else if (this.type === 'progress') this.layoutProgress();
    else if (this.type === 'funnel') this.layoutFunnel();
    else if (this.type === 'sparkline') this.layoutSparkline();
    else if (this.type === 'heatmap') this.layoutHeatmap();
    else this.layoutCartesian();
  }

  /** `data` with what the legend hid emptied — the series keep their place, so their colours stay */
  private withoutHidden(data: WeChartData): WeChartData {
    if (!this.hidden.size) return data;
    const keys = new Set(this.legend.map((l) => l.key));
    // A key the data no longer has is forgotten
    for (const key of [...this.hidden]) if (!keys.has(key)) this.hidden.delete(key);
    if (this.categorical) {
      const [first, ...rest] = data.series;
      return { categories: data.categories, series: [{ ...first, values: first.values.map((v, c) => (this.hidden.has(data.categories[c]) ? null : v)) }, ...rest] };
    }
    return { categories: data.categories, series: data.series.map((s) => (this.hidden.has(s.name) ? { ...s, values: s.values.map(() => null) } : s)) };
  }

  /** The chart in one sentence, for screen readers and `showSummary` */
  private summarize(): string {
    // A waterfall's total bar is not one more value
    const data = this.type === 'waterfall' ? { categories: this.data.categories, series: this.data.series.slice(0, 1) } : this.shown;
    const facts = weChartSummary(data);
    if (!facts) return this.locale.chartNoData;
    const many = data.series.length > 1;
    const say = (p: { category: string; series: string; value: number }) => `${p.category}${many ? ` · ${p.series}` : ''}: ${this.format(p.value)}`;
    const count = data.series.reduce((a, s) => a + s.values.filter((v) => v !== null).length, 0);
    // A trend reads along an ordered axis — time on a line or area chart, not cities on a column chart
    const trend = this.type === 'line' || this.type === 'area' ? facts.trend : null;
    return this.locale.chartSummaryText({ count, high: say(facts.high), low: say(facts.low), total: this.format(facts.total), trend });
  }

  /** A half ring from 9 to 3 o'clock — the first series' total over `max`, coloured by its share of `target` */
  private layoutGauge(): void {
    const value = this.shown.series[0].values.reduce<number>((a, v) => a + (v ?? 0), 0);
    this.total = value;
    const target = this.target;
    const ticks = weChartTicks(0, Math.max(value, target ?? 0));
    const max = this.max && this.max > 0 ? this.max : ticks[ticks.length - 1];
    const r = Math.max(24, Math.min(this.width / 2 - 12, this.h - 40));
    const inner = r * 0.72;
    const cx = this.width / 2;
    const cy = 8 + r;
    this.anim = { kind: 'pop', origin: `${cx}px ${cy}px` };
    const start = -Math.PI / 2;
    const share = (v: number) => Math.min(1, Math.max(0, v / max));
    this.tracks.push({ d: weChartArc(cx, cy, r, inner, start, Math.PI / 2) });
    if (share(value) > 0) {
      this.marks.push({ d: weChartArc(cx, cy, r, inner, start, start + share(value) * Math.PI), color: weChartStatusColor(value / (target || max)), series: 0, category: 0 });
    }
    if (target !== undefined) {
      const a = start + share(target) * Math.PI;
      const at = (rad: number) => `${Math.round((cx + rad * Math.sin(a)) * 100) / 100},${Math.round((cy - rad * Math.cos(a)) * 100) / 100}`;
      this.tracks.push({ d: `M${at(inner - 4)} L${at(r + 4)}`, target: true });
    }
    this.labels.push({ x: cx, y: cy - 6, text: this.format(value), anchor: 'middle', cls: 'we-chart__center-value' });
    this.labels.push({ x: cx - (r + inner) / 2, y: cy + 16, text: this.format(0), anchor: 'middle', cls: 'we-chart__muted-label' });
    this.labels.push({ x: cx + (r + inner) / 2, y: cy + 16, text: this.format(max), anchor: 'middle', cls: 'we-chart__muted-label' });
    if (target !== undefined) this.labels.push({ x: cx, y: cy + 16, text: this.locale.chartTarget(this.format(target)), anchor: 'middle', cls: 'we-chart__muted-label' });
  }

  /** Concentric 270° rings, one per category, outermost first — the free top-left quadrant holds the value labels */
  private layoutRadialBar(): void {
    const values = this.shown.series[0].values.map((v) => (v && v > 0 ? v : 0));
    this.total = values.reduce((a, b) => a + b, 0);
    const max = this.max && this.max > 0 ? this.max : Math.max(...values) || 1;
    const outerR = Math.max(30, Math.min(this.width, this.h) / 2 - 8);
    const cx = this.width / 2;
    const cy = this.h / 2;
    this.anim = { kind: 'pop', origin: `${cx}px ${cy}px` };
    const ring = (outerR - outerR * 0.3) / values.length;
    const thickness = ring * 0.75;
    const sweepMax = Math.PI * 1.5;
    values.forEach((v, i) => {
      const r = outerR - i * ring;
      const inner = r - thickness;
      this.tracks.push({ d: weChartArc(cx, cy, r, inner, 0, sweepMax) });
      const sweep = Math.min(1, v / max) * sweepMax;
      if (sweep > 0) this.marks.push({ d: weChartArc(cx, cy, r, inner, 0, sweep), color: weChartColor(i), series: 0, category: i });
      this.hits.push({ x: cx - 1, y: cy - r, w: 2, h: 2, category: i, series: 0 });
      if (this.showValues && thickness >= 11) this.labels.push({ x: cx - 6, y: cy - (r + inner) / 2 + 4, text: this.format(this.shown.series[0].values[i]), anchor: 'end' });
    });
  }

  /** One row per category: name, value and share of the target (second series) or of `max`, over a rail */
  private layoutProgress(): void {
    const [valueSeries, targetSeries] = this.shown.series;
    const n = this.shown.categories.length;
    const fallbackMax = this.max && this.max > 0 ? this.max : Math.max(...valueSeries.values.map((v) => v ?? 0)) || 1;
    const rowH = Math.min(targetSeries ? 50 : 36, this.h / n);
    // The "Target: X" line needs its own row height; when squeezed it moves next to the value
    const targetLine = !!targetSeries && rowH >= 46;
    const pct = new Intl.NumberFormat(this.locale.intlLocale, { style: 'percent', maximumFractionDigits: 0 });
    const w = this.width;
    this.anim = { kind: 'x', origin: '0px 0px' };
    this.shown.categories.forEach((name, c) => {
      const v = valueSeries.values[c] ?? 0;
      const t = targetSeries?.values[c] ?? 0;
      const hasTarget = t > 0;
      const ratio = v / (hasTarget ? t : fallbackMax);
      const y0 = c * rowH;
      const barY = y0 + 20;
      this.tracks.push({ d: weChartRoundRect(0, barY, w, 8) });
      const fill = Math.min(1, Math.max(0, ratio)) * w;
      if (fill > 0) this.marks.push({ d: weChartRoundRect(0, barY, fill, 8), color: hasTarget ? weChartStatusColor(ratio) : weChartColor(0), series: 0, category: c });
      this.hits.push({ x: 0, y: y0, w, h: rowH, category: c, series: null });
      const tail = hasTarget && !targetLine ? ` · ${this.locale.chartTarget(this.format(t))}` : '';
      this.labels.push({ x: 0, y: y0 + 13, text: name, anchor: 'start', cls: 'we-chart__row-label' });
      this.labels.push({ x: w, y: y0 + 13, text: `${this.format(v)}${hasTarget ? ` · ${pct.format(ratio)}` : ''}${tail}`, anchor: 'end' });
      if (hasTarget && targetLine) this.labels.push({ x: 0, y: barY + 21, text: this.locale.chartTarget(this.format(t)), anchor: 'start', cls: 'we-chart__muted-label' });
    });
  }

  /** Centred steps, widest (largest value) first */
  private layoutFunnel(): void {
    const values = this.shown.series[0].values.map((v) => (v && v > 0 ? v : 0));
    this.total = values.reduce((a, b) => a + b, 0);
    const max = Math.max(...values) || 1;
    const order = values.map((_, i) => i).sort((a, b) => values[b] - values[a]);
    const rowH = this.h / order.length;
    const barH = Math.max(4, rowH - 4);
    order.forEach((c, k) => {
      const w = Math.max(2, (values[c] / max) * this.width);
      const x = (this.width - w) / 2;
      const y = k * rowH + 2;
      this.marks.push({ d: weChartRoundRect(x, y, w, barH, 3), color: weChartColor(c), series: 0, category: c });
      this.hits.push({ x: this.width / 2 - 1, y, w: 2, h: 2, category: c, series: 0 });
      if (barH >= 14) {
        const text = this.showValues ? `${this.shown.categories[c]} · ${this.format(values[c])}` : this.shown.categories[c];
        const inside = weChartLabelWidth(text) + 8 <= w;
        this.labels.push({ x: this.width / 2, y: y + barH / 2 + 4, text, anchor: 'middle', color: inside ? weChartLabelColor(c) : undefined });
      }
    });
  }

  /**
   * A grid of cells, one row per series and one column per category, the first chart colour stronger
   * the higher the value; empty values leave their cell blank. A scale under it runs from lowest to highest.
   */
  private layoutHeatmap(): void {
    const { categories, series } = this.shown;
    const all = series.flatMap((s) => s.values).filter((v): v is number => v !== null && Number.isFinite(v));
    if (!all.length) return;
    const lo = Math.min(...all);
    const hi = Math.max(...all);
    const nameChars = Math.max(...series.map((s) => Math.min(18, s.name.length)));
    this.plot = { left: Math.min(this.width * 0.3, 10 + nameChars * 6.5), top: 4, right: this.width - 4, bottom: this.h - 44 };
    const p = this.plot;
    const cellW = (p.right - p.left) / categories.length;
    const cellH = (p.bottom - p.top) / series.length;
    const gap = Math.min(2, cellW / 4, cellH / 4);
    series.forEach((s, si) => {
      const y = p.top + si * cellH;
      // Row names thinned out like the column labels, so they never overlap
      if (si % Math.max(1, Math.ceil(14 / cellH)) === 0) this.rowLabels.push({ pos: y + cellH / 2 + 4, text: s.name.length > 18 ? `${s.name.slice(0, 17)}…` : s.name });
      categories.forEach((_, c) => {
        const v = s.values[c];
        const x = p.left + c * cellW;
        this.hits.push({ x, y, w: cellW, h: cellH, category: c, series: si });
        if (v === null || v === undefined || !Number.isFinite(v)) return;
        const opacity = weChartHeatShade(v, lo, hi);
        this.marks.push({ d: weChartRoundRect(x + gap / 2, y + gap / 2, cellW - gap, cellH - gap, Math.min(3, gap)), color: weChartColor(0), series: si, category: c, opacity });
        const text = this.format(v);
        if (this.showValues && cellH >= 14 && weChartLabelWidth(text) + 4 <= cellW) {
          this.labels.push({ x: x + cellW / 2, y: y + cellH / 2 + 4, text, anchor: 'middle', color: opacity > 0.8 ? weChartLabelColor(0) : undefined });
        }
      });
    });
    const every = Math.max(1, Math.ceil(Math.min(120, Math.max(...categories.map((c) => Math.min(18, c.length))) * 6.5 + 8) / cellW));
    categories.forEach((text, c) => {
      if (c % every === 0) this.xLabels.push({ pos: p.left + c * cellW + cellW / 2, text: text.length > 18 ? `${text.slice(0, 17)}…` : text, anchor: 'middle' });
    });
    // The scale: five steps between the lowest and the highest value, on one line at the bottom right
    const sw = 18;
    const high = this.format(hi);
    const sx = p.right - weChartLabelWidth(high) - 6 - 5 * sw;
    const sy = this.h - 6;
    for (let k = 0; k < 5; k++) this.swatches.push({ x: sx + k * sw, y: sy - 9, w: sw - 1, h: 10, opacity: weChartHeatShade(k, 0, 4) });
    this.labels.push({ x: sx - 6, y: sy, text: this.format(lo), anchor: 'end', cls: 'we-chart__scale-label' });
    this.labels.push({ x: p.right, y: sy, text: high, anchor: 'end', cls: 'we-chart__scale-label' });
  }

  /** A line (the first series with a faint area) over the data's own range — no axes, no labels */
  private layoutSparkline(): void {
    const { categories, series } = this.shown;
    const n = categories.length;
    const all = series.flatMap((s) => s.values).filter((v): v is number => v !== null && Number.isFinite(v));
    if (!all.length) return;
    let lo = Math.min(...all);
    let hi = Math.max(...all);
    if (lo === hi) {
      lo -= 1;
      hi += 1;
    }
    this.plot = { left: 2, top: 3, right: this.width - 2, bottom: this.h - 3 };
    const p = this.plot;
    const step = n > 1 ? (p.right - p.left) / (n - 1) : 0;
    const xAt = (c: number) => Math.round((n > 1 ? p.left + c * step : this.width / 2) * 10) / 10;
    const yAt = (v: number) => Math.round((p.bottom - ((v - lo) / (hi - lo)) * (p.bottom - p.top)) * 10) / 10;
    series.forEach((s, i) => {
      const pts: ([number, number] | null)[] = s.values.map((v, c) => (v === null || v === undefined ? null : [xAt(c), yAt(v)]));
      const lineRuns = this.runs(pts);
      const top = pts.filter((pt): pt is [number, number] => pt !== null);
      const area = i === 0 && top.length > 1 ? `M${top[0][0]},${p.bottom} L${top[0][0]},${top[0][1]} ${weChartCurveCommands(top, this.curve)} L${top[top.length - 1][0]},${p.bottom} Z` : null;
      this.lines.push({ d: this.pathOf(lineRuns), area, color: weChartColor(i), series: i });
    });
    const band = n > 1 ? step : this.width;
    for (let c = 0; c < n; c++) this.hits.push({ x: xAt(c) - band / 2, y: 0, w: band, h: this.h, category: c, series: null });
  }

  private layoutPie(): void {
    const values = this.shown.series[0].values.map((v) => (v && v > 0 ? v : 0));
    this.total = values.reduce((a, b) => a + b, 0);
    const r = Math.max(20, Math.min(this.h, this.width) / 2 - 12);
    const cx = this.width / 2;
    const cy = this.h / 2;
    this.anim = { kind: 'pop', origin: `${cx}px ${cy}px` };
    const inner = this.type === 'donut' ? r * 0.6 : 0;
    let angle = 0;
    values.forEach((v, i) => {
      if (!this.total || !v) return;
      const sweep = (v / this.total) * Math.PI * 2;
      this.marks.push({ d: weChartArc(cx, cy, r, inner, angle, angle + sweep), color: weChartColor(i), series: 0, category: i });
      const mid = angle + sweep / 2;
      this.hits.push({ x: cx + Math.sin(mid) * r * 0.7 - 1, y: cy - Math.cos(mid) * r * 0.7, w: 2, h: 2, category: i, series: 0 });
      if (this.showValues && weChartPieLabelFits(sweep)) {
        const labelR = inner > 0 ? (r + inner) / 2 : r * 0.65;
        this.labels.push({
          x: cx + Math.sin(mid) * labelR,
          y: cy - Math.cos(mid) * labelR + 4,
          text: this.format(v),
          anchor: 'middle',
          color: weChartLabelColor(i)
        });
      }
      angle += sweep;
    });
    if (this.type === 'donut' && this.centerLabel !== undefined) {
      const caption = this.centerLabel !== '';
      this.labels.push({ x: cx, y: cy + (caption ? 2 : 8), text: this.format(this.total), anchor: 'middle', cls: 'we-chart__center-value' });
      if (caption) this.labels.push({ x: cx, y: cy + 20, text: this.centerLabel!, anchor: 'middle', cls: 'we-chart__muted-label' });
    }
  }

  private layoutCartesian(): void {
    const { categories, series } = this.shown;
    const n = categories.length;
    const combo = this.type === 'combo';
    const steps = this.type === 'waterfall' ? weChartWaterfall(this.data.series[0]?.values ?? []) : null;
    // A combo draws its first series as columns on the left axis, the others as lines on the right one
    const primary = combo ? series.slice(0, 1) : series;
    const secondary = combo ? series.slice(1).filter((s) => s.values.some((v) => v !== null && v !== undefined)) : [];
    const stacked = this.stacked && !combo && this.type !== 'line';
    // Stacked totals (positive and negative separately) or the plain extremes; a waterfall's running totals
    let min = steps ? Math.min(0, ...steps.flatMap((s) => [s.from, s.to])) : 0;
    let max = steps ? Math.max(0, ...steps.flatMap((s) => [s.from, s.to])) : 0;
    for (let c = 0; c < n && !steps; c++) {
      let pos = 0;
      let neg = 0;
      for (const s of primary) {
        const v = s.values[c] ?? 0;
        if (stacked) {
          if (v >= 0) pos += v;
          else neg += v;
        } else {
          pos = Math.max(pos, v);
          neg = Math.min(neg, v);
        }
      }
      max = Math.max(max, pos);
      min = Math.min(min, neg);
    }
    const average = this.showAverage && !steps ? weChartAverage(primary, stacked) : null;
    const refs: { value: number; kind: RefLine['kind'] }[] = [];
    if (average !== null) refs.push({ value: average, kind: 'average' });
    if (this.target !== undefined && Number.isFinite(this.target)) refs.push({ value: this.target, kind: 'target' });
    for (const r of refs) {
      max = Math.max(max, r.value);
      min = Math.min(min, r.value);
    }
    const catChars = Math.min(18, Math.max(...categories.map((c) => c.length)));
    // Category labels turn when two neighbours would touch — judged on a plot width estimated
    // before the tick labels are known, so the room they take can be counted in the headroom below
    const shortened = categories.map((c) => (c.length > 18 ? `${c.slice(0, 17)}…` : c));
    // The room two neighbouring labels need between their centres
    const pairRoom = Math.max(0, ...shortened.map((c, i) => (i > 0 ? (weChartLabelWidth(c) + weChartLabelWidth(shortened[i - 1])) / 2 + 6 : 0)));
    const turned = !this.horizontal && n > 1 && pairRoom > (this.width - 70) / n;
    const turnRoom = turned ? Math.max(0, Math.min(16, catChars) * 6.5 * Math.sin((LABEL_TURN * Math.PI) / 180) - 8) : 0;
    // Reserve room above the plot for value labels that sit above bars/dots — bar labels sit beside the bar, not above
    const topPad = this.showValues && !this.horizontal ? 14 : 0;
    // Headroom on the value axis, so the label of the largest value fits outside its bar or above its point
    if (this.showValues && max > 0 && !(stacked && this.horizontal)) {
      const valueLen = this.horizontal ? this.width - 16 - Math.min(this.width * 0.35, 8 + catChars * 6.5) : this.h - 40 - topPad - turnRoom;
      const widest = Math.max(...primary.flatMap((s) => s.values.map((v) => (v && v > 0 ? weChartLabelWidth(this.format(v)) : 0))));
      const reserve = this.horizontal ? Math.min(valueLen / 2, widest + 6) : 14;
      if (valueLen > reserve) max += ((max - min) * reserve) / (valueLen - reserve);
    }
    const tickValues = weChartTicks(min, max);
    const lo = tickValues[0];
    const hi = tickValues[tickValues.length - 1];
    const compact = new Intl.NumberFormat(this.locale.intlLocale, { notation: 'compact', maximumFractionDigits: 1 });
    const tickLabels = tickValues.map((t) => compact.format(t));
    const labelChars = Math.max(...tickLabels.map((l) => l.length));
    // The line series' own scale, on the right
    const all2 = secondary.flatMap((s) => s.values).filter((v): v is number => v !== null && v !== undefined && Number.isFinite(v));
    const ticks2 = all2.length ? weChartTicks(Math.min(...all2), Math.max(...all2)) : [];
    const tickLabels2 = ticks2.map((t) => compact.format(t));
    const labelChars2 = ticks2.length ? Math.max(...tickLabels2.map((l) => l.length)) : 0;
    const catTitle = this.categoryAxisTitle.trim();
    const valueTitle = this.valueAxisTitle.trim();
    const titleRoom = 18;
    if (this.horizontal) {
      this.plot = {
        left: Math.min(this.width * 0.35, 8 + catChars * 6.5) + (catTitle ? titleRoom : 0),
        top: 8,
        right: this.width - 16,
        bottom: this.h - 24 - (valueTitle ? titleRoom : 0)
      };
    } else {
      this.plot = {
        left: 10 + labelChars * 7 + (valueTitle ? titleRoom : 0),
        top: 12 + topPad,
        right: this.width - 12 - (ticks2.length ? 8 + labelChars2 * 7 : 0),
        bottom: this.h - 28 - (catTitle ? titleRoom : 0)
      };
    }
    const p = this.plot;
    const bandLen = (this.horizontal ? p.bottom - p.top : p.right - p.left) / n;
    p.bottom -= turnRoom;
    const valueLen = this.horizontal ? p.right - p.left : p.bottom - p.top;
    const toPos = (v: number) => (this.horizontal ? p.left + ((v - lo) / (hi - lo)) * valueLen : p.bottom - ((v - lo) / (hi - lo)) * valueLen);
    const lo2 = ticks2[0] ?? 0;
    const hi2 = ticks2[ticks2.length - 1] ?? 1;
    const toPos2 = (v: number) => p.bottom - ((v - lo2) / (hi2 - lo2)) * valueLen;
    this.baseline = toPos(0);
    this.anim = this.horizontal ? { kind: 'x', origin: `${this.baseline}px 0px` } : { kind: 'y', origin: `0px ${this.baseline}px` };
    this.ticks = tickValues.map((value, i) => ({ value, pos: toPos(value), label: tickLabels[i] }));
    this.rightTicks = ticks2.map((value, i) => ({ value, pos: toPos2(value), label: tickLabels2[i] }));
    this.refLines = refs.map((r) => ({
      pos: toPos(r.value),
      kind: r.kind,
      label: r.kind === 'average' ? this.locale.chartAverage(this.format(r.value)) : this.locale.chartTarget(this.format(r.value))
    }));
    this.axisTitles = this.cartesianTitles(catTitle, valueTitle);

    const bandStart = (c: number) => (this.horizontal ? p.top : p.left) + c * bandLen;

    // Category labels — turned when crowded, then thinned out so they never collide
    const labelRoom = this.horizontal ? 16 : turned ? 15 : pairRoom;
    const every = Math.max(1, Math.ceil(labelRoom / bandLen));
    const maxChars = turned ? 16 : 18;
    categories.forEach((text, c) => {
      if (c % every) return;
      this.xLabels.push({
        pos: bandStart(c) + bandLen / 2,
        text: text.length > maxChars ? `${text.slice(0, maxChars - 1)}…` : text,
        anchor: this.horizontal || turned ? 'end' : 'middle',
        turned
      });
    });

    if (steps) {
      const thickness = Math.max(2, Math.min(40, bandLen * 0.6));
      const colors = { up: 'var(--we-grid-success-color, #0ab39c)', down: 'var(--we-grid-danger-color, #f06548)', total: weChartColor(0) };
      steps.forEach((step, c) => {
        const across = bandStart(c) + (bandLen - thickness) / 2;
        if (step.from !== step.to) {
          const base = toPos(step.from);
          const tip = toPos(step.to);
          this.marks.push({ d: weChartBarPath('column', across, thickness, base, tip, 3), color: colors[step.kind], series: 0, category: c });
          const v = series[0].values[c];
          if (this.showValues && v !== null && v !== undefined) this.labels.push(...this.barLabel(v, across, thickness, base, tip, 0, p));
        }
        this.hits.push({ x: bandStart(c), y: p.top, w: bandLen, h: p.bottom - p.top, category: c, series: null });
      });
      return;
    }

    if (this.type === 'column' || this.type === 'bar' || combo) {
      const groups = stacked ? 1 : primary.length;
      const thickness = Math.max(2, Math.min(40, (bandLen * 0.7) / groups - 2));
      for (let c = 0; c < n; c++) {
        const groupWidth = groups * thickness + (groups - 1) * 2;
        const start = bandStart(c) + (bandLen - groupWidth) / 2;
        let posAcc = 0;
        let negAcc = 0;
        primary.forEach((s, i) => {
          const v = s.values[c];
          if (v === null || v === undefined || v === 0) return;
          const across = stacked ? start : start + i * (thickness + 2);
          let from: number;
          let to: number;
          if (stacked) {
            from = v >= 0 ? posAcc : negAcc;
            to = from + v;
            if (v >= 0) posAcc = to;
            else negAcc = to;
          } else {
            from = 0;
            to = v;
          }
          // The 2px surface gap between stacked segments
          const gap = stacked && from !== 0 ? (v >= 0 ? 1 : -1) * ((hi - lo) / valueLen) * 2 : 0;
          const base = toPos(from + gap);
          const tip = toPos(to);
          const last = !stacked || i === primary.length - 1 || primary.slice(i + 1).every((x) => !x.values[c]);
          this.marks.push({ d: weChartBarPath(this.horizontal ? 'bar' : 'column', across, thickness, base, tip, last ? 4 : 0), color: weChartColor(i), series: i, category: c });
          if (this.showValues) this.labels.push(...this.barLabel(v, across, thickness, base, tip, i, p));
        });
        this.hits.push(
          this.horizontal
            ? { x: p.left, y: bandStart(c), w: p.right - p.left, h: bandLen, category: c, series: null }
            : { x: bandStart(c), y: p.top, w: bandLen, h: p.bottom - p.top, category: c, series: null }
        );
      }
      // A combo's lines, on the right-hand scale
      series.forEach((s, i) => {
        if (i > 0 && secondary.includes(s)) this.addLine(s.values, i, (c) => bandStart(c) + bandLen / 2, toPos2, null, n);
      });
      return;
    }

    // line / area
    const xAt = (c: number) => bandStart(c) + bandLen / 2;
    const acc = new Array(n).fill(0);
    series.forEach((s, i) => {
      const stackArea = this.stacked && this.type === 'area';
      const from = stackArea ? [...acc] : null;
      if (stackArea) s.values.forEach((v, c) => (acc[c] += v ?? 0));
      this.addLine(
        s.values.map((v, c) => (v === null || v === undefined ? null : (from ? from[c] : 0) + v)),
        i,
        xAt,
        toPos,
        this.type === 'area' ? (c) => toPos(from ? from[c] : 0) : null,
        n,
        s.values
      );
    });
    for (let c = 0; c < n; c++) this.hits.push({ x: bandStart(c), y: p.top, w: bandLen, h: p.bottom - p.top, category: c, series: null });
  }

  /**
   * One line series: its path (broken at empty values), an area down to `floor` when given, a
   * marker per point (up to 40 categories) and the value labels. `tops` are the plotted values
   * (stacked areas add up), `raw` what the labels say.
   */
  private addLine(
    tops: (number | null | undefined)[],
    i: number,
    xAt: (c: number) => number,
    toPos: (v: number) => number,
    floor: ((c: number) => number) | null,
    n: number,
    raw: (number | null | undefined)[] = tops
  ): void {
    const r = (v: number) => Math.round(v * 10) / 10;
    const pts: ([number, number] | null)[] = tops.map((v, c) => (v === null || v === undefined ? null : [r(xAt(c)), r(toPos(v))]));
    let prevLabelX: number | null = null;
    pts.forEach((pt, c) => {
      if (!pt || n > 40) return;
      this.dots.push({ x: pt[0], y: pt[1], color: weChartColor(i), series: i, category: c });
      const v = raw[c];
      if (this.showValues && v !== null && v !== undefined && !weChartLabelCollides(prevLabelX, pt[0])) {
        this.labels.push({ x: pt[0], y: pt[1] - 10, text: this.format(v), anchor: 'middle' });
        prevLabelX = pt[0];
      }
    });
    const top = pts.filter((pt): pt is [number, number] => pt !== null);
    let area: string | null = null;
    if (floor && top.length > 1) {
      const bottom = pts.flatMap((pt, c) => (pt ? [[r(xAt(c)), r(floor(c))] as [number, number]] : [])).reverse();
      area = `M${top[0][0]},${top[0][1]} ${weChartCurveCommands(top, this.curve)} L${bottom[0][0]},${bottom[0][1]} ${weChartCurveCommands(bottom, this.curve)} Z`;
    }
    this.lines.push({ d: this.pathOf(this.runs(pts)), area, color: weChartColor(i), series: i });
  }

  /** The unbroken stretches of a line — an empty value ends one */
  private runs(pts: ([number, number] | null)[]): [number, number][][] {
    const runs: [number, number][][] = [];
    let run: [number, number][] = [];
    for (const pt of pts) {
      if (pt) run.push(pt);
      else if (run.length) {
        runs.push(run);
        run = [];
      }
    }
    if (run.length) runs.push(run);
    return runs;
  }

  private pathOf(runs: [number, number][][]): string {
    return runs.map((run) => `M${run[0][0]},${run[0][1]} ${weChartCurveCommands(run, this.curve)}`.trim()).join(' ');
  }

  /** Where the axis titles go: the value axis title turned up the left (bottom on a bar chart), the category one under the labels */
  private cartesianTitles(catTitle: string, valueTitle: string): { x: number; y: number; text: string; turned: boolean }[] {
    const p = this.plot;
    const titles: { x: number; y: number; text: string; turned: boolean }[] = [];
    const left = (text: string) => titles.push({ x: 12, y: (p.top + p.bottom) / 2, text, turned: true });
    const below = (text: string) => titles.push({ x: (p.left + p.right) / 2, y: this.h - 4, text, turned: false });
    if (this.horizontal) {
      if (catTitle) left(catTitle);
      if (valueTitle) below(valueTitle);
    } else {
      if (valueTitle) left(valueTitle);
      if (catTitle) below(catTitle);
    }
    return titles;
  }

  /**
   * One point per category at (first series, other series): both axes are values with round ticks,
   * each later series a colour of its own. A category missing either value has no point.
   */
  private layoutScatter(): void {
    const { categories, series } = this.shown;
    const [xs, ...ys] = series;
    if (!xs || !ys.length) return;
    const finite = (v: number | null | undefined): v is number => v !== null && v !== undefined && Number.isFinite(v);
    const allX = xs.values.filter(finite);
    const allY = ys.flatMap((s) => s.values).filter(finite);
    if (!allX.length || !allY.length) return;
    const xTicks = weChartTicks(Math.min(...allX), Math.max(...allX));
    const yTicks = weChartTicks(Math.min(...allY), Math.max(...allY));
    const compact = new Intl.NumberFormat(this.locale.intlLocale, { notation: 'compact', maximumFractionDigits: 1 });
    const yLabels = yTicks.map((t) => compact.format(t));
    const catTitle = this.categoryAxisTitle.trim();
    const valueTitle = this.valueAxisTitle.trim();
    this.plot = {
      left: 10 + Math.max(...yLabels.map((l) => l.length)) * 7 + (valueTitle ? 18 : 0),
      top: 12,
      right: this.width - 16,
      bottom: this.h - 28 - (catTitle ? 18 : 0)
    };
    const p = this.plot;
    const x0 = xTicks[0];
    const x1 = xTicks[xTicks.length - 1];
    const y0 = yTicks[0];
    const y1 = yTicks[yTicks.length - 1];
    const toX = (v: number) => p.left + ((v - x0) / (x1 - x0)) * (p.right - p.left);
    const toY = (v: number) => p.bottom - ((v - y0) / (y1 - y0)) * (p.bottom - p.top);
    this.baseline = toY(Math.max(y0, Math.min(y1, 0)));
    this.anim = { kind: 'fade', origin: '0 0' };
    this.ticks = yTicks.map((value, i) => ({ value, pos: toY(value), label: yLabels[i] }));
    this.xTicks = xTicks.map((value) => ({ value, pos: toX(value), label: compact.format(value) }));
    this.axisTitles = [
      ...(valueTitle ? [{ x: 12, y: (p.top + p.bottom) / 2, text: valueTitle, turned: true }] : []),
      ...(catTitle ? [{ x: (p.left + p.right) / 2, y: this.h - 4, text: catTitle, turned: false }] : [])
    ];
    const r = (v: number) => Math.round(v * 10) / 10;
    ys.forEach((s, k) => {
      const si = k + 1;
      categories.forEach((_, c) => {
        const x = xs.values[c];
        const y = s.values[c];
        if (!finite(x) || !finite(y)) return;
        const px = r(toX(x));
        const py = r(toY(y));
        this.dots.push({ x: px, y: py, color: weChartColor(k), series: si, category: c });
        this.hits.push({ x: px - 6, y: py - 6, w: 12, h: 12, category: c, series: si });
      });
    });
  }

  /** Rectangles sized by the first series, largest top-left, each holding its name and (when it fits) its value */
  private layoutTreemap(): void {
    const values = this.shown.series[0].values;
    this.total = values.reduce<number>((a, v) => a + (v && v > 0 ? v : 0), 0);
    this.anim = { kind: 'fade', origin: '0 0' };
    for (const cell of weChartTreemap(values, 0, 0, this.width, this.h)) {
      const c = cell.index;
      const w = Math.max(0, cell.w - 2);
      const h = Math.max(0, cell.h - 2);
      this.marks.push({ d: weChartRoundRect(cell.x + 1, cell.y + 1, w, h, Math.min(4, w / 4, h / 4)), color: weChartColor(c), series: 0, category: c });
      this.hits.push({ x: cell.x + cell.w / 2 - 1, y: cell.y + 2, w: 2, h: 2, category: c, series: 0 });
      // A long name is shortened to its rectangle; under four letters it says nothing
      const room = Math.floor((w - 12) / 6.5);
      const full = this.shown.categories[c];
      const name = full.length <= room ? full : room >= 4 ? `${full.slice(0, room - 1)}…` : '';
      if (h < 18 || !name) continue;
      const color = weChartLabelColor(c);
      this.labels.push({ x: cell.x + 8, y: cell.y + 17, text: name, anchor: 'start', color, cls: 'we-chart__cell-name' });
      const value = this.format(values[c]);
      if (h >= 36 && weChartLabelWidth(value) + 12 <= w) this.labels.push({ x: cell.x + 8, y: cell.y + 32, text: value, anchor: 'start', color });
    }
  }

  /** Value label for one column/bar segment — outside the bar when there's room, else inside with contrasting text */
  private barLabel(v: number, across: number, thickness: number, base: number, tip: number, i: number, p: { left: number; top: number; right: number; bottom: number }): ValueLabel[] {
    const mid = across + thickness / 2;
    const text = this.format(v);
    const length = Math.abs(tip - base);
    if (this.stacked) {
      if (!weChartStackedLabelFits(length)) return [];
      const along = (base + tip) / 2;
      const inside = this.insideText(v, this.horizontal ? length : thickness);
      if (inside === null) return [];
      return [this.horizontal ? { x: along, y: mid + 4, text: inside, anchor: 'middle', color: weChartLabelColor(i) } : { x: mid, y: along + 4, text: inside, anchor: 'middle', color: weChartLabelColor(i) }];
    }
    const dir = tip < base ? -1 : 1;
    // shortcut: a negative value's label always sits inside near the tip — only the common positive case checks for outside room
    if (this.horizontal) {
      if (dir > 0 && weChartBarLabelFits(tip, p.right, weChartLabelWidth(text))) return [{ x: tip + 6, y: mid + 4, text, anchor: 'start' }];
      const inside = this.insideText(v, length - 6);
      return inside === null ? [] : [{ x: tip - dir * 6, y: mid + 4, text: inside, anchor: dir > 0 ? 'end' : 'start', color: weChartLabelColor(i) }];
    }
    if (dir < 0 && weChartColumnLabelFits(tip, p.top)) return [{ x: mid, y: tip - 6, text, anchor: 'middle' }];
    const inside = this.insideText(v, thickness);
    return inside === null ? [] : [{ x: mid, y: tip - dir * 10, text: inside, anchor: 'middle', color: weChartLabelColor(i) }];
  }

  /** The label inside a mark `room` px across — the full text, else the compact one (19.9M), else none: never clipped text */
  private insideText(v: number, room: number): string | null {
    const full = this.format(v);
    if (weChartLabelFitsInside(full, room)) return full;
    const short = new Intl.NumberFormat(this.locale.intlLocale, { notation: 'compact', maximumFractionDigits: 1 }).format(v);
    return weChartLabelFitsInside(short, room) ? short : null;
  }
}
