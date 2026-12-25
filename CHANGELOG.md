# Changelog

All notable changes to this project are documented in this file.

## 0.66.0 — 2026-12-25

### Added

- Three chart types: **combo** (the first series as columns, the others as lines on a right-hand
  axis of their own), **scatter** (a point per category at first series × other series, both axes
  values) and **treemap** (rectangles sized by the first series, eight at most with the rest in
  "Other"). In `<we-chart>` and in the grid's chart dialog. See [charts.md](docs/charts.md).
- `<we-chart>` inputs: `curve` (`'smooth'` default, a monotone curve that never overshoots a value,
  or `'straight'`), `animated` (default `true`), `showAverage`, `target` on column/bar/line/area/combo
  (it was gauge only), `categoryAxisTitle`, `valueAxisTitle`.
- The legend switches series on and off (on a pie, categories) and highlights the one pointed at;
  hidden series keep their colour slot.
- The chart dialog: icons in the type picker, a dot on the type that suits the data, an *Order*
  choice (as in the data / largest first / smallest first / by name), *Axis titles*, *Smooth lines*,
  *Average line* and *Target line*. The look is remembered with the layout and in saved views
  (`WeGridLayout.chart`, `WeGridSavedView.chart`); `openRangeChart()` without a type opens with the
  remembered type, else the suggested one.
