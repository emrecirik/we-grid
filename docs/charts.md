# `<we-chart>` — charts

*(0.12.0)* Column, bar, line, area, pie and donut charts in plain SVG — no charting library. They
follow the grid's theme (light, dark, the Apple theme) and are built to read well: thin bars with
rounded data ends, 2px lines with ringed markers, hairline gridlines, round axis numbers
(0 / 20K / 40K), a legend whenever there are two or more series, a tooltip with every value of
the hovered category, and a **Show as table** switch that carries the same numbers for screen
readers, print and colour-blind readers.

```ts
import { WeChartComponent, WeChartData } from 'we-grid-angular';

@Component({
  standalone: true,
  imports: [WeChartComponent],
  template: `<we-chart type="column" [data]="sales" title="Sales by month" showValues />`
})
export class SalesChartComponent {
  sales: WeChartData = {
    categories: ['Jan', 'Feb', 'Mar'],
    series: [
      { name: 'North', values: [12000, 18500, 21000] },
      { name: 'South', values: [9000, 11000, null] }   // null leaves a gap
    ]
  };
}
```

| Input | Type | Default | |
|---|---|---|---|
| `type` | `WeChartType`: `'column' \| 'bar' \| 'line' \| 'area' \| 'pie' \| 'donut' \| 'gauge' \| 'radialBar' \| 'progress' \| 'funnel' \| 'sparkline' \| 'waterfall' \| 'heatmap' \| 'combo' \| 'scatter' \| 'treemap'` | `'column'` | Pie, donut, radial bar, funnel and treemap chart the first series |
| `data` | `WeChartData` | empty | `{ categories: string[], series: { name, values }[] }` |
| `stacked` | `boolean` | `false` | Stack column, bar and area series |
| `title` | `string` | `''` | Shown above the chart, and its accessible name |
| `height` | `number` | `300` | Pixels; the width follows the container |
| `valueFormatter` | `(n: number) => string` | locale number | Text of values in the tooltip and the table |
| `showTable` | `boolean` | `false` | Start in the table view |
| `showValues` | `boolean` | `false` | *(0.54.0)* Draw each data point's value on the chart, using `valueFormatter` |
| `showSummary` | `boolean` | `false` | *(0.59.0)* Show the chart's one-sentence summary under it — highest, lowest, total, trend. Screen readers get it either way |
| `curve` | `'smooth' \| 'straight'` | `'smooth'` | *(0.66.0)* How line, area and combo lines run between points. `smooth` is a monotone curve: it passes through every point and never rises above or dips below its neighbours, so highs and lows read true |
| `animated` | `boolean` | `true` | *(0.66.0)* The marks grow in from the baseline (rings from their centre) when the chart appears and when its data or type changes; the value labels follow. Never under `prefers-reduced-motion`, and never in an export |
| `showAverage` | `boolean` | `false` | *(0.66.0)* Column, bar, line, area, combo: a dashed line at the average of the values (stacked: of the category totals), labelled `chartAverage` |
| `target` | `number` | — | Gauge: the target on the arc. *(0.66.0)* Column, bar, line, area, combo: a dashed line at that value, labelled `chartTarget` |
| `categoryAxisTitle`, `valueAxisTitle` | `string` | `''` | *(0.66.0)* Axis titles — the value axis title turned up the left (under the plot on a bar chart). On a scatter chart the category title names the horizontal axis |

**What changed in 0.66.0** — the look and the reading:

- **Legend:** every entry is a button. A click hides or shows that series (on a pie, donut, radial
  bar or funnel: that category); the value axis rescales and the hidden series' colour stays
  reserved, so the others keep theirs. The last visible entry can't be hidden. Pointing at an entry
  fades the rest of the chart. The table view always shows every number.
- **Hover:** a column, bar, waterfall or combo chart lights up the hovered category's band; the
  hovered marker of a line grows.
- **Crowded category axes:** labels that would touch their neighbours turn 40° instead of most of
  them being dropped; only when even turned ones collide is every n-th shown.
- **Areas** fade from the line down in the series' own colour; **gridlines** are dotted; columns
  and bars are up to 40px thick (24px before).

**Combo** *(0.66.0)*: `type="combo"` draws the first series as columns on the left axis and every
other series as a line on a right-hand axis of its own — revenue and a percentage, or amounts and
counts, on one chart.

**Scatter** *(0.66.0)*: `type="scatter"` plots one point per category at (first series, other
series): both axes are values with round ticks, each further series a colour of its own (the
first series is the horizontal axis and has none). A category missing either value has no point.
The tooltip names the category and both values; the legend lists the drawn series when there are
two or more.

