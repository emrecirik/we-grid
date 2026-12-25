---
title: Performance
---

# Performance

we-grid holds rows in one of three ways, and how far it goes depends on which:

- **`[data]="rows"`** — an array of objects, as most grids take it. Add `[virtualScroll]="true"`
  and it scrolls a few million rows smoothly; memory is what stops it.
- **`[dataSource]="store"`** with `WeGridColumnStore` — the column engine. Rows are never held as
  objects, so tens of millions fit, and sorting, filtering and search run on compact codes.
- **`[dataSource]="store"`** with `WeGridWorkerStore` — the same engine in a Web Worker: the page
  never freezes, however long a sort of fifty million rows takes.

## Measured

Production build, Chrome 157 (Playwright) on the development machine, Windows 11, eight columns
(id, customer, city, category, quantity, price, total, date), fictional rows from a fixed seed, a
fresh grid for every run. The **Performance** tab of
[we-grid Studio](https://emrecirik.github.io/we-grid/studio/#perf) repeats every run on your own
device.

Each step shows two times: **until the result is on screen · the longest the page went without
drawing a frame meanwhile**. A short second number means scrolling and typing kept working.

### One million rows, side by side with AG Grid Community

AG Grid Community 36.3 (MIT) runs on the same rows, columns and display formats, with its own
defaults otherwise — client-side row model, text column filter, quick filter for the search. It is
loaded only when that mode is picked; we-grid doesn't depend on it. A first render counts until the
rows are actually in the page, which AG Grid reaches a few frames after `createGrid`.

| One million rows | AG Grid Community | we-grid, rows as objects | we-grid, column engine | we-grid, engine in a worker |
|---|---:|---:|---:|---:|
| First render | 1,370 · 1,344 ms | 96 · 90 ms | 110 · 90 ms | 140 · **24** ms |
| Sort by Total | 5,741 · 5,724 ms | 406 · 397 ms | **63** · 55 ms | 68 · **17** ms |
| Filter City = Ankara | 2,079 · 2,068 ms | 167 · 161 ms | **46** · 39 ms | 64 · **19** ms |
| Search "selin izmir" | 1,189 · 1,181 ms, finds **0** rows | 414 · 409 ms | 123 · 116 ms | **98** · **18** ms |
| Data in memory | 336 MB JS heap | ≈ 150 MB JS heap | **14 MB** | **14 MB**, in the worker |
| Scroll FPS | 39 | 54 | 44 | 50 |

Against AG Grid the column engine renders about 12×, sorts 90×, filters 45× and searches 10×
faster; in a worker the page's longest freeze is 56× to 340× shorter. Grouping a million rows by
City with each group's total takes the engine 73 ms (row objects: 818 ms), and a City × Category
pivot of the sum of Total 94 ms (row objects: 560 ms) — the same cells either way. AG Grid Community
can't group rows or pivot at all; both are part of AG Grid Enterprise. All three we-grid modes give
the same result — the filter keeps 100,402 rows and the search 7,240 — and at two million rows AG
Grid took 2.6 s to render, 12.1 s to sort, 4.6 s to filter and 3.0 s to search; at five million,
32 s to sort with 1.6 GB of heap.

### Ten and fifty million rows: main thread or worker

| | 10M, main thread | 10M, worker | 50M, main thread | 50M, worker |
|---|---:|---:|---:|---:|
| Build the store and show it | 828 · 822 ms | 788 · **25** ms | 2,791 · 2,780 ms | 2,323 · **25** ms |
| Sort by Total | 542 · 534 ms | 523 · **29** ms | 2,484 · 2,473 ms | 2,365 · **18** ms |
| Filter City = Ankara | 230 · 223 ms | 206 · **17** ms | 993 · 985 ms | 784 · **21** ms |
| Search "selin izmir" | 447 · 441 ms | 472 · **26** ms | 1,488 · 1,483 ms | 1,601 · **20** ms |
| Group by City, with each group's Total | 373 · 367 ms | 338 · **15** ms | — | 1,375 · **17** ms |
| Pivot City × Category, sum of Total | — | 535 · **23** ms | — | 2,950 · **25** ms |
| Data in memory | 143 MB | 143 MB | 715 MB | 715 MB |
| Scroll FPS | 40 | 44 | 45 | 51 |

The work takes as long in a worker; the page just doesn't wait for it — the rows in view show
placeholders until the answer arrives. Generating the test data itself (on the page) is not part of
these numbers.

Two things the tables don't show:

- **Turkish İ.** AG Grid's quick filter upper-cases text without a locale (`toUpperCase()`), so
  "izmir" never matches "İzmir" and "istanbul" never matches "İstanbul". we-grid lowercases with the
  grid locale's rules (`tr-TR` under `weGridLocaleTr`) and drops the combining dot other locales
  leave on a lowercased "İ", so "izmir" finds "İzmir" under any locale.
- **Scrolling** is bounded by the display's refresh rate; every grid stays in the same range.

Numbers vary by device — run the tab on yours.

## The column engine

```ts
import { WeGridColumnStore } from 'we-grid-angular';

// From rows you already have — they can be dropped afterwards
store = WeGridColumnStore.fromRows(orders);

// Or straight from columns, never building row objects at all
store = WeGridColumnStore.fromColumns({
  id: idArray,                                         // Int32Array, number[] …
  city: { dictionary: ['Ankara', 'Bursa'], codes },    // already dictionary-encoded
  total: { fixed: totalInCents, scale: 100 }           // money as integers
});
```

```html
<we-grid [columns]="columns" [dataSource]="store" trackByField="id" [search]="true" />
```

Each column is stored in the smallest form its values allow, chosen on its own:

| Values | Stored as | Bytes per row |
|---|---|---:|
| A running id (`1, 2, 3 …`) | start and step | 0 |
| Strings, booleans | sorted dictionary + `Uint8`/`Uint16`/`Uint32` codes | 1–4 |
| Integers, decimals with up to four places | offset integer codes (`Uint8` … `Uint32`) | 1–4 |
| Other numbers, dates | `Float64Array` | 8 |
| Objects, mixed values | as given | — |

`store.describe()` tells how each column ended up. Work runs on those codes:

- **Filters** are decided once per distinct value and then applied as a lookup, so `City = Ankara`
  over 50 million rows tests ten strings, not fifty million.
- **Search** formats each dictionary value once; number columns are only formatted when the word
  could appear in their cell text.
- **Sorting** is a stable LSD radix sort straight over the codes — no comparisons, no copies of the
  column.
- **Grouping** is a hash aggregation over the codes: one pass counts every group and adds up its
  subtotals; the rows then come group by group, so a group is one run of offsets and the grid can
  show fifty million grouped rows window by window. More than 200,000 groups is refused.
- **Pivots** come from the same aggregation: `<we-pivot [dataSource]="store">` asks for the groups
  by the row and column fields with each value's aggregate, and builds the table from those cells.
- **Rows** become objects only for the window in view (256 at a time).

The engine follows the grid's own rules — the same filter operators and Turkish-aware lowercasing,
the same sort order with empty values first — and its tests compare it with the row-object path.

## In a Web Worker

The engine has its own entry point, `we-grid-angular/engine`, with no Angular in it — a worker
built from it is about 27 kB (9 kB gzipped). The whole worker file:

```ts
// grid.worker.ts
import { weGridServeColumnStore } from 'we-grid-angular/engine';
weGridServeColumnStore();
```

and on the page:

```ts
import { WeGridWorkerStore } from 'we-grid-angular';

const worker = new Worker(new URL('./grid.worker', import.meta.url), { type: 'module' });
store = await WeGridWorkerStore.fromColumns<Order>(worker, { id, city: { dictionary, codes }, total });
```

The Angular CLI builds the worker once `webWorkerTsConfig` is set for the app (`ng generate
web-worker` sets it up). Typed arrays handed to `fromColumns` are transferred, not copied — they are
empty on the page afterwards; `fromRows` copies the rows over once. `aggregate`, `distinct`, `set`
and `describe` return promises. Search in the worker formats cells with the column's built-in
formatting (type, `format`, `minorUnits`, the grid's locale); a column's own `formatter` function
can't cross into the worker and isn't applied there.

The engine entry point also runs in Node — the same store can answer a backend's requests.

### What a `dataSource` grid does differently

- Sorting, filters (including the checklist, which lists values from the whole store) and the
  search box go to the source. Virtual scrolling is always on.
- The footer shows the count; there is no pager.
- Grouping works when the source has `groups()` — both stores do: group headers show the source's
  counts and the columns' group summaries (`summary`, `groupSummary`, `groupAutoSummary`, weighted
  averages included); collapsing a group doesn't ask the source again. A group's label is the
  value's formatted text — a `displayValue` isn't applied.
- Trees and `scrollToRow` are not available. The summary row shows `summaryValues` — fill them from
  `store.aggregate('total', 'sum', query)`.
- "Export all" loads the whole result from the source.
- Editing: change the store with `store.set(row, field, value)`, then call the grid's
  `refreshDataSource()`.
- Search and text filters see a value the way the column formats it on its own. A `formatter` that
  reads other fields of the row, or a `displayValue`, is not applied there — the engine never builds
  the row to ask it.

A remote backend can implement the same `WeGridDataSource` interface — `load({ offset, limit,
sort, filters, search })` returning `{ rows, total }` — and the grid scrolls through any number of
rows it has.

## Wide tables: `virtualColumns`

`virtualScroll` keeps the rows in the DOM to the ones in view, but every drawn row still draws every
column — a hundred columns and thirty rows are 3,000 cells. `[virtualColumns]="true"` draws only the
unpinned columns that meet the horizontal viewport, widened by 300px on each side; the columns left
out on either side become one empty spacer cell per row, as wide as they are together, so the
scrollbar and every column's position stay exact. Pinned columns are always drawn.

```html
<we-grid [columns]="columns" [data]="rows" [virtualScroll]="true" [virtualColumns]="true" />
```

The first render of thirty rows × one hundred columns of 100px in a 600px-wide grid (Karma, headless
Chrome 158 on the development machine, render plus layout, median of five): **516 ms** with every
column drawn, **76 ms** with `virtualColumns`, which draws 12 cells a row instead of 100. The
times vary with the machine's load (other runs: 822 ms against 95 ms); the ratio stays at 7–9×. Use it when a grid has many more columns than fit on screen; with a
dozen columns it saves nothing.

The window moves as the grid scrolls sideways and only re-renders when a column enters or leaves it.
Header bands are cut at the window's edges. Copy, export, search and the cell range work on the
data, not the DOM; the arrow keys scroll a range onto a column that isn't drawn. "Fit to content"
measures the text from the data; a column that isn't drawn borrows another header's buttons for the
width they take, as a hidden column does.

## Sheets and pivots

`<we-sheet>` (and `<we-workbook>`, which hands them on) takes the same two switches:
`[virtualScroll]="true"` draws only the rows near the view, `[virtualColumns]="true"` only the
columns, 300px beyond it on each side. A spacer row above and below and a spacer cell on each side
stand in for the rest, at the sizes the sheet gives them — custom row heights and column widths
included; rows of the standard height are measured once. Frozen rows and columns and the header row
are always drawn and stay stuck; a merge that reaches into the view is drawn whole, its first row and
column included — but only in the rows it spans: a title merged across row 1 doesn't hold every column
in row 500. The arrow keys, Ctrl+arrows, find and typing scroll a far cell into view and draw it before
it becomes active, and a cell being edited stays drawn while the sheet scrolls away from it; copy, paste, fill, sort and find work on the content, not on what is drawn.

A read-only sheet of 1000 rows × 70 columns (Karma, headless Chrome 158 on the development
machine): the first render took **7.7 s** without the switches and **0.24 s** with them. Building the
cells' text also got faster for every sheet — one cached `Intl` formatter per format instead of one
per cell (2.5 s → 0.4 s for those 70,000 cells).

`<we-pivot>` hands both switches to its result grid; grouped result rows (outer row fields) scroll
virtually like any grouped grid.

## Limits today

- Under virtual scrolling, rows not drawn yet count at the height of the first rows measured (or
  `rowHeight`); with rows of very different heights the scrollbar is approximate until they have
  been drawn once. Drawn rows and open details are laid out at their measured height (0.65.0), so
  the content itself never jumps. A `dataSource` of more than 4 million items lays every item out
  at that height.
- Under `virtualColumns` a header cell is sized border included (`box-sizing: border-box`), so
  columns are 1px narrower inside than without it.
- Under `virtualColumns`, tabbing through headers or cells relies on the browser's scroll event to
  extend the column window; a fast key repeat can reach the window's edge before it catches up.
- In a sheet with `virtualScroll`, rows not drawn since the content last changed count at the
  measured standard height, or at their own height; a wrapped row that has not been drawn yet makes
  the scrollbar a little short until it is.
- A search on a number column checks the characters of its first 256 cells before formatting every
  row; a formatter whose output characters change with the value beyond those could be missed.