- Utilities: `weChartMonotone`, `weChartCurveCommands`, `weChartTreemap`, `weChartAverage`,
  `weGridRangeChartRecommend`, `weGridRangeChartOrdered`, `weGridSanitizeChartSettings`; types
  `WeChartCurve`, `WeGridChartSettings`, `WeGridRangeChartSort`. Thirteen `chart…` icons on
  `WE_GRID_ICONS` and ten locale keys (see [localization.md](docs/localization.md#keys-added-in-0660)).

### Changed

- **Charts look different.** Lines and area edges are smooth by default (`curve="straight"` for the
  old look); marks grow in when a chart appears or its data changes (`[animated]="false"` to turn it
  off; `prefers-reduced-motion` always does); areas fade with a gradient; gridlines are dotted;
  columns and bars are up to 40px thick instead of 24px; hovering lights up the category's band;
  crowded category labels turn 40° instead of being dropped; legend keys are round. Screenshots
  or visual tests of charts will differ.
- The legend is a row of buttons now (`.we-chart__legend-item` inside each `li`), so it takes Tab
  stops.
- The chart dialog's `type` input is `WeGridRangeChartType | null` and the picked type lives in
  `chartType`. A grid with its own `WE_GRID_ICONS` map should add the thirteen `chart…` keys, or the
  type buttons show their names without an icon.

## 0.65.0 — 2026-12-25

### Added

- The user picks the cell lines: a **Cell lines** submenu in the column menu, next to Zebra rows,
  offers None / Horizontal / Vertical / Both, and while lines are on, Solid / Dashed / Dotted and
  Thin / Medium / Thick. The choice is saved with the layout (`WeGridLayout.gridLines`,
  `gridLineStyle`, `gridLineWidth`) and in saved views and shared links, wins over the `gridLines`,
  `gridLineStyle` and `gridLineWidth` inputs, and Reset layout goes back to them. The fields are
  optional, so layouts saved before stay valid without a `layoutVersion` bump; a server-side grid is
  not reloaded. New menu actions `set-grid-lines`, `set-grid-line-style`, `set-grid-line-width`,
  eleven locale keys (see [localization.md](docs/localization.md#keys-added-in-0650)), and a
  `gridLinesMenu` input (default `true`) to hide the submenu.
  **Every grid now shows this submenu**; set `[gridLinesMenu]="false"` where it doesn't belong.

### Fixed

- `virtualScroll` with rows of different heights — wrapped text, or an open detail row — made the
  content jump while scrolling, by as much as the detail's height when its row left the window, and
  the scrollbar's size and position wobbled: the window assumed every item was as tall as the
  average of the rows drawn at that moment, an average one tall detail stretched across thousands
  of rows. Every drawn item is now measured and remembered at its own height (a row together with
  its detail, kept across sorting and filtering); rows not drawn yet are assumed as tall as the
  first data rows measured, or `rowHeight`, with details left out. When a height changes above the
  view — a row measured while scrolling up, a detail opened, closed or growing as its content
  loads — the scroll position moves by the same amount, so the rows in view stay where they are;
  a change below the view leaves it alone. Grids whose rows really are all `rowHeight` tall lay out
  exactly as before.

## 0.64.0 — 2026-12-18

### Added

- Spreadsheet-style cell borders, all opt-in: `gridLines` picks which lines the grid draws —
  `'horizontal'` (a line under every row, the default and what every grid had until now),
  `'vertical'` (between every column), `'both'` (a box around every cell) or `'none'`.
  `gridLineStyle` draws them `'solid'`, `'dashed'` or `'dotted'`, and `gridLineWidth` sets their
  thickness in pixels. Header, filter, summary and group-footer cells take the vertical lines too, so
  they run unbroken from the header down. The colour is a new optional variable,
  `--we-grid-gridline-color`, which falls back to `--we-grid-border-color` — see
  [theming.md](docs/theming.md#cell-borders-0640). New types: `WeGridLines`, `WeGridLineStyle`.

## 0.63.0 — 2026-12-05

### Added

- A text filter operator, `allWords` ("All words" / "Tüm Kelimeler"), next to Contains, Starts with
  and Equals: the typed text is split on whitespace and a row passes when every word appears in the
  value, in any order and as part of a word, ignoring case — "oem depo benzin" finds
  "benzin deposu oem siyah drif". It is offered on every text-like column, in the filter row and the
  popover, saved in views, recorded by macros (`FILTER [Name] ALL WORDS "oem depo benzin"`) and sent
  through `weGridProtocolWhere` as one `contains` condition per word.
- **Server-side grids:** the operator reaches your backend as `{ operator: 'allWords', value: 'oem
  depo benzin' }`. A backend that treats unknown operators as `equals` will now answer that filter
  wrongly — add the case (see [server-side.md](docs/server-side.md)) or keep it out of the column
  with `filterOperators`.

## 0.62.2 — 2026-12-01

### Fixed

- `<we-sheet>`'s header filter list squeezed its values into each other once there were more than
  fit in its 14rem height: the labels clip their text (`overflow: hidden`), which lets a flex item
  shrink below its content, so a column with hundreds of distinct values drew them overlapping and
  unreadable. The values now keep their full height and the list scrolls.

## 0.62.1 — 2026-11-28

### Fixed

- Client-side text sorting and grouping used code-point order, so Turkish (and other
  locale-specific) letters sorted wrong — "Çanakkale", "İstanbul", "Ödeme", "Şişli" and "Üsküdar"
  landed after "Z", and case alone changed order. `weGridSortedIndices` and
  `weGridCompareSortValues` now take an optional `locale` and compare text with `Intl.Collator`,
  matching the locale-aware order grouping already used; the grid passes `locale.intlLocale`.
  Numeric strings ("item2" before "item10"), null placement and sort stability are unchanged, and
  so is the sort's performance on large datasets.

## 0.62.0 — 2026-11-25

### Added

- `<we-sheet>` `virtualScroll` and `virtualColumns`: only the rows and columns near the view are
  drawn (300px beyond it on each side); a spacer row above and below and a spacer cell on each side
  keep the scrollbars and every cell's position exact, custom row heights and widths included.
  Frozen rows and columns, the header row and a merge reaching into the view are always drawn whole.
  The arrow keys, Ctrl+arrows, find and typing scroll a far cell into view and draw it; a cell being
  edited stays drawn while the sheet scrolls away from it; copy works on the content. The first render of a read-only 1000 × 70 sheet takes 0.24 s instead of 7.7 s. Off by
  default — the markup is unchanged without them. `<we-workbook>` hands both to its sheets.
- `<we-pivot>` `virtualScroll` and `virtualColumns`, handed to the result grid — grouped result
  rows included.
- `weSheetWindow(offsets, stuck, from, to, spans)` and `weSheetOffsets(sizes)`, the window arithmetic
  behind them.

### Changed

- `<we-sheet>` formats numbers and dates with one cached `Intl` formatter per format instead of a
  new one per cell: building a 1000 × 70 sheet's cells took 2.5 s, now 0.4 s. The text is the same.

## 0.61.1 — 2026-11-25

0.61.0 was tagged but never published: its release run lost the test browser in a heavy existing
spec. 0.61.1 is the same feature with the fix below.

### Added

- `virtualColumns` input: only the unpinned columns near the horizontal viewport (300px beyond each
  side) are rendered; one spacer cell per side stands in for the rest, so the width and the
  scrollbar stay exact. Pinned columns are always rendered; header bands are cut at the window's
  edges; drawn cells carry `aria-colindex`; the arrow keys scroll a cell range onto a column that
  isn't drawn. The first render of 30 rows × 100 columns takes 76 ms instead of 516 ms. Off by
  default — the markup is unchanged without it.

### Fixed

- Rows of a grid without `virtualColumns` render with no per-cell branch, as in 0.60.0. A first cut
  wrapped every body cell in a spacer check even with the option off, which made 2,500-row grids
  about 10% slower to build.

## 0.60.0 — 2026-11-24

A minor release: a heatmap chart type. Nothing changes for existing chart types.

### Added

- `type="heatmap"` for `<we-chart>` and the range chart dialog: one row per series, one column per
  category, each cell the first chart colour stronger the higher its value (`weChartHeatShade`), with
  a lowest-to-highest scale under it. Rows are never folded into "Other"; an empty value leaves its
  cell blank. The tooltip shows the one cell, and the arrow keys step cell by cell (↑/↓ between rows).
- Locale key `chartTypeLabels.heatmap` (all five languages).

## 0.59.1 — 2026-11-24

A patch release: two fixes found while building the Studio pages.

### Fixed

- A menu's sub-list (the range chart types, Export selection) shows up to 320px before it scrolls,
  so all nine chart types fit; it stopped at 220px and hid Waterfall.
- `<we-chart>`'s text summary says whether values rose or fell only on line and area charts — a
  column chart of cities read "Rising overall".

## 0.59.0 — 2026-11-24

A minor release for `<we-chart>`: keyboard navigation, a text summary and a waterfall type. The
plot of every chart except a gauge or a sparkline is now one tab stop.

### Added

- `<we-chart>` keyboard navigation: the plot is one tab stop; the arrow keys move between values
  (and series), Home/End jump to the ends, Enter or Space fires `pointClick`, each value is
  announced in a live region. Clickable marks stay focusable as before.
- `<we-chart>` text summary — the plot's accessible description, and visible under the chart with
  `showSummary`: how many values, the highest and lowest point, the total and the trend, worked out
  by `weChartSummary` (deterministic, no language model) and worded by `chartSummaryText`.
- `type="waterfall"` for `<we-chart>` and the range chart dialog: the first series as rises and
  falls from a running total, with a closing Total bar (`weChartWaterfall`).
- Locale keys `chartTotal`, `chartSummaryText`, `chartKeyboardHint` and `chartTypeLabels.waterfall`
  in every shipped locale — a hand-written full locale needs them.

## 0.58.0 — 2026-11-24

A minor release: header bands (`headerGroup`) and pinned rows (`pinnedTopRows` /
`pinnedBottomRows`), both opt-in — a grid without them renders as before.

### Added

- `headerGroup` column option: header bands — neighbouring columns with the same text share a
  header cell above their own. A band never crosses a pinned side and splits around a column the
  user moves away; it sticks with the header in a `maxHeight` grid, and the Excel export writes the
  bands as merged cells in a row above the headers (`WeGridExportColumn.group`). Without any
  `headerGroup` the markup is unchanged. CSS `--we-grid-band-height`; `weGridHeaderBands` exported.
- `pinnedTopRows` / `pinnedBottomRows` inputs: rows held above and below the data rows — a target
  line, last year's total. Not sorted, filtered, paged, grouped, selected or exported; cell
  templates, formatters and format rules apply. In a `maxHeight` grid they stay in view, flush
  under the header and over the summary row at measured offsets.

### Fixed

- The Excel export of header bands splits a band where the grid does — at a pin — instead of
  merging the two pieces (`WeGridExportColumn.groupStart`).

## 0.57.0 — 2026-11-24

A minor release: everything new is opt-in behind `cellSelection`; a grid without it renders and
behaves as before. A hand-written full `WeGridLocale` needs the new keys (and the two new
`chartTypeLabels` entries) to compile.

### Added

- `cellSelection` input: select a block of cells by dragging, Shift+click or the arrow keys
  (Shift+arrows grow it, Esc clears it). Ctrl+C copies it as tab-separated text; a right click
  offers Copy, Copy with headers and Export selection ▸ CSV / Excel / PDF (its rows and only its
  columns), ahead of any `rowContextMenu` items; the footer shows count, sum, average, min and max
  of its numbers. Works on grouped and virtual grids. Off by default — the markup of a grid
  without it is unchanged. `cellRangeChange` output and `getCellRange()`, `clearCellRange()`,
  `rangeText(withHeaders)`, `exportRange(format)`; `WeGridCellRange`, `weGridToTsv`,
  `weGridRangeStats` exported. CSS `--we-grid-range-bg` in both themes, icon `copy`, locale keys
  `cellCopy` … `cellRangeSummary` in every shipped locale (a hand-written full locale needs them).
- Range charts: the block's right-click menu gains **Chart range ▸** (column, bar, line, area, pie,
  donut, radial bar, funnel), opening a chart dialog — category and series picked from the block
  (on a grouped grid the group columns are offered as categories), same categories combined by
  sum / average / count / min / max, switched rows and series, stacked, values on the marks in the
  column's own format, maximize. Downloads as PNG or SVG (title and legend drawn in, theme colours
  written out), as an **Excel file with a native, editable Excel chart** over its data, or copies
  as an image; a click on a category can filter the grid by it. `openRangeChart(type?)` opens it
  from your own button. New exports: `weChartToSvg`, `weChartSvgToPng`, `weGridRangeChartData`,
  `weGridRangeChartSheet`, `WeGridRangeChartType`, `WeGridChartDialogComponent`; locale keys
  `chartRange` … `chartNoSeries`, and `chartTypeLabels` gained `radialBar` and `funnel` — a
  hand-written full locale needs them.

## 0.56.0 — 2026-11-19

A minor release: everything new is opt-in (`virtualScroll`, `[dataSource]`, the
`we-grid-angular/engine` entry point). One behaviour change, under Fixed: outside the Turkish
locale, "izmir" now finds "İzmir".

### Added

- New sample app `SampleUsageProjects/big-data` (`npm run start:bigdata`): one sales screen over
  1–50 million rows in a `WeGridWorkerStore`, or a whole database table through a we-report data
  backend (a fictional billion-row DuckDB table) — grid with search, grouping and checklist filters,
  and a `<we-pivot>` over the same source.
- `virtualScroll` and `rowHeight` inputs: only the rows in view (plus a few on each side) are in
  the DOM, with spacer rows standing in for the rest — flat, grouped and tree grids alike, open
  details included. Off by default; the markup of a grid without it is unchanged. Rows get
  `aria-rowindex` while it is on. `scrollToRow` scrolls a row that is not in the DOM into view.
  Past 10,000,000 px of content the scrollbar is scaled (browsers cap element height) and the
  mouse wheel moves by pixels, not by scrollbar fractions.
- `WeGridColumnStore`, a columnar in-browser engine, and the `dataSource` input that shows it (or
  any `WeGridDataSource` — `load({ offset, limit, sort, filters, search })` → `{ rows, total }`)
  one window at a time. Each column takes the smallest encoding its values allow — a running id
  none, a dictionary column one or two bytes, money as offset integers — so 50 million rows of
  eight columns take about 715 MB where row objects would not fit at all. Filters are decided once
  per distinct value, search formats each dictionary value once, and sorting is a radix sort over
  the codes: on a million rows search went from 12.7 s (row objects) to 95 ms. The engine follows
  the grid's filter, search and sort rules, and lists checklist values from the whole store.
  `fromRows`, `fromColumns` (plain or typed arrays, `{ dictionary, codes }`, `{ fixed, scale }`),
  `set`, `aggregate`, `distinct`, `describe`. Grid: `refreshDataSource()`, locale key `loadFailed`
  (en, tr, de, fr, es), render item kind `pending` (a row on its way, drawn as a placeholder).
- `WeGridWorkerStore` runs the column engine in a Web Worker: sorting, filtering and searching fifty
  million rows no longer freezes the page (longest gap between frames ≈ 20 ms instead of 2.5 s). The
  worker file is `weGridServeColumnStore()`; typed arrays given to `fromColumns` are transferred,
  not copied. Search there formats with the column's built-in formatting
  (`WeGridDataColumn.formatSpec`, filled in by the grid).
- A `dataSource` grid groups: `WeGridDataSource.groups()` returns the groups of the current query
  with counts, offsets and subtotals, and `load({ groupBy })` returns the rows group by group, so the
  grid shows grouped results window by window — group headers, footers, group summaries and
  collapsing (which doesn't ask the source again) as with `data`. `WeGridColumnStore.groups()` is a
  hash aggregation over the encoded columns: fifty million rows by City with each group's Total in
  ≈ 1.4 s, in a worker without freezing the page. `WeGridGroupSection` gained `count`, `start` and
  `aggregates` for groups whose rows stay in the source; `weGridSummaryValueText` formats such a
  subtotal; `weGridCompareGroupValues` is the group order.
- `<we-pivot [dataSource]>`: pivots a data source through its `groups()` — the same table as from
  `data`, cell for cell, but one aggregation in the column engine: City × Category over fifty million
  rows in ≈ 3 s in a worker, without freezing the page. `wePivotGroupRequest` and `wePivotFromGroups`
  build it by hand; `WeGridGroupAggregate.key` asks for one field with two aggregates and
  `numbersOnly` applies the pivot's rule (only real numbers add up). A formula field can't be pivoted
  from a source and the pivot says so — locale key `pivotFormulaFromSource` (en, tr, de, fr, es).
  `WeGridColumnStore.groups()` and `load({ groupBy })` throw for a field the store doesn't have
  instead of leaving it out.
- `WeGridProtocolDataSource` is a `WeGridDataSource`: `[dataSource]="source"` scrolls a whole
  database table window by window — a fictional billion-row DuckDB table opens in 0.3 s and jumps to
  row 750,000,000 in 0.4 s. Given the backend's `capabilities` (protocol 1.2), the search box searches
  the table's text columns and grouping runs in the database (`groups()`); the total is counted once
  per query. `load({ page, pageSize })` for a `serverSide` grid works as before. we-grid Studio's
  "Your database" tab scrolls the whole table, searching and grouping on a 1.2 backend.
- New secondary entry point **`we-grid-angular/engine`** without Angular: the column engine, the
  worker store, the filter matching, radix sort and value formatting. A worker built from it is
  ≈ 27 kB instead of 1.5 MB with the whole grid, and it runs in Node too. Everything in it is still
  exported from `we-grid-angular`; existing imports don't change.
- we-grid Studio has a Performance tab: up to two million row objects or fifty million rows in the
  column engine, generated in the visitor's browser, with render, sort, filter, search, scroll and
  memory timed, each step with the longest freeze of the page — in the column engine on the page or
  in a Web Worker, and AG Grid Community on the same rows for comparison, loaded only on demand.

### Changed

- Client-side sorting is an LSD radix sort over number, date and string keys (strings through a
  sorted dictionary) instead of a comparison sort that read every cell on every comparison: one
  million rows by a currency column went from about 5.4 s to about 0.6 s. Order and stability are
  unchanged; NaN and invalid dates now sort with the empty values.
- Without format rules or column styles the grid no longer walks every row on each change to
  resolve cell formatting.
- Groups are listed in value order: numbers 1, 2, 10 (they were compared as text: 1, 10, 2) and
  dates by date (they were ordered by the text `String(date)` gives, which starts with the weekday).
  Text groups still follow the locale, and the empty group still comes first.
- Record counts in the footer, group headers and the summary row use the locale's digit grouping:
  `1,250 records` under `en-US`, `1.250 kayıt` under `tr-TR`.
- The search box formats each distinct value of a column once instead of every cell (a column with
  a `formatter` still per row), and skips a number or date column for a word with a character its
  cells never show: a two-word search over a million rows went from 12.7 s to 0.24 s. Results are
  unchanged.

### Fixed

- Under an English (or any non-Turkish) locale, "izmir" didn't find "İzmir" in the search box, text
  filters, the checklist's search, format rules, the sheet's Find or a pasted option label:
  lowercasing "İ" leaves a combining dot. Matching
  now drops it (`weGridFoldCase`, exported) — **behaviour change**: such grids find more rows.
- In a pivot, the rows under a blank outer value ("(Empty)") weren't sorted by the inner fields — two
  blank keys compared as unequal.
- A `min` or `max` summary over a few hundred thousand rows threw "Maximum call stack size
  exceeded" (the values were spread into `Math.min`); it is a loop now.
- A date filter (filter row, popover or `eq` / `before` / `after` / `between`) moved the time of
  every `Date` it compared to midnight — the row's own object, so the grid then showed and saved
  the changed time. The comparison now works on a copy.

## 0.55.2 — 2026-11-13

### Added

- `WeGridComponent.exportRows(rows, format, { fileName? })`: writes a file from rows the consumer
  supplies — typically the full result of a server-side grid fetched page by page after
  `(exportRequest)` — with the grid's current columns (order, renamed headers, hidden and
  `exportable: false` columns), `formatter`/`displayValue` text, formula columns and, for xlsx, the
  format-rule styles, through `WE_GRID_EXPORTER`. The summary row is worked out over the given
  rows (backend `summaryValues` are not used). It never emits `(exportRequest)` and ignores
  `exportMode`. See "Exporting the full result" in `docs/export-import.md`.

## 0.55.1 — 2026-11-13

### Fixed

- `<we-chart>` tooltips were cut off: drawn inside the clipped plot and always above the point,
  they lost their top near the highest bar or point and never showed on a sparkline or a small KPI
  chart. The tooltip now opens in the CDK overlay on `body` (no `overflow` or `transform` ancestor —
  a dashboard tile, say — clips or offsets it), above the point, below it when there is no room,
  and kept 8px inside the viewport. It also shows when a clickable mark or point gets keyboard
  focus, hides on blur, and hides on any scroll or resize. Like the grid's menus it needs the CDK
  overlay stylesheet, and takes theme variables from `:root`/`[data-theme]` rather than from the
  chart's own ancestors.
- `showValues` labels no longer get cut off on the largest bar or point. The value axis leaves
  headroom for them (above the top on column, line and area; the widest label's width past the
  right on bar), so the top label stays outside its bar. A label that still has to go inside a bar
  — a negative value, a stacked segment, a cramped plot — is shortened to the compact form
  (19.9M), or left out when even that is wider than the bar; clipped text is never drawn.

## 0.55.0 — 2026-11-13

### Added

- `<we-chart>` `pointClick` output (`WeChartPointClickEvent`: `{ category, series, value, index }`)
  for a bar, line/area point, pie/donut slice and every new type's element. A click on a
  column/bar/line/area band outside the marks reports the category, with `series: null` and the
  category sum when there is more than one series. While it is bound the marks get a pointer
  cursor, are focusable `role="button"` elements with an accessible label, and Enter fires it;
  unbound, the markup is unchanged.
- New `WeChartType` values: `gauge` (half ring of the first series' total over the new `max` input,
  with the new `target` input marked and the arc green at ≥ 100% of target, amber at ≥ 70%, red
  below), `radialBar` (one 270° ring per category, over `max` or the largest value), `progress` (a
  row per category with a rail; a second series is the target — fill = value / target, the share in
  percent and a "Target: X" caption — otherwise the fill is over `max`), `funnel` (centred steps,
  largest first) and `sparkline` (line plus faint area over the data's own range — no axes, legend
  or header, no frame, 40px high unless `height` is set).
- `centerLabel` input: a donut shows its total (through `valueFormatter`) in the middle, with this
  caption under it.
- `<we-grid>` `cellClick` output (`WeGridCellClickEvent<T>`: `{ row, rowIndex, field, value }`),
  before `rowClick`, which keeps firing as before.
- `<we-pivot>` `cellClick` output (`WePivotCellClickEvent`: `{ rowValues, columnValues, valueField,
  value }`) with the raw row and column members behind a value cell; a row header cell reports its
  own field and the outer ones, `valueField: ''`. `WePivotResult` gained the optional
  `rowValues` and `cellSources` it is built from.
- CSS custom property `--we-grid-success-color` in all three blocks of both theme files; locale key
  `chartTarget` (`(value) => string`) in every shipped locale. A hand-written full locale needs the
  key, as with any new locale key.

### Changed

- `<we-pivot>` labels row and column members through the field's `formatter` (the grid cells,
  checklist and group headers already did); sorting, grouping and the click payload stay on the raw
  value. The pivot's chart categories use the same labels.

## 0.54.0 — 2026-11-07

### Added

- `<we-chart>` gained `showValues`: draws each data point's value on the chart with
  `valueFormatter`. Column labels sit above the bar (inside it, in contrasting text, when there's
  no room above); bar labels sit just past the bar end (inside near the end when there's no room);
  stacked segments get their own label only when at least 14px tall/wide; line/area labels sit
  above each point and skip one that would overlap the previous label; pie/donut slices get a
  label when the slice is at least ~12° wide. Labels are `aria-hidden` — the table view stays the
  accessible representation. `<we-pivot>` passes this through as `chartShowValues`.

## 0.53.0 — 2026-10-21

### Added

- Nine more palette colours, `red-strong` … `gray-strong`: a vivid fill and a deeper text colour
  for every hue, in the format panel, the sheet toolbar, sheet tabs and macros (`YELLOW-STRONG`).
  CSS custom properties `--we-grid-format-<colour>-strong-fg` / `-bg` in all three blocks of both
  theme files; `formatColorNames` names them in every locale.

### Changed

- `WeGridFormatColor` gained the nine values. A hand-written `formatColorNames` (one not spread from
  a shipped locale) needs the new keys, as with any new locale key.
- Colours from Excel files are matched to the palette in CIELAB instead of RGB. Bright fills keep
  their weight (`#FFFF00` → `yellow-strong`) and hues hold: grey `#D9D9D9` was read as green and
  `#92D050` as yellow.

## 0.52.0 — 2026-10-21

### Added

- `rowContextMenu` input on `<we-grid>`: `(row, { field, selectedRows }) => WeGridMenuItem[] | null`
  builds a right-click menu for data rows — icons (`WE_GRID_ICONS` keys), disabled,
  danger and separator items, and nested items that open in place. A right click on an unselected
  row selects it first; Shift+F10 / ContextMenu open it for the focused row; arrows, Enter and Esc
  work inside. Attached to `body`, flips at the screen edge, styled like the column menu. Group,
  summary and detail rows never call it. Without the input nothing changes: no `tabindex`, and the
  browser's menu opens as before.
- `rowMenuItemClick` output (`{ item, row }`), after the item's own `action`.
- Models `WeGridMenuItem`, `WeGridRowMenuContext`, `WeGridRowMenuFn`, `WeGridRowMenuItemClickEvent`;
  locale key `rowMenu`.

## 0.51.0 — 2026-10-21

### Added

- `replaceRange(sheetName, range, values)` on `<we-workbook>` (and `replaceRange(range, values)` on
  `<we-sheet>`, `weSheetReplaceRange` on plain data): refreshes a block the app wrote earlier and
  keeps what the user added around it. Rows are inserted or deleted at the block's end so the new
  values fit, the cells under it and every reference to them move (a `=SUM(F2:F16)` total grows
  with the block), written cells keep their formats and new rows take the formats of the row above.
  One undoable step on the open sheet; returns the new range.
- `store` input on `<we-sheet>` and `<we-workbook>`: a `WeSheetStore` for this component, winning
  over the `WE_SHEET_STORE` token — one screen can keep its workbook in its own record.
- `storeError` output on both (`{ action: 'load' | 'save', error }`); the sheet or the tab bar also
  shows a notice. Locale keys `sheetSaveFailed`, `sheetLoadFailed`.
- `contentChange` output on `<we-workbook>`: like `dataChange` but not for switching tabs — what a
  host saves on.
- Locale key `workbookDeleteConfirm`: deleting a sheet that holds anything asks first, in the tab
  bar (the delete cannot be undone); an empty sheet is still deleted at once.

### Fixed

- Icon buttons (grid, sheet, workbook, pivot, menus, dialogs) missed clicks that landed on the
  icon itself: every change detection — every mouse move over a sheet — rewrote the SVG, so the
  element under `mousedown` was gone by `mouseup` and no `click` fired. This is why opening an
  Excel file "sometimes worked". Each icon is now wrapped once and reused.
- Sheet popups — find, function list, cell menu, filter, list/note editor, dialogs — and the
  workbook's rename box take keyboard focus when they open. With
  `provideZoneChangeDetection({ eventCoalescing: true })` (the Angular CLI default) focus stayed on
  the button, so typing went nowhere and the rename box never closed.
- The tab-colour palette closes on a press outside it and on Esc, wherever the focus is.
- A change still waiting out the 400 ms save debounce is written when a sheet or workbook is
  destroyed, and a save already sent is no longer cancelled with the component.
- Formulas reading another sheet could show that sheet's old values after switching tabs.
- Currency cells keep their format through an Excel file: written with the currency symbol
  (`[$₺] #,##0.00`), and Excel currency formats read back as currency instead of number.
- A duplicated sheet is named `Budget (2)`, as in Excel.

### Changed

A minor release: inputs, outputs and locale keys only gain members. Behaviour that changes:

- In a workbook, opening an Excel file with **one** sheet adds it as a new sheet named after the
  file, as a file with several sheets already did; it no longer overwrites the open sheet. A CSV
  file still fills the open sheet (undoable).
- `<we-sheet>` no longer emits `dataChange` when it loads what the host passed in `[data]` — the
  host already has it. Loading from the store still emits.

## 0.50.0 — 2026-10-20

### Added

- `summaryWeightField` on a column turns its `'avg'` summary and group subtotal into a weighted
  average (sum of value × weight / sum of weight) — a unit cost averaged by quantity.
- A `checklistValuesProvider` may emit `null` for a column it can't list; the grid then switches
  that column to the operator filter for good instead of showing an error.
- `headerFitWidth(field)` returns the width a header needs to show its whole label, measured with
  the rendered font and header buttons — a `minWidth` that doesn't drift when the header changes.
- Locale keys `sharedViewPrompt`, `sharedViewFilters`, `sharedViewRenamed`, `sharedViewAdded`,
  `sharedViewApply`, `sharedViewIgnore`.

### Changed

A minor release: no input, output or locale key changes meaning. The shared link only gains a
confirmation step.

- A shared view link no longer applies itself: a banner names the view, lists the filters it sets
  and the headers it renames, and waits for Apply or Ignore (`pendingSharedView`,
  `applySharedView()`, `dismissSharedView()`). A crafted link could otherwise hide rows from a
  list the user was about to approve.
- Turkish `macroRecord` reads "Kaydı başlat" instead of "Kaydet", which read as "Save".

### Fixed

- Running a macro no longer renames the Views button to "Views: macro"; the active view name stays.

## 0.49.0 — 2026-10-20

### Added

- The sheet's chart goes into its Excel file as an Excel chart (column, bar, line, area, pie,
  doughnut) beside its data, reading the same cells, and an opened .xlsx brings its first chart
  over its own cells back (`WeGridXlsxChart`, `WeGridXlsxSheet.chart`, `WeGridXlsxCellSheet.chart`).

## 0.48.0 — 2026-10-20

### Added

- Named ranges in the sheet: select cells, type a name in the name box and press Enter; formulas
  use it (`=SUM(Sales)`), the name box goes to it, and Table options → Names… lists and removes
  names. `<we-workbook>` shares names between its sheets (`resolveName`). Names follow inserted
  and deleted rows and columns and travel with Excel files as defined names, both ways
  (`WeSheetData.names`, `weSheetIsName`, `weSheetSanitizeNames`, `weSheetExpandNames`,
  `defineName()`, `removeName()`, `WeGridXlsxSheet.names`, `WeGridXlsxCellSheet.names`).
- Locale keys `sheetNames`, `sheetNamesHint`, `sheetNameRemove`, `sheetNameInvalid`.

## 0.47.0 — 2026-10-20

### Added

- Text to columns in the sheet (Table options → Text to columns…): splits the selected cells at a
  comma, semicolon, tab, space or another character into the columns to the right
  (`openTextToColumns()`, `textToColumns()`).
- Sort and Remove duplicates on a block with data beside it ask whether to expand the selection,
  as Excel does, so rows are no longer split apart by accident (`expandPrompt`, `answerExpand()`;
  `sort()` and `removeDuplicates()` take an optional `'expand' | 'keep'`).
- Locale keys `sheetExpandPrompt`, `sheetExpandSelection`, `sheetKeepSelection`,
  `sheetTextToColumns`, `sheetSplitAt`, `sheetSplitComma`, `sheetSplitSemicolon`, `sheetSplitTab`,
  `sheetSplitSpace`, `sheetSplitOther`, `sheetReplacePrompt` (asked before Text to columns writes over cells).

## 0.46.0 — 2026-10-20

### Added

- Row heights in the sheet: drag a row number's bottom edge, double-click it to reset
  (`WeSheetData.heights`, `rowHeight()`). Inserted and deleted rows move them, frozen rows stack by
  them, and Excel files keep them both ways (`WeGridXlsxSheet.heights`, `WeGridXlsxCellSheet.heights`).
- Tab colours in `<we-workbook>`: the palette button by the tabs colours the active sheet's tab
  (`WeWorkbookData.sheets[i].color`, `setTabColor()`); Excel files keep them both ways
  (`tabColor`). New locale key `workbookTabColor`.
- The fill handle continues a lone time by the hour, as Excel does.

## 0.45.0 — 2026-10-20

### Added

- Times of day in the sheet: typed `14:30` / `9:05:30` becomes a time (new number format `time`,
  `weSheetParseTime`), Ctrl+Shift+: writes the time now, and Excel files keep it as `h:mm` both
  ways (`h:mm`-style codes read as `time`). `WeGridLocale.sheetFormatLabels` gains `time`.
- The format painter copies a pattern: with several cells selected their looks repeat over the
  target.
- Macro step `DELETE COLUMN [Name]` removes a formula column; recordings write it.

### Fixed

- Find and replace no longer stops on cells in hidden rows or columns.

## 0.44.0 — 2026-10-20

### Added

- Ctrl+; in the sheet writes today's date into the active cell, as in Excel (`insertToday()`).

## 0.43.0 — 2026-10-20

### Added

- Remove duplicates in the sheet (Table options → Remove duplicates, `removeDuplicates()`,
  `weSheetRemoveDuplicates`): rows repeating an earlier row in the selected columns go, compared
  as shown and ignoring case; undoable. New locale keys `sheetRemoveDuplicates`,
  `sheetDuplicatesRemoved(count)`, `sheetMergeDuplicates`.

## 0.42.0 — 2026-10-20

### Added

- Format painter in the sheet's toolbar: copies the active cell's look onto the next mouse
  selection, Esc cancels (`toggleFormatPainter()`, `applyFormatPainter()`, `painter`). New icon
  `formatPainter` and locale key `sheetFormatPainter`.

## 0.41.0 — 2026-10-20

### Added

- Hide and unhide columns in the sheet (right-click → Hide columns / Unhide columns,
  `hideColumns()`, `unhideColumns()`, `WeSheetData.hiddenColumns`, `weSheetSanitizeHiddenColumns`).
  Arrow keys step over them, merges and frozen columns close up around them, inserted and deleted
  columns move them, and Excel files keep them both ways (`WeGridXlsxSheet.hiddenColumns`,
  `WeGridXlsxCellSheet.hiddenColumns`). New locale keys `sheetHideColumns`, `sheetUnhideColumns`.

## 0.40.0 — 2026-10-20

### Added

- Macro step `COLUMN [Name] [TYPE] = formula` adds a formula column or updates the one of that
  name. Recording a macro now writes these steps for formula columns added or changed while
  recording, so a recorded `SORT` or `FILTER` on such a column replays. New locale key
  `macroColumnTaken(name)`.

## 0.39.0 — 2026-10-20

### Added

- Hide and unhide rows in the sheet (right-click → Hide rows / Unhide rows, `hideRows()`,
  `unhideRows()`, `WeSheetData.hidden`, `weSheetSanitizeHidden`). Hidden rows move with inserted
  and deleted rows and travel with Excel files both ways (`WeGridXlsxSheet.hiddenRows`,
  `WeGridXlsxCellSheet.hiddenRows`). New locale keys `sheetHideRows`, `sheetUnhideRows`.

## 0.38.0 — 2026-10-20

### Added

- The grid's Excel export writes its colour scales, data bars and icon sets as Excel conditional
  formatting over each column's data rows (`WeGridExportTable.formatRules`, set on Excel exports).

## 0.37.0 — 2026-10-20

### Added

- Sheet notes travel with Excel files: the sheet's Excel export writes them as comments (with the
  drawing Excel shows them in), and opening an `.xlsx` turns its comments into notes.
  `WeGridXlsxSheet.notes`, `WeGridXlsxCellSheet.notes`.

## 0.36.1 — 2026-10-20

### Fixed

- CSV and PDF exports no longer work out the cells' look, which only the Excel file uses
  (`WeGridExportRow.styles` is set on Excel exports).

## 0.36.0 — 2026-10-20

The grid's look in its Excel export. A minor release.

### Added

- `<we-grid>` Excel export keeps how each cell looks: the column's style and the matching format
  rules — bold, italic, underline, strikethrough, text and fill colours — on top of each type's
  number format. `WeGridExportRow.styles` carries it to custom exporters;
  `weGridResolveFormats(…, stylesOut)` fills it. Colour scales, data bars and icon sets are not
  written.

## 0.35.2 — 2026-10-20

### Fixed

- A server-side grid that searches only its loaded page says so ("Only this page is searched"),
  as it does for filters.
- A whole-row format rule keeps working while its own column is hidden.

## 0.35.1 — 2026-10-20

### Fixed

- Formula columns: every column of a loop shows `#CIRC!`, whichever is worked out first and even
  behind `IFERROR`; a row's worked-out values are no longer thrown away when one formula column
  reads another (it was recomputed each time).

## 0.35.0 — 2026-10-20

Conditional formatting read from Excel files. A minor release.

### Added

- Opening an .xlsx brings its conditional formatting into `<we-sheet>`: highlight rules,
  top/bottom, averages, duplicates, text and blank rules, colour scales, data bars and icon sets,
  with their colours as the nearest palette colours — one rule per column of each range.
  `WeGridXlsxCellSheet.conditionalFormats`. Rules comparing with a formula are left out.

## 0.34.0 — 2026-10-20

Conditional formatting in Excel files. A minor release.

### Added

- `<we-sheet>` Excel export writes its conditional formatting as Excel's own rules — highlight
  rules (greater than, between, contains, begins with, blanks …), top/bottom, above/below
  average, duplicates and unique values, two- and three-colour scales, data bars and icon sets —
  so they keep working in Excel. `WeGridXlsxSheet.conditionalFormats`
  (`WeGridXlsxConditionalFormat`). Formula rules have no Excel form and are left out.

## 0.33.1 — 2026-10-20

Grid fixes. A patch release.

### Fixed

- Macros: `SET` refuses on a grid that is not `editable`, as paste does, and reaches the child rows
  of a tree.
- *Reset layout* takes the user's formula columns off the screen at once.
- The toolbar search works in tree mode, keeping the parents of the rows it finds; a search cleared
  (× or Escape) while still being typed no longer comes back.
- Formula columns are worked out again after `rowStateVersion` / `refreshRows()`.
- Zebra rows alternate within each group.
- Deleting a formula column also drops the grouping, sort and format rules on it.
- Enter or Space on a focused header sorts it; Shift adds the column to a multi-column sort.

## 0.33.0 — 2026-10-20

Dropdown lists, filter buttons and frozen panes in Excel files. A minor release.

### Added

- `<we-sheet>` Excel export writes dropdown lists as list validations, the filter buttons as an
  AutoFilter and frozen panes as Excel's frozen split; opening an .xlsx reads all three back
  (lists written as choices — a list that points at a range is left out).
  `WeGridXlsxSheet.lists` / `autoFilter` / `freeze`, the same on `WeGridXlsxCellSheet`;
  `weSheetFromCells(…, extras)`.

## 0.32.0 — 2026-10-20

Colours in Excel files. A minor release.

### Added

- `<we-sheet>` Excel export writes text and fill colours (the light theme's RGB values),
  underline and strikethrough; opening an .xlsx reads them back, each colour as the nearest of
  the nine palette colours. `weGridFormatHex`, `weGridNearestFormatColor`;
  `WeGridXlsxCell.color` / `fill` / `underline` / `strike`, the same on `WeGridXlsxCellFormat`.

## 0.31.1 — 2026-10-20

### Fixed

- Opening an .xlsx: times, durations (`[h]:mm:ss`) and scientific notation (`0.00E+00`) stay
  General instead of turning into dates or two-decimal numbers, so their values show as stored.

## 0.31.0 — 2026-10-20

Excel files open with their look. A minor release.

### Added

- **Opening an .xlsx keeps how the cells look**: bold and italic, borders, alignment, wrapped
  text, dates, percentages and decimal places come in with the values, formulas and merges —
  from files Excel, LibreOffice or other tools wrote, compressed or not.
  `WeGridXlsxCellSheet.formats` (`WeGridXlsxCellFormat`), `weSheetFromCells(…, formats)`.

## 0.30.1 — 2026-10-20

Spreadsheet fixes. A patch release.

### Fixed

- Excel export writes the formatting of empty cells (borders, wrap, alignment, number formats),
  and a bordered merge's outline on its edge cells, as Excel draws it.
- The fill handle and *Fill series* no longer write hidden values under a merge.
- AutoSum on a selected merge sums into it; *Outside* and *Bottom* borders reach a merge's far
  edges; a border on a line a merge covers is drawn on the merge; borders respect `readonly` and
  leave filtered-out rows alone.
- Dates are edited as the locale writes them (the formula bar showed `46037`), so Find and Replace
  on dates works; a date (or a percentage) typed into a number-formatted cell takes its format.
- Typed dates: `2026/01/15` is a date; `1.2.10` stays text where the month comes first (en-US);
  serials before March 1900 match Excel's, and years before 1900 stay text.
- Studio tips and the Excel guide mention merge, borders, wrap, freeze panes and PDF.

## 0.30.0 — 2026-10-20

PDF from the spreadsheet. A minor release.

### Added

- `<we-sheet>` **PDF** next to Excel and CSV: prints the used range through the browser's print
  dialog (Save as PDF), leaving out the rows the filters hide, in the theme's print colours.
  `exportAs('pdf')`. Reuses the `exportPdf` locale key.

## 0.29.1 — 2026-10-20

Freeze panes fixes. A patch release.

### Fixed

- `<we-sheet>` frozen panes move with inserted and deleted rows and columns, and shrink with them.
- A merge that crosses the frozen edge scrolls instead of sticking whole.
- A frozen row hidden by a filter leaves no gap: the frozen rows below it close up.
- Moving the active cell with the keyboard scrolls it clear of the frozen rows and columns.
- Frozen column offsets are worked out once per layout instead of once per cell.

## 0.29.0 — 2026-10-20

Freeze panes in the spreadsheet. A minor release.

### Added

- `<we-sheet>` **freeze panes**: *Table options → Freeze panes at the active cell* keeps the rows
  above and the columns before the active cell in view while scrolling; the same item unfreezes.
  `WeSheetData.freeze`, `toggleFreezePanes()`; locale keys `sheetFreezePanes`, `sheetUnfreezePanes`.
  *Freeze first column* keeps working (`freezeColumn` is `freeze: { cols: 1 }`).

### Fixed

- `<we-sheet>`: a highlighted column or row header no longer lets the cells scrolled under it show
  through; frozen cells stack correctly over each other.

## 0.28.0 — 2026-10-20

Wrap text in the spreadsheet. A minor release.

### Added

- `<we-sheet>` **wrap text**: the toolbar's wrap button breaks long text onto more lines and lets
  the row grow (`WeSheetCell.w`, `toggleWrap()`); Excel files keep it (`WeGridXlsxCell.wrap`).
  Reuses the `wrapText` locale key.
- Studio: the Budget sheet's totals have a top border.

## 0.27.0 — 2026-10-20

Cell borders in the spreadsheet. A minor release.

### Added

- `<we-sheet>` **borders**: the toolbar's borders button draws all borders, outside borders or a
  bottom border on the selection, or clears them (`WeSheetCell.b`, `weSheetBorderSides`). Drawn in
  the text colour, so they follow the theme; icon `borders`; locale keys `sheetBorders`,
  `sheetBorderAll`, `sheetBorderOutside`, `sheetBorderBottom`, `sheetBorderNone`.
- Excel export writes borders (thin) and horizontal alignment — a merged, centred title stays
  centred. `WeGridXlsxCell.borders` / `align`.

## 0.26.0 — 2026-10-20

Merged cells in the spreadsheet. A minor release.

### Added

- `<we-sheet>` **merge and center**: the toolbar's merge button joins the selection into one cell
  (the top-left value stays, centred) or splits it again. The keyboard steps over a merge, a
  selection grows to hold any merge it touches, inserting and deleting rows and columns move
  merges, sorting through one is refused with a notice, and `.xlsx` files keep them on export and
  import. `WeSheetData.merges`, `WeGridXlsxSheet.merges`, `WeGridXlsxCellSheet.merges`,
  `weSheetSanitizeMerges`; icon `merge`; locale keys `sheetMerge`, `sheetMergeSort`.
  Filters show or hide a merge whole; paste, fill and edits never write under a merge's top-left
  cell.

## 0.25.0 — 2026-10-20

Dates typed into the spreadsheet. A minor release.

### Added

- `<we-sheet>`: **typed dates** — `2026-01-15`, or `15.01.2026` / `1/15/2026` in the order the
  locale writes dates, become dates (an Excel serial with the date format), in typing, pasting
  and CSV import. `weSheetParseInput` takes the order; `weSheetParseDate` util.

## 0.24.1 — 2026-10-20

Screen-reader fixes for the spreadsheet. A patch release.

### Fixed

- `<we-sheet>`: the focused grid names its active cell (`aria-activedescendant`, cells with
  ids and `aria-rowindex`/`aria-colindex`), so screen readers follow the cursor; the `role="grid"`
  moved from the table to the focusable container, the table is presentational.
- Formula suggestions (cell editor and formula bar) and the ƒ list are comboboxes that point at the
  highlighted option; the ƒ list keeps the highlighted function in view.

## 0.24.0 — 2026-10-20

Insert function, and a closer Excel round trip. A minor release.

### Added

- `<we-sheet>` **Insert function**: the ƒ button by the formula bar lists every function with its
  arguments, searchable by English or Turkish name; the pick goes into the cell's formula. Locale
  keys `sheetInsertFunction`, `sheetFunctionSearch`.
- Docs: [Coming from Excel](docs/excel.md) — every Excel habit and where it is in we-grid.
- `weSheetRenameSheets(formula, renames)` (several sheets in one pass) and `weGridXlsxSheetName`.

### Fixed

- Excel import: text stays text (`00123`, `TRUE`, `15%`, `=x` stored as text come in with a
  leading `'`); numbers in exponent form (`1E-3`) are numbers; functions Excel stores as
  `_xlfn.IFS(…)` work; phonetic guides no longer leak into text; files with prefixed XML
  namespaces or cells without addresses are read.
- Excel export: functions newer than Excel 2007 are written with their `_xlfn.` prefix, so Excel
  does not show `#NAME?`; sheet names Excel cannot hold (over 31 characters, `/` and the like) are
  shortened in the file and the formulas pointing at them follow; duplicates are numbered from
  the base name (`A 2`, `A 3`).
- `<we-workbook>` import: a reference is renamed once, never twice.
- Formulas: `XLOOKUP` takes empty arguments, `search_mode` (-1 searches from the end), wildcard
  match mode 2 and 2-D result ranges; `FLOOR`/`CEILING` without float drift (`FLOOR(0.3,0.1)` is
  0.3) and with negative numbers; `DAYS` counts whole days; `PRODUCT` of nothing is 0; `WEEKDAY`
  types 11-17; `~` escapes in wildcards (`COUNTIF`, `SUMIFS`, `SEARCH`); `"TRUE"`/`"FALSE"`
  criteria match booleans; `XOR` skips text in ranges; `LOG(x, 1)` is `#DIV/0!`; `VALUE("10%")`.

## 0.23.0 — 2026-10-20

Sorting by several columns. A minor release.

### Added

- **Multi-column sort**: Shift+click more headers to sort by them after the first — ascending,
  descending, then off again; their place in the order shows next to the arrow. A plain click
  starts over. Saved views keep the whole sort (`WeGridSavedView.thenBy`), `(sortChange)` reports
  it (`WeGridSortChange.thenBy`), and macros write it as `SORT [City] ASC THEN [Total] DESC` (the
  recorder too). Client-side sorting only; a server-side grid sorts by one column, as before.
  Screen readers hear each extra column's place and direction (locale key `sortThenBy`).

## 0.22.0 — 2026-10-20

Fifty more Excel functions. A minor release.

### Added

- Formula engine (grid formula columns, format rules, macros and `<we-sheet>`): `SUMIFS`,
  `COUNTIFS`, `AVERAGEIFS`, `COUNTBLANK`, `PRODUCT`, `SUMPRODUCT`, `MEDIAN`, `LARGE`, `SMALL`,
  `RANK` / `RANK.EQ`, `STDEV` / `STDEV.S`, `CEILING`, `FLOOR`, `SIGN`, `PI`, `EXP`, `LN`, `LOG`,
  `LOG10`, `FIND`, `SEARCH`, `SUBSTITUTE`, `REPLACE`, `REPT`, `EXACT`, `VALUE`, `TEXTJOIN`,
  `ISBLANK`, `ISNUMBER`, `ISTEXT`, `ISERROR`, `IFNA`, `NA`, `XOR`, `CHOOSE`, `SWITCH`, `XLOOKUP`,
  `HLOOKUP`, `WEEKDAY`, `EDATE`, `EOMONTH`, `DAYS`, `HOUR`, `MINUTE`, `SECOND` — each with its
  Turkish Excel name and an argument hint.

### Changed

- `<we-sheet>` function suggestions list the shortest names first (`=SU` offers `SUM` first).
- Studio and README describe the spreadsheet's newer features.

## 0.21.0 — 2026-10-20

Multi-sheet Excel import and paste values. A minor release.

### Added

- `<we-workbook>`: opening an Excel file with several worksheets adds every one as a sheet, with
  its formulas; a name already taken gets a number and the formulas pointing at it follow.
  `<we-sheet [importSheets]>`, `weSheetFromCells` util.
- `<we-sheet>`: **Ctrl+Shift+V pastes values only** — what the copied cells showed, without
  formulas, into the target cells' own formats.

## 0.20.0 — 2026-10-20

Excel round trip for the spreadsheet, and fixes to filtered sheets. A minor release.

### Added

- `<we-sheet>` / `<we-workbook>` **Excel export writes the workbook itself**: every sheet, each
  cell where it stands, formulas in Excel's syntax with their results (Turkish function names and
  `;` become `SUM` and `,`), references between sheets, bold and italic, number formats and column
  widths. `weSheetWorkbookXlsx`, `weSheetFormulaToExcel`; `<we-sheet [xlsxSheets]>`.
- **Excel import keeps formulas and layout**: cells land where they stand in the file, formulas
  come in as formulas, and a filled (shared) formula is moved to each of its cells.
- xlsx utils: `weGridBuildXlsxWorkbook` (`WeGridXlsxSheet`, `WeGridXlsxCell`) and
  `weGridReadXlsxCells` (`WeGridXlsxCellSheet`).

### Fixed

- Filtered sheets: the active cell never lands on a hidden row (Enter, the formula bar, Ctrl+↓,
  a filter that hides the current row); Delete, cut and styles leave hidden rows alone; Ctrl+D
  fills the shown rows only; a filtered copy pastes with the right references; zebra rows follow
  the rows shown; a column's filter lists only the values the other filters show; inserting or
  deleting columns moves the filters with their columns.
- Clear formatting keeps dropdown lists and notes.
- Double-clicking the fill handle fills past a 0 or FALSE in the column beside.
- The dropdown picker finds a stored choice that was read as a number (`001`).

## 0.19.0 — 2026-10-20

Filters in the spreadsheet. A minor release.

### Added

- `<we-sheet>` **filter buttons** (Excel's AutoFilter): *Table options → Filter buttons* on a sheet
  with a header row puts a button in each header cell with a checklist of the column's values.
  Alt+↓ on a header cell opens it. Hidden rows keep their numbers; arrow keys and Enter skip them,
  copy and the status bar leave them out. `WeSheetData.autoFilter` and
  `filters`, `toggleAutoFilter()`; locale keys `sheetAutoFilter`, `sheetFilterColumn`.
- Studio: the Budget sheet has filter buttons.

## 0.18.0 — 2026-10-20

Notes and conditional formatting in the spreadsheet. A minor release.

### Added

- `<we-sheet>` **notes**: right-click → *Note…* adds a note to the selected cells
  (`WeSheetCell.n`). A triangle marks the cell's corner and the note shows when it is pointed at;
  copy, fill and saved sheets keep it. `saveNote(text)` method; locale keys `sheetNote`,
  `sheetNoteHint`, `sheetNoteRemove`.
- `<we-sheet>` **conditional formatting**: right-click → *Conditional formatting* opens the grid's
  Format panel for a range of one column — highlight rules, top/bottom, averages, duplicates,
  colour scales, data bars and icon sets over the computed values, kept in `WeSheetData.formats`
  (`WeSheetFormatRule`) and moved with inserted and deleted rows and columns.
  `weSheetSanitizeFormats` util. `WeGridFormatPanelComponent` takes `rulesOnly` (no column style,
  decimals, whole-row or formula rules).

## 0.17.0 — 2026-10-20

Spreadsheet fill handle and dropdown lists. A minor release.

### Added

- `<we-sheet>` **fill handle**: drag the square at the corner of the selection to fill down, up or
  sideways — numbers continue their step, dates go on by a day, text ending in a number counts on,
  formulas shift their references, anything else repeats. Double-click it to fill down as far as
  the neighbouring column goes; from the keyboard, *Fill series down* in the context menu.
  `fill(range)` / `fillSeries()` methods, `weSheetFill` util, locale keys `sheetFillHandle`,
  `sheetFillSeries`.
- `<we-sheet>` **dropdown lists** (Excel's data validation list): right-click → *Dropdown list…*
  gives the selected cells a list of choices (`WeSheetCell.l`). The active cell shows an arrow
  (or Alt+↓) to pick one; a typed value that is not a choice is refused with a notice. Kept by
  copy, fill, sort and saved layouts. `weSheetCleanList` util; icon `chevronDown`; locale keys
  `sheetList`, `sheetListHint`, `sheetListRemove`, `sheetListInvalid`, `sheetListOpen`.
- Studio: the Budget sheet has an *Approval* column with a dropdown list.

## 0.16.0 — 2026-10-20

Icon sets and a tidier sheet toolbar. A minor release.

### Added

- Conditional formatting **icon sets** (`type: 'iconSet'`, `icons: 'arrows' | 'dots'`, `reverse`):
  an arrow or traffic light before the value by its third of the column's range — in the Format
  panel, in rules from code and in macros (`ICONSET [Column] ARROWS | DOTS [REVERSE]`). Drawn as a
  CSS mask coloured from the palette, so it follows the theme. Locale keys `formatTypeIconSet`,
  `formatIconSetLabels`, `formatIconSetReverse`.

### Changed

- `<we-sheet>`: header row, zebra rows, freeze first column, add row and add column moved from the
  toolbar into a **Table options** menu, so the toolbar fits on one line. Locale key `sheetOptions`.
- `WeGridSheetEvaluator` reads text as a number in decimal notation only (`"0x10"`, `"0b11"`,
  `"Infinity"` stay text), and takes `parseNumbers: false` for inputs that are typed already.
- Macro numbers are the numbers the grid shows: `FILTER [Pct] > 25` on a percent column is 25 %,
  not 2500 %; the recorder writes them the same way. `weGridDiffViews` takes an optional `scaleOf`.

### Fixed

- `<we-sheet>`: sorting moves each formula's relative references with its row, as Excel does
  (`=A2*10` sorted to row 1 reads `=A1*10`, not another row's value).
- `<we-sheet>`: text stays text — `'007` and anything typed into a Text-formatted cell are no longer
  read back as numbers.
- `<we-workbook>`: inserting or deleting rows or columns moves the other sheets' references to that
  sheet (`=Sales!B1` becomes `=Sales!B2`); quoted references (`'Q 1'!A5`) to another sheet are no
  longer moved when this sheet changes. New `weSheetMoveSheetReferences` and `(structureChange)`.
- `<we-sheet>`: cut + paste keeps the cells' references as they were (copy + paste still shifts
  them); a whole-column reference (`=SUM(A:A)`) shifts when copied sideways; the chart range
  follows inserted and deleted rows; a whole-column selection sorts the used rows.
- `<we-sheet>`: importing a file larger than a sheet keeps what fits and says so, instead of
  growing past the limits; inserting rows or columns on a full sheet is refused with a notice
  instead of dropping the last ones. Locale keys `sheetImportTruncated`, `sheetFull`.
- Formulas: `MIN`/`MAX`/`VLOOKUP` over very large ranges no longer overflow the stack;
  `SUM`/`AVERAGE`/`MIN`/`MAX` skip text in a cell reference (`=SUM(A1,A2)` with a label in A1),
  as Excel does; `TEXT(1.005,"0.00")` rounds like `ROUND` (`1.01`).
- Macros: `FILTER [Active] = TRUE` on a boolean column filters instead of doing nothing; the
  recorder writes a one-sided range as `>` / `<` rather than an unreadable `BETWEEN 5 AND undefined`.
- Protocol layout store: long layout keys that share their first 49 bytes no longer map to the
  same URL (the hex form keeps 32 bytes plus a hash of the whole key). Keys up to 49 bytes keep
  their old URL.
- `<we-pivot>`: dates group by the local day (`2024-01-15`, not the UTC instant), invalid dates
  count as blank instead of failing the pivot.
- `<we-workbook>`: arrow keys between tabs move focus with the selection again.

## 0.15.0 — 2026-10-20

References between sheets. A minor release.

### Added

- Formulas read other sheets of a `<we-workbook>`: `=Sales!B2`, `=SUM(Sales!B2:B13)`,
  `='Q1 sales'!A1`. Renaming a sheet rewrites the formulas that point at it; deleting it shows
  `#REF!`. Inserting rows or columns in one sheet leaves references to other sheets alone.
- `<we-sheet>` `resolveSheet` input — the other sheets a lone sheet's formulas may read.
- Formula engine: `WeGridFormulaScope.sheetCell` / `sheetRange`, `WeGridSheetEvaluator`'s
  `sheet` option and `rangeValues()`; `weSheetNameRef`, `weSheetRenameReferences`.

## 0.14.0 — 2026-10-20

Workbooks, find and replace, three more languages. A minor release — new components and exports.

### Added

- `<we-workbook>` (`WeWorkbookComponent`) — several sheets behind tabs, like Excel: add, rename
  (double-click or F2), duplicate, delete and reorder (Ctrl+←/→) sheets, all saved together under
  one `workbookKey` through `WE_SHEET_STORE`; `WeWorkbookData`, `weWorkbookSanitize`. See
  docs/sheet.md.
- `<we-sheet>`: **find and replace** — Ctrl+F finds text in what the cells show and in formulas,
  Enter / Shift+Enter walk the matches, "Match case"; Ctrl+H replaces one match or all, undoably.
- `<we-sheet>`: Decrease / Increase **decimal places** for the selection (`WeSheetCell.d`), also
  applied to currency and percent formats.
- German, French and Spanish UI translations: `weGridLocaleDe`, `weGridLocaleFr`,
  `weGridLocaleEs`.
- Locale keys `sheetFind` … `sheetReplaced` and `workbookLabel` … `workbookDelete`.

### Fixed

- `<we-sheet>`: opening the cell editor no longer scrolls the page.

## 0.13.0 — 2026-10-20

Search and decimal places. A minor release — opt-in; with the new input off the markup is that of
0.12.

### Added

- Grid `search` (and `searchDebounceMs`, `(searchChange)`, `setSearch()`, `clearSearch()`) — a
  search box in the toolbar that keeps the rows containing every typed word in any visible column,
  as shown on screen (formatted numbers, dates, formula results). On a server-side grid with server
  filtering, or with `(searchChange)` bound, the text goes to you instead.
- Format panel: **decimal places** for number and percent columns (fewer / more / automatic),
  saved with the layout (`WeGridColumnLayout.format`) and in views.
- Locale keys `searchPlaceholder`, `searchClear`, `formatNumber`, `formatDecimals`,
  `formatDecimalsMore`, `formatDecimalsFewer`, `formatDecimalsAuto`.

## 0.12.1 — 2026-10-20

### Fixed

- `<we-sheet>`: moving the selection scrolled the whole page along with the sheet — only the
  sheet's own scrolling area moves now.

## 0.12.0 — 2026-10-20

Charts. A minor release — new component and exports.

### Added

- `<we-chart>` (`WeChartComponent`) — column, bar, line, area, pie and donut charts in plain SVG:
  stacking, a legend for two or more series, hover tooltips with every value of a category, a
  crosshair on line and area charts, round axis numbers in the locale's compact notation, and a
  **Show as table** view. See docs/charts.md.
- CSS `--we-grid-chart-1` … `--we-grid-chart-8` in both themes — a fixed series order checked for
  colour-vision deficiencies on the light and dark surfaces; more than eight series fold into
  "Other".
- `<we-pivot>`: chart buttons (`chart` input, `chartChange` output) — the pivot as a chart above
  the table.
- `<we-sheet>`: a chart of the selection, saved with the sheet (`WeSheetData.chart`), live as cells
  change, with its type switchable from the bar above it.
- Grid: **Ctrl+C copies** the selected rows — with a header line — or the active cell, as cells
  Excel and Google Sheets paste straight into columns (`copyText()` returns the same text). Only
  when the grid was the last thing pressed and no text is selected, so ordinary copying is
  unaffected.
- `weChartFromRows`, `weChartTicks`, `weChartFold`, `weChartArc`, `weChartBarPath`,
  `weChartColor`; locale keys `chartLabel` … `chartRemove`.

## 0.11.0 — 2026-10-20

Data sources, pivot tables and a fuller spreadsheet. A minor release — new components and exports;
the grid itself changes only in that a new `gridKey` now loads that key's layout.

### Added

- `WeGridProtocolClient` — a small fetch-based client for the we-report data protocol 1.1, which
  sample backends implement in .NET, Spring Boot, Node.js, Python, Go and PHP. Nothing calls it
  unless you create it. See docs/data-sources.md.
- `WeGridProtocolDataSource` — a database table as a server-side grid: `load({ page, pageSize,
  sort, filters })` returns the page and the total; `checklistValues` feeds the checklist header
  filter with the column's distinct values from the whole table.
- `WeGridProtocolLayoutStore` and `WeSheetProtocolStore` — keep grid layouts, saved views, user
  formatting, formula columns, macros and sheets on the backend (`/v1/layouts`), per user with a
  key prefix.
- `weGridProtocolWhere(filters)`, `weGridColumnsFromTable(table)`, `WeGridProtocolError`.
- we-grid Studio: a **Your database** tab that connects to a backend on your machine.
- `<we-sheet>`: a right-click menu (insert rows above/below, insert columns left/right, delete rows
  and columns — every formula's references move, shrink or become `#REF!` as in Excel — clear
  contents or formatting, AutoSum, sort), **Σ AutoSum** (Alt+=), **open an Excel or CSV file**,
  **freeze the first column**, a sticky header row, and **function suggestions** with argument
  hints while a formula is typed (English and Turkish names; arrows, Tab/Enter, Escape).
- `<we-pivot>` (`WePivotComponent`) — a pivot table: Rows, Columns and Values (sum, count, average,
  min, max) picked from chips, the result in a we-grid with subtotals per outer row group, a total
  per value, a grand total, sorting, formatting and export; formula fields are evaluated per row.
  `wePivot()` builds the same table without the component. See docs/pivot.md.
- `weSheetInsert`, `weSheetMoveReferences`, `weSheetAutoSum`; `WE_GRID_FORMULA_ALIASES`,
  `WE_GRID_FORMULA_SIGNATURES`; locale keys `sheetInsertRowAbove` … `sheetSuggestions` and
  `pivotLabel` … `pivotSwap`.

### Changed

- Changing a grid's `gridKey` after it was created loads that key's saved layout, formatting,
  formula columns, macros and views, instead of carrying the previous key's on screen.

## 0.10.0 — 2026-10-20

Macros. A minor release — opt-in; with the new inputs at their defaults the markup is that of 0.9.0.

### Added

- Grid `macros`, `allowMacros`, `macroCommands` and `(macroRun)` — named scripts of grid steps run
  from a **Macros** toolbar panel or pinned toolbar buttons: sort, filter, group, show/hide columns,
  density, zebra rows, highlight rules, data bars and colour scales, `SET [Column] = formula WHERE …`,
  saved views, export, messages and your own TypeScript commands (`RUN name`). Scripts are parsed,
  never evaluated. See docs/macros.md.
- A macro recorder: **Record**, use the grid, **Stop** — the steps are written for you.
- A macro editor with live line-by-line checking, a clickable cheat sheet and a test run.
- `runMacro()`, `runScript()`, `startRecording()`, `stopRecording()`, `openMacroDialog()`.
- User macros are saved with the layout (`WeGridLayout.macros`) and survive `layoutVersion` bumps.
- `weGridParseMacro`, `weGridMacroScript`, `weGridDiffViews`, `weGridSanitizeMacros`;
  `WeGridMacro`, `WeGridMacroStep`, `WeGridMacroCommand`, `WeGridMacroError`.
- Locale keys for the macros panel and editor, in English and Turkish.
- we-grid Studio, the live demo: <https://emrecirik.github.io/we-grid/studio/>.

## 0.9.0 — 2026-10-19

Spreadsheet features: formatting the user controls, Excel formula columns and a spreadsheet
component. A minor release —
every new feature is opt-in; with the new inputs at their defaults the markup and styles are those of
0.8.0.

### Added

- Grid `formatting` — **Format…** in the column menu opens a panel with the column's cell style
  (bold, italic, underline, strikethrough, a text colour and a fill from a nine-colour palette) and
  its conditional formatting rules: highlight cells (comparisons, between, text, empty, top/bottom
  n, above/below average, duplicate/unique, formula), colour scales and data bars, for the cell or
  the whole row, in priority order. Every change applies at once. See docs/formatting.md.
- Grid `striped` — zebra rows; with `formatting` on the user switches them from the menu.
- Grid `formatRules` (`WeGridFormatRule`) and column `cellStyle` (`WeGridCellStyle`) — formatting
  from code; the user's own choices are saved and win.
- Column `formula` — a computed, read-only column written as an Excel formula
  (`=[Price] * [Quantity]`); it sorts, filters, groups, sums and exports by its result, errors show
  their Excel code. See docs/formulas.md.
- Grid `allowFormulaColumns` — **Add formula column…** in the column menu: a dialog with column and
  function inserts, a syntax check and a live preview; the user's columns (`fx:` fields) can be
  edited and deleted.
- A formula engine with no dependency and no `eval`: 40-odd functions with English and Turkish
  Excel names, `,` or `;` separators, Excel error values, `#CIRC!` for loops, and a spreadsheet
  evaluator (`WeGridSheetEvaluator`, A1 references and ranges). Exported:
  `weGridCompileFormula`, `weGridTryCompileFormula` and friends.
- Formatting and formula columns are saved in the layout (`striped`, `formatRules`,
  `formulaColumns`, column `style`) and in saved views; stored and shared values are sanitised —
  colours are palette names, never CSS.
- `styles/we-grid-theme-apple.scss` — an optional Apple Human Interface Guidelines theme (the
  we-report look), shipped in the package next to the default theme.
- CSS `--we-grid-stripe-bg` and `--we-grid-format-<colour>-fg` / `-bg` for the nine palette colours.
- `<we-sheet>` (`WeSheetComponent`) — a spreadsheet: A1 cells with values and formulas, a formula
  bar and name box, range selection, Excel-compatible copy and paste (relative references shift),
  undo/redo, palette styles, alignment, number formats, sorting, fill down, header and zebra rows,
  a status bar with sum/average/count of the selection, Excel/CSV export, and persistence through
  `WE_SHEET_STORE` (localStorage by default) or `[data]`/`(dataChange)`. See docs/sheet.md.
- Locale keys for the Format panel, the formula dialog and the sheet, in English and Turkish.

### Changed

- Client-side sorting, filtering, grouping and summaries read a column through the grid's cell
  value instead of the raw field, so formula columns take part. For ordinary columns the value is
  the same and nothing changes.

## 0.8.0 — 2026-10-03

Four opt-in pieces for screens that bring their own chrome around the grid — a minor release: nothing
existing changes meaning. With the new inputs at their defaults the markup and styles are those of
0.7.0.

### Added

- Grid `toolbar: 'auto' | 'none'` — `'none'` leaves the toolbar out of the DOM; the features behind
  its buttons keep working from code, and dev mode warns once that they have no button.
- `openColumnsMenu(anchor?)` — the columns menu anchored to any element (else the Columns button,
  else the grid's corner), focus back to the anchor on close; one grid menu open on the page at a
  time. `openColumnsMenuFromToolbar()` stays and calls it. `toggleFilterRow(open?)`.
- Grid `headerMenuButton: 'always' | 'hover'` — the header ⚙ button shows on hover / focus only,
  keeping its place and its keyboard reach; always shown where the device can't hover. CSS
  `--we-grid-th-menu-btn-idle-opacity` / `--we-grid-th-menu-btn-hover-opacity`.
- Grid `treeRetainState` and `treeStateRetainLimit` — a tree row that leaves `data` keeps its open
  state for when it comes back. `clearTreeState()`; a `gridKey` change clears the tree state.
- `weGridEmpty` template (`WeGridEmptyDirective`, `WeGridEmptyContext`) — your own empty state, in a
  `role="status"` wrapper, with the grid's `hasActiveFilters`, `clearAllFilters()` and `message`.

### Changed

- `collapseAllTree()` closes the rows in `data` only, instead of clearing the whole open set — the
  same result unless `treeRetainState` remembers rows outside it.

## 0.7.0 — 2026-10-03

Tree rows, multi-level grouping with group summaries, full-width sticky detail rows, interactive
cell templates that keep their clicks, and column locks, header hints, bounded height and keyboard
column handling. Everything new is opt-in: with the new inputs at their defaults the grid renders
the same markup as 0.6.0 — guarded by DOM snapshot tests recorded from 0.6.0 — apart from the two
entries under Changed.

### Added

#### Interactive cell templates
- Column `stopRowEvents: boolean | ('click' | 'dblclick' | 'contextmenu')[]` — the general form of
  `stopRowClick` (which keeps meaning `'click'` only; given together, the union applies).
- Column `allowOverflow` — the cell stops clipping its content.
- Grid `ignoreInteractiveTargets` — a click, double click or right click that starts on a control
  inside a row (`WE_GRID_INTERACTIVE_SELECTOR`, `data-we-grid-ignore`; `data-we-grid-allow` opts
  back in) reaches neither `(rowClick)` / `(rowDblClick)` nor the grid's cell menu, and the browser's
  own menu keeps working. Exported helper `weGridIsInteractiveTarget(event, boundary?)`.
- Grid `rowStateVersion` and `refreshRows()` — re-evaluate `rowClass` and cell templates for state
  kept outside the grid, without rebuilding the templates (focus and caret survive).
- CSS `--we-grid-row-bg` and `--we-grid-row-accent`, set from a `rowClass` — the row's colour reaches
  pinned and sticky cells, and a 3px stripe marks its first cell. The library defines no value for
  either, so rows look the same until a consumer sets them.
- Guide: docs/cell-templates.md.

#### Header hints, column locks, bounded height, footer, keyboard
- Column `headerHint` — an ⓘ icon with its hint on hover and keyboard focus, in an overlay that cell
  clipping can't cut; replaces the native `headerTooltip` title when both are set. Column
  `headerTemplate` and the new `weGridHeader` directive (`WeGridHeaderDirective`,
  `WeGridHeaderContext`) for custom header content.
- Column `lockPinned`, `lockOrder` and the shorthand `fixed` (all four locks; explicit sub-flags
  win). Locked columns lose the matching menu items and their drag handle, nothing can be dragged or
  moved past a `lockOrder` column, and a saved layout's pin / position is ignored for them.
- Grid `maxHeight` / `minHeight` — the grid scrolls inside itself with the header and filter row
  stuck to the top and the summary row to the bottom.
- Grid `footer: 'full' | 'count' | 'none'`.
- Keyboard: Alt+←/→ on a header moves the column within its pin group (Alt+Shift to the group's
  edge), announced through a polite live region and saved like a drag; the resize handle is
  focusable (`role="separator"`) — arrows ±8px, Shift ±32px, Home = `minWidth`, Enter fits, Esc
  returns. Column menu items Move left / Move right.
- docs/api.md: how a saved layout from another source is merged, and when to bump `layoutVersion`.

#### Tree rows
- Grid `treeChildren`, `treeColumn`, `treeToggle`, `treeIndentPx`, `treeDefaultExpanded`,
  `treeSummaryLevel`, output `(treeExpandChange)`; methods `toggleTreeNode`, `isTreeExpanded`,
  `expandAllTree`, `collapseAllTree`, `treeAllExpanded`, `scrollToRow`.
- Column `childField` and `treeValue` — how child rows read a column; the value is used for display,
  sorting, filtering, summaries and exports alike. `WeGridCellContext.tree` and a third `tree`
  argument for `rowClass` (two-argument functions keep working).
- Sibling-only stable sorting, filters that keep the path to a match open, open state kept across
  new `data` arrays, depth-first exports with indentation, `role="treegrid"` semantics. Rendering
  500 roots with 2000 open children takes about as long as 2500 flat rows.
- Guide: docs/tree.md.

#### Row detail
- Grid `detailTrigger: 'column' | 'none'`, `detailSticky`, `detailMaxWidth`, `canExpandRow`,
  `detailMount: 'once' | 'whileOpen'`, output `(detailToggle)`; methods `toggleRowDetail`,
  `openRowDetail`, `closeRowDetail`, `isRowDetailOpen`, `closeAllDetails`, `detailId`.
- `WeGridRowDetailContext` gains `close()` and, in tree mode, `tree`. In a tree the detail comes
  between a row and its children.
- A sticky detail stays at the scroll area's edge on horizontal scroll and never widens the table;
  one `ResizeObserver` per grid. As soon as a new detail option is used the content is wrapped in a
  labelled `role="region"` the arrow points at with `aria-controls`.
- Guide: docs/row-detail.md.

#### Multi-level grouping and group summaries
- Group by several fields: menu items Add to grouping / Remove from grouping, a chip per level,
  grid `groupBy`, output `(groupFieldsChange)`, methods `setGrouping`, `addGroupField`,
  `removeGroupField`, `expandAllGroups`, `collapseAllGroups` (also in the grid menu). `groupField`
  and `(groupChange)` keep describing the outermost level.
- Group summaries: column `groupSummary`, grid `groupAutoSummary` (every numeric column adds up) and
  `groupSummaryPosition: 'header' | 'footer' | 'both'` — the footer puts each value under its column.
  Saved views store every level (`WeGridSavedView.groupFields`).
- Guide: docs/grouping.md.

#### Other
- `applyWeGridFilters`, `computeWeGridSummary` and `buildWeGridSummaryText` take an optional
  `valueOf(row, field)` reader (the tree uses it); without it they behave as before.
- Theme variables `--we-grid-group-nested-bg`, `--we-grid-detail-padding`,
  `--we-grid-detail-inset-left`; icon `info`; locale keys listed in docs/localization.md.

### Changed
- The column resize handle is keyboard operable and therefore carries `role="separator"`,
  `aria-orientation`, `tabindex="0"` and an `aria-label` on every grid — one extra tab stop per
  header.
- The column menu shows Move left / Move right on every column that isn't `lockOrder`.

### Fixed
- A header without `headerTooltip`, a summary cell without a summary and a templated or wrapped
  cell no longer carry `title="null"` — browsers showed a "null" tooltip on them.

### Notes on the requested signatures
- `WeGridRowDetailContext.tree` is optional (it only exists in tree mode); `close` is always present.
- `WeGridGroupSection` gained optional fields (`field`, `level`, `path`, `children`) rather than a
  new type, so existing code reading `groupedSections` keeps working; `rows` of an outer section
  holds every row of its sub-groups.
- The tree's "N rows shown" announcement needed a key of its own: `treeRowsShown(count)`.

## 0.6.0 — 2026-10-03

Best-fit columns on by default, a record form next to in-place editing, pasting ranges straight
from a spreadsheet, and saved, shareable views. A minor release: everything new is opt-in except
the automatic column fit, which changes how columns without an explicit width open, and paste on
`editable` grids — see Changed.

### Added

- **Best fit, on by default.** New grid input `autoFitColumns` (default `true`): every column with no
  explicit width — neither `width` on its definition nor one in the user's saved layout — is fitted
  to its content once, when the first rows arrive. Paging doesn't refit, so the columns don't jump.
  The automatic fit stops at 400px unless the column declares `maxWidth`, skips columns rendered
  through a cell template, and isn't saved as a layout change.
- Header menu entry **Fit all columns to content** (`autofitAllColumns` locale key) — fits every
  visible, non-templated column, explicit widths included, and saves the result like any resize.
- Double-clicking a column's resize border fits that column.
- **Record form.** New input `editMode: 'row' | 'form'`. In `'form'` the pencil and "Add row" open a
  modal form with one labelled field per editable column — hidden columns included — reusing the
  inline editors. `(rowCreate)` / `(rowUpdate)`, `done` and `required` validation are unchanged.
  The form is `WeGridEditFormComponent`, exported.
- **Paste from a spreadsheet.** On an `editable` grid, click a cell and press Ctrl+V with a range
  copied from Excel, LibreOffice or Google Sheets. Cells are converted to the column types the same
  way a file import converts them, a `select` column also matches option labels, read-only columns
  are left alone, invalid cells are skipped and reported, and rows past the end become new rows when
  `allowAdd` is on. The whole paste is one `(rowsPaste)` event (`updates`, `created`, `errors`,
  `done`); unbound, the values are written onto the loaded rows. New input `allowPaste` (default
  `true`) switches it off. New utilities `weGridParseClipboardTable` and `weGridCoerceImportValue`.
- **Saved views.** New input `savedViews` adds a Views toolbar button: save the current columns,
  filters, sort and grouping under a name, switch between views, and copy a link that opens the
  page in a view (`we-grid-view-<gridKey>` query parameter). Views are stored through the layout
  store under `<gridKey>::views`, so "Reset layout" keeps them. New output `(viewShare)`, models
  `WeGridSavedView` / `WeGridViewShareEvent` and utilities `weGridEncodeView` / `weGridDecodeView` /
  `weGridSanitizeView` / `weGridViewParamName`.
- Theme variables `--we-grid-on-accent-color` and `--we-grid-dialog-backdrop`; icons `bookmark` and
  `link`; locale keys for the form, paste and views (see docs/localization.md).

### Changed

- A column without an explicit width no longer opens at a flat 150px when rows are present. Set
  `[autoFitColumns]="false"` to keep the old widths.
- A saved layout no longer stores the width of a column that hasn't been fitted or resized yet.
- On an `editable` grid, clicking a cell now marks it as the paste target (an accent outline).

## 0.5.0 — 2026-09-23

Column types for what a backend actually stores — money in kuruş/cents, percentages, whole numbers,
times of day, links — a per-column formatter, and the Excel/DevExpress-style checklist header filter
switched on for every column by default. The default switch is a visible behaviour change; read the
upgrade notes before upgrading.

### Added

#### Money stored in kuruş / cents (`minorUnits`)

- New column option `minorUnits: true` for `type: 'currency'`: the row holds the amount in the
  currency's minor unit (`12345`) and the cell shows `₺123,45`. The divisor comes from the currency
  through `Intl` — 100 for TRY/USD/EUR, 1 for JPY, 1000 for KWD.
- Everything the user sees or types is in major units: cells, summary text, chips, checklist
  entries, the filter row, the filter popover, the inline editor, CSV/PDF export, and Excel export
  (written as the number `123.45`). CSV/Excel import turns `123,45` back into `12345`.
- Everything that leaves the grid stays in minor units: sorting, the summary arithmetic,
  `(filterChange)` values and `(rowCreate)`/`(rowUpdate)` rows — a user's "Price > 500" reaches the
  backend as `{ operator: 'gt', value: 50000 }`.

#### New column types

- `'integer'` — no fraction digits; the editor steps by 1 and rounds; import rounds.
- `'percent'` — stores a fraction, shows `25%`; the filter and the editor take `25` and store `0.25`;
  Excel export keeps the fraction with Excel's `0.00%` format; import reads `25%` as `0.25`.
- `'time'` — a time of day (`'14:30'`, `'14:30:15'`) or a `Date`, shown in the locale's clock
  (`02:30 PM` / `14:30`); a time of day is never shifted into `intlTimeZone`. `format: 'HH:mm:ss'`
  shows seconds. New `'time'` editor (`<input type="time">`) keeps a string a string and changes only
  the clock of a `Date`.
- `'email'`, `'url'`, `'phone'` — rendered as `mailto:`, web (new tab, `rel="noopener noreferrer"`,
  `https://` added when no http(s) scheme is present — a `javascript:` value never becomes a live
  link) and `tel:` links. Clicking one doesn't fire `(rowClick)`. New editors `'email'`, `'url'`,
  `'tel'` render the matching input type. Link colour: new theme variable `--we-grid-link-color`.
- Every numeric type filters with = > < between and offers sum/avg/min/max; `time` and the link
  types filter as text. `WeGridValueKind` / `weGridValueKind(type)` expose that grouping.

#### `formatter`

- New column option `formatter: (value, row) => string` replaces the built-in text wherever a value
  is shown as text — the cell and its tooltip, the summary row, group headers, checklist entries,
  filter chips, CSV and PDF export. It changes presentation only: sorting, filtering, the summary's
  arithmetic and Excel's numeric cells use the raw value. `row` is `null` where no single row exists.
  It is also called for empty values, so it can print a placeholder.

#### Checklist header filter on by default

- New grid input `headerFilterMode: 'checklist' | 'operator'`, default `'checklist'`. A column that
  doesn't declare its own `headerFilterMode` follows it — except `type: 'custom'`, which stays on
  `'operator'`. Changing the input at runtime rebuilds the columns.

#### Utilities

- `formatWeGridColumnValue(value, col, options?, row?)`, `weGridInputScale(col, currency?)`,
  `weGridToInputNumber`, `weGridFromInputNumber`, `weGridCurrencyFractionDigits`,
  `weGridResolveCurrency`, `weGridLinkHref`, `isWeGridLinkType`; `formatWeGridValue` accepts a
  `minorUnits` option; `mergeGridLayout` takes an optional fourth argument, the default header filter
  mode; `WeGridExportColumn.numberScale` and `WeGridImportColumn.minorUnitFactor` (both optional).

### Upgrade notes

- **Every filterable column now shows a funnel that opens the checklist**, even with `filterRow`
  off, and a grid with the filter row shows checklist buttons instead of operator inputs for those
  columns. To keep 0.4.0's behaviour, add one attribute: `<we-grid headerFilterMode="operator" …>`.
  To mix, keep the default and set `headerFilterMode: 'operator'` on the columns where free text or
  a range reads better (names, amounts, dates).
- **On a server-filtered grid without a `checklistValuesProvider`**, the new default checklists list
  only the loaded page (and say so). Bind a provider — see docs/server-side.md — or switch those
  columns to `'operator'`.
- `WeGridColumnType` and `WeGridEditorType` gained members. Code that `switch`es over them
  exhaustively needs the new cases.
- A number/integer/percent/currency cell whose value doesn't parse as a number now shows the raw
  value instead of `NaN`.

### Documentation

- New docs/column-types.md: every type, `format` per type, kuruş/cents, percentages, `formatter` vs
  `displayValue` vs a cell template, links.
- docs/server-side.md opens with an end-to-end walkthrough of filtering 3,000 products when 20 are
  loaded — component, request body, every operator's SQL meaning, EF Core and SQL backends, and a
  table of "only this page is searched" causes. README, README.tr, the npm README, docs/usage.html,
  getting-started, api, row-editing, export-import and theming are updated to match.

### Samples

- `retail-market` filters the whole product table on the server with `filterMode="server"`, feeds
  its Category/Supplier/Location checklists from a `checklistValuesProvider`, and says so above the
  grid; stock columns are `integer`.
- `banking`'s loan portfolio receives TRY amounts in kuruş and rates as fractions, shown through
  `minorUnits` and `percent`.
- `ecommerce-dashboard` keeps the default checklist on its closed-set columns (all fed from the
  whole dataset) and opts its free-text, date and amount columns into `'operator'`.
- The playground gained a checklist-by-default section and a column-types section whose log shows
  the kuruş values a backend would receive.
- Test suite grew from 243 to 282 specs.

## 0.4.0 — 2026-09-11

Locale-aware formatting and comparison, checklist values from the whole dataset, per-column
operator restrictions — and four fixes where what a server-side screen saw and what the grid emitted
or saved could drift apart. The "Added" part is additive; the upgrade notes and fixes below are not,
so read them before upgrading.

### Added

Nothing in this section changes the meaning of an existing input, output, model field or exported
signature: an English grid renders exactly what it rendered on 0.3.0.

#### Locale-aware formatting, comparison and sorting

- `WeGridLocale` gained `intlLocale` (a BCP 47 tag) and the optional `intlCurrency` and
  `intlTimeZone`. Every rendering of a cell value — cells, group headers, checklist labels, filter
  chips, summary numbers, exports — formats through them instead of a hard-coded `en-US`; the text
  filter and the checklist's search box lowercase with `toLocaleLowerCase(intlLocale)`; group headers
  and checklist values sort with `localeCompare(…, intlLocale)`.
- `summaryGrand` / `summaryPage` build the summary row's "Grand …" / "Page …" labels. They are
  functions rather than prefixes because Turkish inflects the word: "Genel toplam", "Sayfa toplamı",
  "Sayfa ortalaması".
- `formatWeGridValue` accepts `currency` and `timeZone` options; `applyWeGridFilters` accepts an
  optional `locale`.

#### Checklist values from the whole dataset

- New `checklistValuesProvider` input. On a grid that filters on the server, a checklist column asks
  it for its values — the whole dataset, narrowed by every **other** active filter — instead of
  listing the loaded page. The popover's search box goes to the provider too, debounced by the new
  `checklistSearchDebounceMs` (300ms); each new term cancels the request before it.
- Requests are capped by `checklistValuesLimit` (grid input, default 200, overridable per column);
  a `hasMore` answer shows "Showing the first N values". A failed request shows an error line and a
  Retry button instead of an empty list. Ticked values the provider no longer returns stay listed
  and ticked.
- New column options `headerFilterSource: 'loaded' | 'provider'` (keep one column on the loaded rows)
  and `checklistValueLabel(value)` (label a value with no row to run `displayValue` against).
- New models `WeGridChecklistValuesProvider`, `WeGridChecklistValuesRequest`,
  `WeGridChecklistValuesResult`, `WeGridChecklistValue` and `WeGridHeaderFilterSource`.
- The provider is ignored while filtering runs client-side (with a one-time dev-mode warning):
  there a value the loaded rows don't contain could never match.

#### Per-column operator restriction

- New column option `filterOperators` narrows the operators the filter row and the filter popover
  offer, in the order given, the first being the default. Operators that don't fit the column type
  are dropped; a list with nothing left falls back to the full one with a dev-mode warning.
- "Filter by this value" is hidden on a column whose list rules out the exact match it stands for.
- Both templates now render their operator lists from one source, exported as
  `weGridFilterOperatorsFor(type, filterOperators?)`, alongside `weGridQuickFilterOperator(col)` and
  `weGridFilterOperatorLabel(operator, type, locale?)`.

### Upgrade notes

- **`weGridLocaleTr` now formats Turkish.** It sets `intlLocale: 'tr-TR'` and `intlCurrency: 'TRY'`,
  so a grid using it shows `1.234,50` and `11.09.2026` — and a `type: 'currency'` column **without
  its own `format` shows ₺ instead of $.** A Turkish-language screen displaying another currency needs
  `format` on the column, or `{ ...weGridLocaleTr, intlCurrency: 'USD' }`.
- **Seven new required `WeGridLocale` keys:** `intlLocale`, `summaryGrand`, `summaryPage`,
  `checklistValuesLoading`, `checklistValuesError`, `checklistValuesTruncated`, `retry`. A hand-written
  locale that doesn't spread `weGridLocaleEn` or `weGridLocaleTr` fails to compile until they are
  added. Both shipped locales fill them in.
- **A server-filtered checklist without a provider now says so.** Its popover shows "Only this page
  is searched" and dev mode logs a one-time warning suggesting `checklistValuesProvider` (or
  `headerFilterSource: 'loaded'` to keep the page deliberately). Client-filtered grids are unchanged.

### Fix: "Reset layout" left a server-side screen querying with cleared filters

- The reset cleared every filter locally but emitted neither `(filterChange)` nor `(layoutChange)`,
  so the backend kept receiving filters the user could no longer see. When a filter was active, the
  reset now emits one empty `(filterChange)` with `resetPage: true` immediately — flushing, not
  waiting out, `filterDebounceMs`; when none was, it emits nothing. `(layoutChange)` fires with the
  default layout on every reset, still without writing the deleted layout back.
- **Behaviour change:** screens listening to `(filterChange)` / `(layoutChange)` receive an event on
  reset they never received before. It is the notification they were missing.

### Fix: "Filter by this value" on non-filterable and checklist columns

- A `filterable: false` column still offered the context-menu action and turned it into an active
  filter and chip. The item is now hidden there, and the action is ignored if it arrives anyway.
- On a checklist column the action produced `equals`/`eq` with a single string — a shape the
  server-side contract doesn't give that column, which also dropped the user's ticks the next time
  the checklist opened. It now produces `{ operator: 'in', value: [rawValue] }`, carrying the raw code
  even when the column has a `displayValue`, and the chip shows the label.

### Fix: "Filter by this value" used the UTC day for date columns

- `weGridQuickFilterValueToInputString` built its `yyyy-MM-dd` from `toISOString()`, the UTC day: a
  row stamped 00:30 in UTC+3 quick-filtered on the day before. It now uses the value's local
  calendar day, the one the date input shows and the date filter compares.

### Fix: editing a `date` column changed the stored instant

- The editor showed a string value's local day but saved the picked day as UTC midnight, so a value
  the backend stored as local midnight (`2026-09-10T21:00:00.000Z` in UTC+3) came back with a
  different timestamp even when the day was left as it was. A `date` editor on a string field now
  emits the calendar day itself, `"2026-09-11"`. `datetime` editors and `Date`-valued fields are
  unchanged — see docs/row-editing.md for why the two editors send different strings.

### Other

- No new theme variables: the checklist's notes reuse `--we-grid-muted-color` and
  `--we-grid-danger-color`.
- `ecommerce-dashboard` feeds its Status checklist from its mock backend; the playground's
  server-side demo does the same for Name (with a limit of 50, to show the truncation note) and
  Category.
- Test suite grew from 158 to 243 specs, with new spec files for the filter model, the header menu,
  the filter popover and the cell editor.

## 0.3.0 — 2026-09-11

Everything here is additive: no input, output, model field or exported signature changed meaning,
so an existing grid behaves exactly as it did on 0.2.0 without touching a line.

### Checklist header filter

- New column options `headerFilterMode: 'operator' | 'checklist'` (default `'operator'`, i.e. the
  popover that was already there) and `headerFilterSelection: 'multi' | 'single'` (checkboxes or
  radio buttons). A `'checklist'` column's funnel icon opens the distinct values of the LOADED rows
  with a search box, a select-all box, an "(Empty)" entry for blanks, and Clear / Cancel / Apply.
- The values are derived from the `data` input alone — the grid issues no request of its own to
  discover what a column can contain — but a value the user already ticked stays in the list, and
  stays ticked, after paging to rows that no longer contain it.
- Labels come from the column's `displayValue` when it has one; the payload always carries the raw
  values, so the backend receives the codes it stores.
- A checklist column shows its funnel icon without `filterRow` having to be on. Every other column
  keeps the old rule.

### The `'in'` filter operator

- New `'in'` member of `WeGridFilterOperator`, the only one whose `WeGridColumnFilterState.value`
  is an array (`unknown[]`); a `null` entry means the blank bucket. `isWeGridFilterActive`,
  `applyWeGridFilters` and `weGridFilterChipLabel` all understand it, the chip shortening a long
  selection to `Status: Preparing, Shipped (+3)`.
- Comparison goes through the new `weGridFilterValueKey(value)`, so a selection still matches after
  a round trip that turned `40` into `"40"` or rebuilt a `Date`.
- Works the same in both modes: `filterMode='client'` applies it over the loaded rows,
  `filterMode='server'` emits it through the existing `(filterChange)` — no new output.

### Server-side filtering

- New `filterDebounceMs` input (default `400`, the previous hard-coded value) for grids where every
  emit costs a query.
- `(filterChange)` now emits a `WeGridFilterChangeEvent`. It IS the `WeGridColumnFilterState[]` it
  has always been — a handler typed as the array keeps compiling — and additionally carries
  `filters` and `resetPage`. `resetPage` is true when the filter set really changed, which is the
  screen's cue to set `page = 1`; the grid deliberately never emits `(pageChange)` alongside it, so
  one user action stays one request.

### Other

- Four new locale keys for the checklist (`filterSearchPlaceholder`, `selectAll`,
  `noMatchingValues`, `cancel`), filled in both `weGridLocaleEn` and `weGridLocaleTr`. A
  hand-written `WeGridLocale` that doesn't spread one of them needs them added.
- No new theme variables — the checklist is built from the existing `--we-grid-*` values.
- `ecommerce-dashboard` uses a checklist on its Status column, and the playground's server-side
  demo now filters through the mock backend and logs the query it would have sent.
- Test suite grew from 140 to 158 specs, including a new `we-grid-filter.util.spec.ts`.

## 0.2.0 — 2026-09-08

### Angular 19 – 22 support

- `peerDependencies` now accept `^18.2.0 || ^19.0.0 || ^20.0.0 || ^21.0.0 || ^22.0.0` instead of
  Angular 18 only. The package is still built in Ivy partial-compilation mode, which newer Angular
  linkers consume, so no separate build is needed per major.
- `@angular/platform-browser` was added to `peerDependencies`. The grid has always imported
  `DomSanitizer` from it; it was simply missing from the declared peers.

### Export and import

- New `exportFormats` input adds toolbar buttons for CSV, Excel (`.xlsx`) and PDF. Off by default.
  The export covers the visible columns in their current order and the selected rows, or every
  loaded row when nothing is selected.
- CSV and XLSX are written without any runtime dependency: an `.xlsx` is assembled directly as a
  ZIP of XML parts with stored (uncompressed) entries. Numbers stay numeric and dates stay dates.
- PDF goes through the browser's print pipeline in an off-screen iframe, so the output supports the
  full Unicode range (a hand-rolled PDF writer would be stuck with the 14 standard fonts, none of
  which can encode `ş`, `ğ` or `ı`) and inherits the grid's theme via new `--we-grid-print-*`
  variables.
- New `importFormats` input adds a file picker for CSV and Excel. Header matching ignores case,
  whitespace and diacritics; cells are coerced to their column's type (numbers in either locale
  convention, ISO/day-first/Excel-serial dates, booleans in both shipped languages). The parsed
  rows are emitted through `(importData)` — the grid never writes into `data` itself.
- `exportMode` follows the same `'auto'` rule as `sortMode`/`filterMode`: on a `serverSide` grid
  with `(exportRequest)` bound, the backend produces the file for the full result set.
- Both halves are swappable through the new `WE_GRID_EXPORTER` and `WE_GRID_IMPORT_PARSER` tokens.

### Inline row editing

- New `editable`, `allowAdd`, `allowDelete`, `confirmDelete`, `showRefresh` and `newRowTemplate`
  inputs, with `(rowCreate)`, `(rowUpdate)`, `(rowDelete)` and `(refresh)` outputs.
- Each commit carries a `done(success, error?)` callback: the row stays in its saving state until
  the backend answers, and a rejected write leaves the editor open with the user's values intact.
  `rowUpdate` also reports `changes` — only the fields that actually changed.
- New column options `editable`, `editor`, `editorOptions`, `required` and `exportable`.
- A row-action column is pinned to the far right when editing or deleting is on; right-pinned data
  columns shift inward by its width.

### Other

- New locale keys for the export/import toolbar and row editing, filled in both `weGridLocaleEn`
  and `weGridLocaleTr`.
- New theme variables: `--we-grid-danger-color`, `--we-grid-editing-bg` and the five
  `--we-grid-print-*` values.
- New docs: `docs/export-import.md`, `docs/row-editing.md`, and a standalone usage page at
  `docs/usage.html` published on GitHub Pages.
- Test suite grew from 92 to 140 specs.

## 0.1.1 — 2026-09-04

- Ship the MIT license text inside the npm package. `package.json` declared `"license": "MIT"`
  but the `LICENSE` file itself was never included in the tarball, so anyone installing from
  npm got the declaration without the terms.

## 0.1.0 — Initial open-source release

- Extracted from an internal ERP project into an independent Angular CLI workspace
  (`projects/we-grid` library + `projects/playground` demo app).
- Renamed the npm package to `we-grid-angular`.
- Replaced all Remix Icon (`ri-*`) font glyphs with inline SVG via the new `WE_GRID_ICONS`
  injection token (`weGridDefaultIcons` provided out of the box).
- Extracted every hardcoded UI string into the new `WeGridLocale` interface / `WE_GRID_LOCALE`
  token, with `weGridLocaleEn` (default) and `weGridLocaleTr` (Turkish) provided.
- Replaced the host-application-specific CSS variable bridge with a standalone,
  framework-independent default theme (`styles/we-grid-theme.scss`) with light/dark support.
- Translated all internal code comments to English.
- Added `ng-packagr` as an explicit devDependency so the library can actually be packaged.
- Added three sample applications (`banking`, `retail-market`, `ecommerce-dashboard`) with seeded,
  entirely fictional datasets, plus a light/dark theme switch in `ecommerce-dashboard`.
- Documented the grid with real screenshots (`docs/images/`) and a standalone gallery page
  (`docs/gallery.html`).
- Added a GitHub Actions workflow that builds the library, runs the 92 unit tests, and builds all
  three sample applications.