**Treemap** *(0.66.0)*: `type="treemap"` tiles the plot with one rectangle per category of the first
series, its area in proportion to the value (squarified, largest top-left). Largest first, eight
at most — the rest are added up into **Other**, as on a pie. Each rectangle holds its name and,
when it fits, its value; a name too long is shortened with "…". Negative and empty values have no
rectangle.

**Waterfall** *(0.59.0)*: `type="waterfall"` draws the first series as changes — each bar starts
where the running total stands and rises (success colour) or falls (danger colour) by its value,
and a last **Total** bar (`chartTotal`) shows where it ends. Empty values move nothing.

**Heatmap** *(0.60.0)*: `type="heatmap"` draws a grid — one row per series, one column per category
— with each cell in the first chart colour (`--we-grid-chart-1`), faint for the lowest value and full
for the highest, and a five-step scale under it. Every series keeps its own row (none is folded into
"Other"), an empty value leaves its cell blank, the tooltip shows the hovered cell only, and ↑/↓ move
between rows. `showValues` writes each value in its cell when it fits.

**Keyboard and screen readers** *(0.59.0)*: the plot is one tab stop (not on a gauge or a sparkline, which show one value or a trend). The arrow keys move a ring
from value to value — along the categories with ←/→ (↑/↓ on a bar chart) and across the series with
↑/↓ — Home/End jump to the ends, Enter or Space fires `pointClick`, Esc leaves. Each value is
announced in a polite live region, and the plot is described by a deterministic summary
(`weChartSummary` + the locale's `chartSummaryText`): how many values, the highest and lowest point,
the total, and — on a line or area chart — whether the first series rose, fell or stayed within 5 %. No language model, the same
sentence every time. When the chart is clickable each mark also stays focusable, as before.

Series colours are the theme's `--we-grid-chart-1` … `--we-grid-chart-8`, always in that order: a
series keeps its colour when others are filtered out. The default eight were checked for
colour-vision deficiencies on both the light and the dark surface. More than eight series are
added up into **Other** (pies do the same with categories) rather than inventing a ninth colour.

With `showValues`, column labels sit above the bar (inside it, in contrasting text, if there's no
room above); bar labels sit just past the bar end (inside near the end if no room); line/area
labels sit above each point, skipping one that would overlap the previous label; stacked segments
get their own label only when they're at least 14px tall/wide; pie and donut slices get a label
when the slice is at least ~12° wide. The table view stays the accessible representation — the
labels are `aria-hidden`.

`weChartFromRows(rows, categoryOf, series)` turns rows into `WeChartData`;
`weChartTicks`, `weChartFold`, `weChartArc`, `weChartBarPath`, `weChartColor`,
`weChartStackedLabelFits`, `weChartPieLabelFits`, `weChartColumnLabelFits`, `weChartBarLabelFits`,
`weChartLabelCollides` and `weChartLabelColor` are the pure helpers the component uses;
*(0.66.0)* `weChartMonotone` / `weChartCurveCommands` (the smooth curve), `weChartTreemap` and
`weChartAverage` too, with the types `WeChartCurve`, `WeChartCurveSegment` and `WeChartTreemapCell`.

*(0.57.0)* `weChartToSvg(element, { background?, title? })` turns a rendered `<we-chart>` (or an
element holding one) into a standalone SVG document — the plot with every colour and font written
onto its shapes, the title above, the legend below; `null` while the chart shows its table.
`weChartSvgToPng(svg, width, height, scale = 2)` renders that to a PNG `Blob`:

```ts
const image = weChartToSvg(chartEl, { background: '#fff' });
if (image) weGridDownloadBlob(await weChartSvgToPng(image.svg, image.width, image.height), 'sales.png');
```

## In the grid

*(0.57.0)* With `cellSelection`, a right click on a selected block offers **Chart range ▸** — a
chart dialog with type, category, series, combining, PNG / SVG / Excel-with-chart export and
click-to-filter. *(0.66.0)* It suggests the type that suits the data, sorts, draws average and target
lines and axis titles, and remembers the look with the layout. See [Range charts](api.md#range-charts).

## In the pivot table and the spreadsheet

- `<we-pivot>` has chart buttons next to its fields (and a `chart` input / `chartChange` output,
  plus a `chartShowValues` pass-through to the chart's `showValues`): the pivot rows become
  categories and the value columns series.
- `<we-sheet>`'s chart button charts the selection — or, with one cell selected, the whole used
  range. The first column gives the categories, the first row the series names when it holds text.
  The chart is saved with the sheet (`WeSheetData.chart`), updates as the cells change, and its
  type can be switched or the chart removed from the bar above it.
