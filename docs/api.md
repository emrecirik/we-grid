# API reference

## `<we-grid>` (`WeGridComponent<T>`)

### Inputs

| Input | Type | Default | Description |
|---|---|---|---|
| `gridKey` | `string` (required) | — | Storage key for the user's saved layout. Must be unique per grid instance. |
| `columns` | `WeGridColumnDef<T>[]` (required) | — | Column definitions. |
| `data` | `T[]` | `[]` | Rows to display (the currently loaded page, if server-side). |
| `loading` | `boolean` | `false` | Shows skeleton rows only when `data` is also empty. |
| `trackByField` | `keyof T` | — | Field used as the row identity key (selection, expansion, `trackBy`). |
| `totalCount` | `number` | `0` | Total record count on the server (used for pagination math when `serverSide`). |
| `page` | `number` | `1` | Current page (1-based). |
| `pageSize` | `number` | `20` | Page size. |
| `serverSide` | `boolean` | `false` | Whether pagination is server-driven. |
| `sortField` / `sortDirection` | `string \| null` / `'asc' \| 'desc' \| null` | `null` | Current sort, used when sorting on the server. |
| `sortMode` | `'auto' \| 'client' \| 'server'` | `'auto'` | See [server-side.md](server-side.md). |
| `filterMode` | `'auto' \| 'client' \| 'server'` | `'auto'` | See [server-side.md](server-side.md). |
| `headerFilterMode` | `'checklist' \| 'operator'` | `'checklist'` | What the header funnel of a column without its own `headerFilterMode` opens. `'checklist'` (default since 0.5.0) gives every filterable column the distinct-values list, with the funnel shown even while `filterRow` is off; `'operator'` restores the pre-0.5.0 operator popover. `'custom'` columns always default to `'operator'`. |
| `filterDebounceMs` | `number` | `400` | How long the grid waits after the last filter edit before emitting `(filterChange)`. Only the outgoing event is debounced. |
| `checklistValuesProvider` | `WeGridChecklistValuesProvider` | — | Lists checklist values from the whole dataset instead of the loaded rows, while filtering runs on the server. See [server-side.md](server-side.md#populating-the-checklist-from-the-whole-dataset-checklistvaluesprovider). |
| `checklistValuesLimit` | `number` | `200` | The most values one provider request asks for. A column's own `checklistValuesLimit` overrides it. |
| `checklistSearchDebounceMs` | `number` | `300` | How long a provider-backed checklist waits after the last keystroke in its search box before asking again. |
| `selectable` | `'none' \| 'single' \| 'multi'` | `'none'` | Row selection mode. |
| `emptyMessage` | `string` | locale's `emptyMessage` | Message shown when there are no rows. |
| `rowClass` | `WeGridRowClassFn<T>` | — | `(row, index, tree?) => string \| string[] \| Record<string, boolean>`, applied via `[ngClass]`. `tree` only in tree mode. A class can set `--we-grid-row-bg` / `--we-grid-row-accent` — see [cell-templates.md](cell-templates.md#coloured-rows). |
| `layoutVersion` | `number` | `1` | Bump to discard an incompatible saved layout — see [below](#saved-layouts-and-layoutversion). |
| `summaryValues` | `Record<string, number>` | — | Server-computed grand totals per column field. |
| `expandable` | `boolean` | `false` | Enables master-detail row expansion. |
| `filterRow` | `boolean` | `false` | Enables the per-cell filter row + toolbar toggle. A checklist column gets its funnel icon without this, and shows a checklist button in the filter row. |
| `grouping` | `boolean` | `false` | Enables grouping + "filter by this value" in the header/cell context menu. |
| `exportFormats` | `WeGridExportFormat[]` | `[]` | Formats offered by the toolbar's export buttons. Empty hides the group. |
| `exportFileName` | `string` | `gridKey` | Export file name, without an extension. |
| `exportMode` | `'auto' \| 'client' \| 'server'` | `'auto'` | See [export-import.md](export-import.md). |
| `importFormats` | `WeGridImportFormat[]` | `[]` | Formats the toolbar's import button accepts. Empty hides the button. |
| `editable` | `boolean` | `false` | Enables inline row editing (an edit button per row). |
| `allowAdd` | `boolean` | `false` | Adds an "Add row" toolbar button and a draft row. |
| `allowDelete` | `boolean` | `false` | Adds a delete button per row. |
| `confirmDelete` | `boolean` | `true` | Whether deleting calls `window.confirm` first. |
| `showRefresh` | `boolean` | `false` | Adds a toolbar button that only emits `(refresh)`. |
| `newRowTemplate` | `Partial<T>` | — | Field values a new draft row starts from. |
| `editMode` | `'row' \| 'form'` | `'row'` | `'form'` edits and creates in a modal record form instead of in the row — see [row-editing.md](row-editing.md#form-mode). |
| `allowPaste` | `boolean` | `true` | On an `editable` grid, Ctrl+V pastes a spreadsheet range from the clicked cell — see [row-editing.md](row-editing.md#pasting-from-a-spreadsheet). |
| `savedViews` | `boolean` | `false` | Adds a Views toolbar button: named, shareable snapshots of columns, filters, sort and grouping — see [saved-views.md](saved-views.md). |
| `ignoreInteractiveTargets` *(0.7.0)* | `boolean` | `false` | Clicks, double clicks and right clicks that start on a control inside a row stay with it — see [cell-templates.md](cell-templates.md). |
| `rowContextMenu` *(0.52.0)* | `(row, { field, selectedRows }) => WeGridMenuItem[] \| null` | — | The right-click menu of a data row — see [Row context menu](#row-context-menu). Left out (or returning `null` / `[]`), the browser's own menu opens as before. |
| `pinnedTopRows` / `pinnedBottomRows` *(0.58.0)* | `T[]` | `[]` | Rows held above / below the data rows — a target line, last year's total. They are not sorted, filtered, paged, grouped, selected or exported, and fire no row events; cell templates (with `rowIndex` -1), formatters and format rules apply. In a `maxHeight` grid they stay in view, flush under the header and over the summary row (their offsets are measured, not estimated). |
| `cellSelection` *(0.57.0)* | `boolean` | `false` | Lets the user select a block of cells (drag, Shift+click, arrow keys) to copy, copy with headers or export from a right-click menu, with count / sum / average / min / max in the footer — see [Cell range selection](#cell-range-selection). Off, the markup is unchanged. |
| `rowStateVersion` *(0.7.0)* | `unknown` | — | Any change (`!==`) re-evaluates `rowClass` and the cell templates without rebuilding them. Use a counter. |
| `maxHeight` / `minHeight` *(0.7.0)* | `number \| string` | — | Bounds of the scroll area (px or CSS length). With `maxHeight` the grid scrolls inside itself: header and filter row stick to the top, the summary row to the bottom. |
| `virtualScroll` *(0.56.0)* | `boolean` | `false` | Renders only the rows in view plus a few around them, so hundreds of thousands of rows (grouped, tree or flat) scroll like fifty. Needs a bounded height — `maxHeight`, or 600px when that is left out. Past 10,000,000 px of content the scrollbar is scaled and the wheel moves row by row, so the row count has no practical limit. See `docs/performance.md`. |
| `rowHeight` *(0.56.0)* | `number` | measured | Row height in px `virtualScroll` assumes for rows it hasn't drawn yet; measured from the first drawn rows when left out. Since 0.65.0 every drawn row (with its open detail) is measured and laid out at its own height either way. |
| `virtualColumns` *(0.61.1)* | `boolean` | `false` | Renders only the unpinned columns near the horizontal viewport (300px beyond each side); one empty spacer cell per side stands in for the rest, so the table keeps its width and scrollbar. Pinned columns are always rendered, and drawn header and data cells carry `aria-colindex`. For a hundred columns and more; combine with `virtualScroll` for wide and long tables. Copy, export, search and the cell range work on the data, and the arrow keys scroll a range onto a column that isn't drawn. See `docs/performance.md`. |
| `dataSource` *(0.56.0)* | `WeGridDataSource<T> \| null` | — | Rows come from the source instead of `data`, one window at a time: sorting, filters, the checklist values and the search box go to it, virtual scrolling is on, the footer shows the count. `WeGridColumnStore` is the in-browser one (tens of millions of rows), `WeGridWorkerStore` the same in a Web Worker (from `we-grid-angular/engine`); call `refreshDataSource()` after changing it. Grouping is handed to the source's `groups()` (counts and group summaries included); trees and `scrollToRow` don't apply. See `docs/performance.md`. |
| `footer` *(0.7.0)* | `'full' \| 'count' \| 'none'` | `'full'` | `'count'` keeps the record count without the pager, `'none'` drops the footer. A `serverSide` grid without a pager warns in dev mode. |
| `toolbar` *(0.8.0)* | `'auto' \| 'none'` | `'auto'` | `'none'` leaves the toolbar out of the DOM entirely. `filterRow`, `exportFormats`, `importFormats`, `savedViews`, `showRefresh` and `allowAdd` keep working but have no button — drive them from your own controls (`openColumnsMenu`, `toggleFilterRow`, `exportAs`, `openImportPicker`, `startCreate` …). Dev mode warns once when such a feature is on. |
| `headerMenuButton` *(0.8.0)* | `'always' \| 'hover'` | `'always'` | `'hover'`: the header ⚙ button shows only while the header is hovered or holds focus (opacity — it keeps its place and its keyboard focus). Devices that can't hover always show it. Tune with `--we-grid-th-menu-btn-idle-opacity` / `-hover-opacity`. |
| `treeChildren` *(0.7.0)* | `(row) => readonly T[] \| null \| undefined` | — | Turns on tree mode — see [tree.md](tree.md), with `treeColumn`, `treeToggle`, `treeIndentPx`, `treeDefaultExpanded`, `treeSummaryLevel`, `treeRetainState` / `treeStateRetainLimit` *(0.8.0)*. |
| `detailTrigger` *(0.7.0)* | `'column' \| 'none'` | `'column'` | `'none'`: no arrow column, open details from code — see [row-detail.md](row-detail.md), with `detailSticky`, `detailMaxWidth`, `canExpandRow`, `detailMount`. |
| `groupBy` *(0.7.0)* | `string[] \| null` | — | Grouping levels, outermost first — see [grouping.md](grouping.md). |
| `groupSummaryPosition` *(0.7.0)* | `'header' \| 'footer' \| 'both'` | `'header'` | Where group summaries appear. |
| `groupAutoSummary` *(0.7.0)* | `boolean` | `false` | Every numeric column adds up per group without a summary of its own. |
| `striped` *(0.9.0)* | `boolean` | `false` | Zebra rows, tinted with `--we-grid-stripe-bg`. With `formatting` on, the user's own choice is saved and wins — see [formatting.md](formatting.md). |
| `gridLines` *(0.64.0)* | `'horizontal' \| 'vertical' \| 'both' \| 'none'` | `'horizontal'` | Cell borders, like spreadsheet gridlines: a line under every row, between every column, around every cell, or none. Header, filter, summary and group-footer cells take the vertical lines too. Colour: `--we-grid-gridline-color` — see [theming.md](theming.md#cell-borders-0640). |
| `gridLineStyle` *(0.64.0)* | `'solid' \| 'dashed' \| 'dotted'` | `'solid'` | How the cell borders are drawn. |
| `gridLineWidth` *(0.64.0)* | `number` | `1` | Thickness of the cell borders in pixels — 1 thin, 2 medium, 3 thick. |
| `gridLinesMenu` *(0.65.0)* | `boolean` | `true` | A Cell lines submenu in the column menu where the user picks the lines (None / Horizontal / Vertical / Both), their style and thickness. The choice is saved with the layout and in saved views and wins over the three inputs above; Reset layout goes back to them. `false` hides the submenu. |
| `formatting` *(0.9.0)* | `boolean` | `false` | Adds **Format…** (cell style, conditional rules, colour scales, data bars) and **Zebra rows** to the column menu; saved with the layout and views — see [formatting.md](formatting.md). |
| `formatRules` *(0.9.0)* | `WeGridFormatRule[]` | `[]` | Conditional formatting the grid starts with. Replaced by the user's list once they edit the rules. |
| `allowFormulaColumns` *(0.9.0)* | `boolean` | `false` | Adds **Add formula column…** to the column menu: the user's own Excel-formula columns, saved with the layout and views — see [formulas.md](formulas.md). |
| `search` *(0.13.0)* | `boolean` | `false` | A toolbar search box: rows containing every typed word in any visible column (as shown on screen). Server-side with server filtering, or with `(searchChange)` bound, the text is emitted instead. |
| `searchDebounceMs` *(0.13.0)* | `number` | `250` | Delay before the search applies. |
| `macros` *(0.10.0)* | `WeGridMacro[]` | `[]` | Macros the grid offers — run from the Macros panel or as pinned toolbar buttons. See [macros.md](macros.md). |
| `allowMacros` *(0.10.0)* | `boolean` | `false` | Users record, write, edit, pin and delete their own macros, saved with the layout. |
| `macroCommands` *(0.10.0)* | `Record<string, WeGridMacroCommand<T>>` | `{}` | Your TypeScript steps, called from a script with `RUN name`. |
| `autoFitColumns` | `boolean` | `true` | Fits every column without an explicit `width` (on its definition or in the saved layout) to its content once, when the first rows arrive. Paging doesn't refit. The automatic fit stops at 400px unless the column sets `maxWidth`; it isn't saved as a layout change. |

### Outputs

| Output | Payload | Description |
|---|---|---|
| `pageChange` | `WeGridPageChange` | `{ page, pageSize }` |
| `sortChange` | `WeGridSortChange` | `{ field, direction }`, and *(0.23.0)* `thenBy` — the columns sorted after `field` when the user Shift+clicks more headers (client-side sorting only) |
| `rowClick` / `rowDblClick` | `WeGridRowClickEvent<T>` | `{ row, rowIndex }` |
| `cellClick` *(0.55.0)* | `WeGridCellClickEvent<T>` | `{ row, rowIndex, field, value }` — a data cell was clicked (raw value; formula columns: the result). Fires before `rowClick`, which still fires; skipped for clicks on controls inside the row like `rowClick`. |
| `rowMenuItemClick` *(0.52.0)* | `WeGridRowMenuItemClickEvent<T>` | `{ item, row }` — a leaf item of the `rowContextMenu` menu was chosen, after its own `action`. One `switch (item.id)` can replace the per-item `action`s. |
| `cellRangeChange` *(0.57.0)* | `WeGridCellRange<T> \| null` | `{ rows, fields }` of the selected block (`cellSelection`) — on release of a drag, a Shift+click, each arrow key; `null` once Escape clears it. |
| `selectionChange` | `T[]` | Currently selected rows. |
| `layoutChange` | `WeGridLayout` | Fires whenever the user's layout is persisted, and on "Reset layout" (with the default layout). |
| `filterChange` | `WeGridFilterChangeEvent` | Debounced (`filterDebounceMs`), only the active filters. The payload **is** the `WeGridColumnFilterState[]` it has always been, plus `filters` and `resetPage` — see [server-side.md](server-side.md). "Reset layout" emits it at once when it cleared an active filter. |
| `groupChange` | `string \| null` | Fires when the grouped field changes. |
| `exportRequest` | `WeGridExportRequest<T>` | `{ format, scope, rows, table }` — fires on every export. |
| `importData` | `WeGridImportResult<T>` | Parsed and column-mapped rows from a picked file. |
| `rowCreate` / `rowUpdate` | `WeGridRowEditEvent<T>` | `{ row, original, rowIndex, changes, done }` |
| `rowDelete` | `WeGridRowDeleteEvent<T>` | `{ row, rowIndex, done }` |
| `refresh` | `void` | The toolbar's refresh button was pressed. |
| `rowsPaste` | `WeGridRowsPasteEvent<T>` | `{ updates, created, errors, done }` — a pasted spreadsheet range, already converted to the column types. |
| `viewShare` | `WeGridViewShareEvent` | `{ view, token }` — "Copy link" in the Views panel; bound, the grid builds no link itself. |
| `treeExpandChange` *(0.7.0)* | `WeGridTreeExpandEvent<T>` | `{ row, expanded, source: 'user' \| 'api' }` |
| `detailToggle` *(0.7.0)* | `WeGridDetailToggleEvent<T>` | `{ row, open, source: 'user' \| 'api' }` |
| `groupFieldsChange` *(0.7.0)* | `string[]` | Every grouping change, all levels. |
| `searchChange` *(0.13.0)* | `string` | The search box's text, debounced. |
| `macroRun` *(0.10.0)* | `{ macro: WeGridMacro; errors: WeGridMacroError[] }` | After a macro ran, with the problems it met. |

### Notable public members

- `internalColumns`, `renderColumns: WeGridInternalColumn<T>[]`
- `displayData: T[]` — post filter/sort rows currently rendered
- `hasSummaryRow`, `totalRecordCountForSummary`, `summaryCellText(col)`
- `canExpandRows`, `isRowExpanded(row)`, `toggleRowExpand(row, event?)`, `expandedKeys: Set<unknown>`
- `hasActiveFilters`, `activeFilterChips`, `clearAllFilters()`, `clearFilterByField(field)`
- `hasColumnFilters`, `showFilterIcon(col)`, `checklistOptionsFor(col)`, `setChecklistFilter(col, values)`,
  `checklistButtonLabel(col)` — the checklist header filter
- `filterOperatorsFor(col)`, `filterOperatorLabel(col, operator)` — the operators a column's filter
  row cell and popover offer
- `groupField`, `groupedSections`, `clearGrouping()`
- `openColumnsMenu(anchor?)` *(0.8.0)* — opens the columns menu (the toolbar's, without the
  column-specific items) anchored to `anchor`; without one to the toolbar's Columns button, and with
  `toolbar='none'` to the grid's top corner. It flips / pushes to stay on screen, closes any other
  grid's open menu, and gives focus back to the anchor on close — `aria-expanded` on your button is
  yours to manage. `openColumnsMenuFromToolbar()` is kept and calls it.
- `toggleFilterRow(open?)` *(0.8.0)* — opens / closes the filter row while `filterRow=true`
- `exportAs(format)`, `exportScope`, `exportColumns`, `isServerExport`
- `exportRows(rows, format, { fileName? })` *(0.55.2)* — writes a file from the rows you pass with the
  grid's current columns, headers, formatters, formula columns and (xlsx) format rules, through
  `WE_GRID_EXPORTER`; the summary row is worked out over those rows. Never emits `exportRequest`,
  ignores `exportMode`. Returns the exporter's promise.
- `getCellRange()`, `clearCellRange()`, `rangeText(withHeaders)`, `exportRange(format)` *(0.57.0)* —
  the block selected under `cellSelection`: its rows and fields, cleared, as tab-separated text,
  written through `WE_GRID_EXPORTER` (its rows and only its columns, no summary row)
- `openRangeChart(type?)`, `closeRangeChart()`, `chartDialog` *(0.57.0)* — the chart dialog, see
  [Range charts](#range-charts)
- `openImportPicker()`, `importAccept`
- `edit: WeGridEditState<T> | null`, `startEdit(row, index, event?)`, `startCreate()`, `commitEdit()`,
  `cancelEdit()`, `requestDelete(row, index, event?)`, `isEditingRow(row)`, `isCreating`, `hasRowActions`
- `notice` — the strip under the toolbar reporting the last import/commit/delete/paste outcome, `dismissNotice()`
- `activeCell`, `pasteEnabled` — the paste target
- `views`, `activeViewName`, `getCurrentView(name)`, `saveCurrentView(name)`, `applyView(view)`,
  `deleteView(name)`, `shareView(view)` — saved views; `pendingSharedView`, `pendingSharedViewDetails`,
  `applySharedView()`, `dismissSharedView()` *(0.50.0)* — the banner a shared view link raises
- `headerFitWidth(field)` *(0.50.0)* — the px width the header needs to show its whole label (label
  in the header font + padding, funnel, menu button and a sort arrow); use it as the column's
  `minWidth` so long headers aren't clipped. `null` before the grid is attached
- `refreshRows()` — the imperative twin of `rowStateVersion`
- Tree: `treeActive`, `toggleTreeNode(row, force?)`, `isTreeExpanded(row)`, `expandAllTree()`,
  `collapseAllTree()`, `treeAllExpanded`, `scrollToRow(key, opts?)`, `treeNodes`, `treeExpandedKeys`,
  `cellValue(row, col)`, `clearTreeState()` *(0.8.0)* — see [tree.md](tree.md)
- Detail: `toggleRowDetail(row, force?)`, `openRowDetail(row)`, `closeRowDetail(row)`,
  `isRowDetailOpen(row)`, `closeAllDetails()`, `detailId(row)` — see [row-detail.md](row-detail.md)
- Grouping: `groupFields`, `setGrouping(fields)`, `addGroupField(field)`, `removeGroupField(field)`,
  `expandAllGroups()`, `collapseAllGroups()` — see [grouping.md](grouping.md)
- `moveColumn(col, 1 | -1 | 'first' | 'last')` — the keyboard/menu column move
- `renderItems: WeGridRenderItem<T>[]` — the flattened list the body renders
- Cell lines *(0.65.0)*: `gridLinesActive`, `gridLineStyleActive`, `gridLineWidthActive` — the inputs, or the user's menu choice
- Formatting and formulas *(0.9.0)*: `stripedActive`, `activeFormatRules`, `userFormulaColumns`,
  `saveFormulaColumn(column)`, `deleteFormulaColumn(field)`, `cellValue(row, col)` (formula-aware)
- `copyText()` *(0.12.0)* — what Ctrl+C puts on the clipboard: the selected rows with a header line,
  else the active cell, tab-separated
- Macros *(0.10.0)*: `runMacro(macroOrId)`, `runScript(script)` (both resolve with the problems met),
  `startRecording()`, `stopRecording()`, `isRecording`, `openMacroDialog(macro?)`, `allMacros`,
  `pinnedMacros`, `userMacros`, `saveMacro(macro)`, `deleteMacro(macro)` — see [macros.md](macros.md)

### Keyboard

| Where | Keys | |
|---|---|---|
| Column header | Alt+← / Alt+→ | Moves the column one place within its pin group (left-pinned, unpinned, right-pinned); Alt+Shift moves it to the group's first / last place. A `lockOrder` column doesn't move and nothing passes it. Announced politely; saved like a drag. Only on the header itself — elsewhere Alt+arrows stay the browser's. Mirrored in a right-to-left page. |
| Column header | Shift+F10 / ContextMenu | Opens the column menu. |
| Data row *(0.52.0, with `rowContextMenu`)* | Shift+F10 / ContextMenu | Opens the row menu for the row holding focus (a click focuses the row). In the menu: ↑ / ↓ / Home / End, Enter, → opens a sub-list, ← closes it, Esc closes the menu. |
| Data row *(0.57.0, with `cellSelection`)* | ← → ↑ ↓ / Shift+arrows / Esc | Moves the selected cell, grows the block from its first cell, clears it. Ctrl+C copies the block; Shift+F10 / ContextMenu opens its menu. |
| Resize handle (`role="separator"`, focusable) | ← / → | ∓8 / ±8 px; with Shift ±32 px. |
| | Home | The column's `minWidth`. |
| | Enter (or a double click) | Fits the column to its content. |
| | Esc | Back to the header. |
| Header hint icon (ⓘ) | focus / Esc | Shows / hides the hint. |

The column menu also has **Move left / Move right** (not on `lockOrder` columns).

### Row context menu

*(0.52.0)* `rowContextMenu` turns a right click on a data row into a menu built by the screen:

```ts
rowMenu = (row: Order, ctx: WeGridRowMenuContext<Order>): WeGridMenuItem[] => [
  { id: 'view', label: 'View', icon: 'eye' },
  { id: 'print', label: 'Print…', icon: 'printer', children: designs.map((d) => ({ id: `print:${d.id}`, label: d.name })) },
  { id: 'delete', label: 'Delete', icon: 'trash', danger: true, separatorBefore: true, disabled: ctx.selectedRows.length > 1 }
];
```

```html
<we-grid [rowContextMenu]="rowMenu" (rowMenuItemClick)="onRowMenu($event.item, $event.row)" …>
```

- `WeGridMenuItem`: `id`, `label`, `icon?` (a `WE_GRID_ICONS` key; the host's own icons go into
  that token, e.g. `{ ...weGridDefaultIcons, printer: '<i class="ri-printer-line"></i>' }`), `disabled?`, `danger?`, `separatorBefore?`, `children?`, `action?`. An item with
  `children` opens them in place, like the column menu's sub-lists, and runs nothing itself.
- Right-clicking a row that is not selected selects it first (with `selectable`), as Explorer and
  Excel do. `ctx.selectedRows` is the selection — or `[row]` when `selectable` is `'none'`.
  `ctx.field` is the right-clicked column, `null` from the keyboard or the selection column.
- Items are built synchronously each time the menu opens; there is no async sub-menu.
- The menu is attached to `body` (the CDK overlay), so `overflow` does not clip it, and it opens
  the other way at the edge of the screen. One grid menu is open at a time.
- Group headers, group footers, summary and detail rows never call it. A cell with
  `stopRowEvents: ['contextmenu']`, and under `ignoreInteractiveTargets` a control in the row,
  keep the browser's menu. When the callback returns `null` on a `grouping` grid, the column menu
  of the cell opens as before.
- With `rowContextMenu` set, data rows get `tabindex="-1"` so Shift+F10 / ContextMenu work after a
  click; without it the markup is unchanged.

### Cell range selection

*(0.57.0)* `cellSelection` turns the grid into a spreadsheet-like block picker:

```html
<we-grid [cellSelection]="true" (cellRangeChange)="range = $event" …>
```

- Press and drag over the cells, or click one and Shift+click another; on a focused row the arrow
  keys move the selected cell and Shift+arrows grow the block. Esc clears it. Controls inside a
  cell (buttons, checkboxes, links) keep their own click. A touch drag scrolls the grid instead.
- Ctrl+C copies the block as tab-separated text, without headers, the way Excel and Google Sheets
  paste it. A block of one cell yields to a row selection (the selected rows are copied).
- A right click offers **Copy**, **Copy with headers** and **Export selection ▸ CSV / Excel / PDF**
  (its rows and only its columns), followed by the `rowContextMenu` items when there are any. A
  right click outside the block starts a new one on that cell. Under `grouping`, the cell's column
  menu moves into this menu as **Column menu**.
- The footer shows count, sum, average, min and max of the block's numbers (count only when it
  holds none). Nothing is shown for a single cell or with `footer="none"`.
- Grouped grids select across group headers: the block covers the data rows between its corners
  as the user sees them; a collapsed group's rows are skipped.
- The block is held by its two corner cells (row key and field — set `trackByField`), so it stays
  put across re-renders. After a sort it spans the rows between those corners in the new order;
  when a filter or a collapsed group hides a corner, it lapses.
- While it is on, data cells get `aria-selected` and `data-we-grid-field`, rows `data-we-grid-item`
  and `tabindex="-1"`; off, the markup is unchanged.

### Range charts

*(0.57.0)* The block menu's **Chart range ▸** lists column, bar, line, area, (0.66.0) combo, pie, donut,
(0.66.0) treemap and scatter, radial bar, funnel, (0.59.0) waterfall and (0.60.0) heatmap; the one picked opens the chart dialog over the block. `openRangeChart(type?)` opens it
from your own button — over the block, or with none over the filtered rows and visible columns.
*(0.66.0)* Without a `type` it opens with the type the user picked last, else the suggested one.

- **Set up:** the first text column of the block is the category, its number columns are the
  series (a custom or formula column counts when its values are numbers). On a grouped grid the
  group columns are offered as categories too, the first of them preselected. When a category
  repeats, rows of the same category are combined with a sum; the list also has average, count,
  min, max and *One point per row*. *(Row order)* charts the rows numbered, without a category.
- **Shape:** type, stacked (column, bar, line, area), title, *Switch rows and series*, *Show
  values*. Values read in the column's own format (currency, percent …) when one column is
  charted — not for a count, nor for an average of an `integer` column.
- **Type picker** *(0.66.0)*: each type with its icon (`chartColumn` … `chartHeatmap` on
  `WE_GRID_ICONS`); a dot marks the type that suits the data (`weGridRangeChartRecommend`) — a line
  over dates or ISO months, a scatter for two value columns in row order, a combo when two series
  differ tenfold in size, a donut for two to six positive parts, a bar chart for more than twelve or
  long categories, else a column chart.
- **Order and guides** *(0.66.0)*: *Order* — as in the data, largest first, smallest first (by the
  category's total) or by name, in the grid's language; *Axis titles* (on by default: the category
  column and the one charted column, or "Count"); *Smooth lines* (line, area, combo); *Average
  line* and a *Target line* at a typed value (column, bar, line, area, combo).
- **Remembered** *(0.66.0)*: type, stacked, show values, order, average line, axis titles and smooth
  lines are saved with the layout (`WeGridLayout.chart`, a `WeGridChartSettings`) and in saved views
  (`WeGridSavedView.chart`); *Reset layout* forgets them. The target, the category and the series
  are not — they belong to the data charted.
- **Export:** PNG (twice the size on screen) and SVG with the title and legend drawn in and the
  theme's colours written out; **Excel with chart** — the chart's data in a worksheet with a
  native Excel chart over those cells (column, bar, line, area, pie, donut; radial bar, funnel and
  (0.66.0) combo, scatter and treemap go as data only); **Copy image** puts the PNG on the clipboard (where the browser allows it).
- **Click to filter:** *Clicking a category filters the grid* applies the same filter as the
  column menu's "filter by this value" to the category column — when it is filterable and the
  chart is not switched. The status line says what was filtered.
- The dialog charts the rows it opened with; close it and open it again to chart new data. It
  writes its files itself (`weGridBuildXlsxWorkbook`, `weGridDownloadBlob`), not through
  `WE_GRID_EXPORTER`.
- `chartDialog` (the open dialog's rows and columns, or null), `closeRangeChart()`.

### Saved layouts and layoutVersion

A saved layout is merged onto the column definitions: stored order, widths, visibility and pins
win; a column missing from the record is added at the end with its definition's settings; a stored
column the definitions no longer have is dropped. `lockPinned` / `lockOrder` columns ignore the
stored pin / position. A record whose `version` differs from `layoutVersion` is discarded whole.

Bump `layoutVersion` when a column's `field` is renamed or a field starts to mean something else.
Adding or removing a column needs no bump.

## `<we-sheet>` (`WeSheetComponent`) *(0.9.0)*

A spreadsheet component — inputs `sheetKey`, `store` (0.51.0), `data`, `rows`, `cols`, `readonly`, `exportFileName`, `xlsxSheets`, `importSheets`,
`height`, `virtualScroll` and `virtualColumns` (0.62.0 — only the rows and columns near the view are drawn; frozen panes, the header row and merges always whole); outputs `dataChange`, `structureChange`, `storeError` (0.51.0); method `replaceRange(range, values)` (0.51.0); token `WE_SHEET_STORE` (`WeSheetStore`, default
`LocalStorageSheetStore`); models `WeSheetData`, `WeSheetCell`, `WeSheetNumberFormat`. Full
reference in [sheet.md](sheet.md).

## `<we-pivot>` (`WePivotComponent`) *(0.11.0)*

`[dataSource]` *(0.56.0)* — a `WeGridDataSource` with `groups()` (`WeGridColumnStore`,
`WeGridWorkerStore`) instead of `data`: the pivot is one aggregation in the source, so tens of
millions of rows pivot in about a second. The table is the one `data` would give — `wePivotGroupRequest`
and `wePivotFromGroups` do it by hand. It needs at least one row or column field. A formula field
can't come from a source — the pivot says so (`pivotFormulaFromSource`) instead of leaving it out — and
a source that fails shows `loadFailed` above the table.

A pivot table — inputs `data`, `fields`, `config` (`WePivotConfig`, two-way), `gridKey`,
`exportFormats`, `maxHeight`, `maxColumns`, `chart` (`WeChartType | null`, 0.12.0), `virtualScroll` and `virtualColumns` (0.62.0, handed to the result grid); outputs `configChange`,
`chartChange` (0.12.0), `cellClick` (`WePivotCellClickEvent`, 0.55.0 — `{ rowValues, columnValues, valueField, value }`
with the raw members behind the cell; a row header cell reports its own field and the outer ones, `valueField` `''`).
A field's `formatter` labels the pivot's row and column members (0.55.0). `wePivot()` for the table
without the component. Full reference in [pivot.md](pivot.md).

## `<we-chart>` (`WeChartComponent`) *(0.12.0)*

Column, bar, line, area, pie and donut charts — inputs `type`, `data` (`WeChartData`), `stacked`,
`title`, `height`, `valueFormatter`, `showTable`; *(0.66.0)* combo, scatter and treemap types, and `curve`, `animated`,
`showAverage`, `target`, `categoryAxisTitle`, `valueAxisTitle`. Full reference in [charts.md](charts.md).

*(0.55.0)* More types: `gauge` (half ring of the first series' total; `max`, `target` — green ≥ 100%
of target, amber ≥ 70%, red below), `radialBar` (one 270° ring per category over `max` or the largest
value), `progress` (a row per category; a second series is the target: fill = value / target and a
"Target: X" caption), `funnel` (categories largest first) and `sparkline` (line + area, no axes,
legend or header, 40px high unless `height` is set). `centerLabel` shows a donut's total in the
middle. Output `pointClick` (`WeChartPointClickEvent`: `{ category, series, value, index }`) — a
bar, point, slice, ring, row or step; on a column/bar/line/area band outside the marks `series` is
`null` (with more than one series) and `value` the category sum. While it is bound the marks are
focusable buttons and Enter fires it.

## `<we-workbook>` (`WeWorkbookComponent`) *(0.14.0)*

Several sheets behind tabs — inputs `workbookKey`, `store` (0.51.0), `data` (`WeWorkbookData`), `readonly`, `height`, `virtualScroll` and `virtualColumns` (0.62.0, handed to every sheet),
`rows`, `cols`, `exportFileName`; outputs `dataChange`, `contentChange` and `storeError` (0.51.0); method
`replaceRange(sheetName, range, values)` (0.51.0). See [sheet.md](sheet.md#workbooks-several-sheets-0140).

## Directives

- **`WeGridCellDirective<T>`** (`[weGridCell]`) — custom cell template, selector value = column
  field. Inputs: `weGridCell: string`, `weGridCellRowsOf?: T[]` (type-inference only).
- **`WeGridRowDetailDirective<T>`** (`[weGridRowDetail]`) — master-detail content template.
  Inputs: `weGridRowDetailRowsOf?: T[]` (type-inference only).
- **`WeGridHeaderDirective`** (`[weGridHeader]`) *(0.7.0)* — custom header content, selector value =
  column field. Context: `WeGridHeaderContext` (`$implicit` / `column` = the column definition,
  `title` = the header text). The sort arrow, funnel, menu button and hint icon are still drawn by
  the grid.
- **`WeGridEmptyDirective`** (`[weGridEmpty]`) *(0.8.0)* — replaces the content of the empty-state
  cell, inside a `role="status"` wrapper. Context: `WeGridEmptyContext`. Not drawn while `loading`;
  without it the grid draws its own icon, message and *Clear filters* button. It refreshes with
  `rowStateVersion` like the cell templates.

  ```html
  <we-grid …>
    <ng-template weGridEmpty let-ctx>
      <p>No lines match the filters.</p>
      <button type="button" (click)="clearMyFilters(); ctx.clearAllFilters()">Clear</button>
    </ng-template>
  </we-grid>
  ```

## Models

- `WeGridColumnDef<T>` — `field`, `header`, `type?`, `width?`, `minWidth?`, `maxWidth?`,
  `visible?`, `order?`, `wrap?`, `align?`, `sortable?`, `pinned?`, `format?`, `minorUnits?`,
  `formatter?: (value, row) => string`, `cellTemplate?`,
  `headerTooltip?`, `lockVisible?`, `lockRename?`, `stopRowClick?`, `summary?`, `filterable?`,
  `filterOperators?: WeGridFilterOperator[]`, `headerFilterMode?`, `headerFilterSelection?`,
  `headerFilterSource?`, `checklistValueLabel?: (value: unknown) => string`, `checklistValuesLimit?`,
  `displayValue?: (row: T) => string`, `editable?`, `editor?`, `editorOptions?`, `required?`, `exportable?`

  | Column option | Effect |
  |---|---|
  | `type` | See [column-types.md](column-types.md) for every type — `integer`, `percent`, `time`, `email`, `url`, `phone` are new in 0.5.0. |
  | `format` | `'min-max'` fraction digits (number/integer/percent), an ISO 4217 code (currency), `'HH:mm:ss'` (time). |
  | `minorUnits` *(0.5.0)* | Currency stored in kuruş/cents: shown and typed in lira, stored and emitted in kuruş. See [column-types.md](column-types.md#money-stored-in-kuruş--cents-minorunits). |
  | `formatter` *(0.5.0)* | `(value, row) => string` — the column's display text everywhere (cell, summary, chips, checklist, groups, CSV/PDF). Presentation only; `row` is `null` where no row exists. |
  | `headerFilterMode` | `'checklist' \| 'operator'` — left out, the grid's `headerFilterMode` input decides. |
  | `filterOperators` | Restricts the filter row / popover operators, in the order given; the first is the default. See [server-side.md](server-side.md#restricting-operators-per-column-filteroperators). |
  | `headerFilterSource` | `'loaded' \| 'provider'` — `'loaded'` keeps a checklist on the loaded rows even when the grid has a `checklistValuesProvider`. |
  | `checklistValueLabel` | Labels a raw checklist value without its row — for values a provider returned. |
  | `checklistValuesLimit` | Per-column override of the grid's `checklistValuesLimit`. |
  | `stopRowEvents` *(0.7.0)* | `true` or `('click' \| 'dblclick' \| 'contextmenu')[]` — the events stop at the cell. `stopRowClick` alone still stops only `'click'`. |
  | `allowOverflow` *(0.7.0)* | The cell doesn't clip its content (dropdowns, tooltips). |
  | `headerHint` *(0.7.0)* | An ⓘ icon next to the header, its hint on hover and keyboard focus (an overlay, wraps at ~320px, keeps line breaks). Replaces the native `headerTooltip` title. |
  | `headerGroup` *(0.58.0)* | A band over the header: neighbouring columns with the same text share one header cell above their own ("Q1 sales" over Jan, Feb, Mar). A band never crosses a pinned side, and a column the user moves away takes its own piece of the band. The band row sticks with the header in a `maxHeight` grid; the Excel export writes the bands as merged cells in a row above the headers. Without any `headerGroup` there is no band row and the markup is unchanged; with one, the table gets a `<colgroup>` that holds the column widths. |
  | `headerTemplate` *(0.7.0)* | Custom header content — same as the `weGridHeader` directive. |
  | `lockPinned` / `lockOrder` *(0.7.0)* | The user can't change the pin / move the column (no pin items, no drag, no move items; stored pin / position ignored). |
  | `fixed` *(0.7.0)* | `lockVisible` + `lockRename` + `lockPinned` + `lockOrder`; an explicit sub-flag wins. |
  | `childField` / `treeValue` *(0.7.0)* | Tree mode — how child rows read the column. See [tree.md](tree.md#values-per-level). |
  | `groupSummary` *(0.7.0)* | The column's function in group headers/footers, independent of `summary`. See [grouping.md](grouping.md#group-summaries). |
  | `summaryWeightField` *(0.50.0)* | Makes the column's `'avg'` (summary row and group subtotals) weighted: sum(value × weight) / sum(weight), weight read from this field — a unit cost averaged by quantity. Rows without both numbers are left out. |
  | `cellStyle` *(0.9.0)* | `WeGridCellStyle` — the column's base style (bold, italic, palette text colour and fill). The user's Format panel choice wins. See [formatting.md](formatting.md). |
  | `formula` *(0.9.0)* | An Excel formula, e.g. `'=[Price] * [Qty]'` — a computed, read-only column that sorts, filters, sums and exports by its result. See [formulas.md](formulas.md). |
- `WeGridColumnType` = `'text' | 'number' | 'integer' | 'date' | 'datetime' | 'time' | 'currency' | 'percent' | 'boolean' | 'email' | 'url' | 'phone' | 'custom'` — see [column-types.md](column-types.md)
- `WeGridValueKind` = `'text' | 'number' | 'date' | 'boolean'` and `weGridValueKind(type)` — the family a type filters, sums and edits like
- `WeGridValueFormatter<T>` = `(value: unknown, row: T | null) => string`
- `WeGridAlign` = `'start' | 'center' | 'end'`
- `WeGridPinned` = `'left' | 'right' | null`
- `WeGridDensity` = `'comfortable' | 'normal' | 'compact'`
- `WeGridLines` = `'horizontal' | 'vertical' | 'both' | 'none'`, `WeGridLineStyle` = `'solid' | 'dashed' | 'dotted'` *(0.64.0)*
- `WeGridSortDirection` = `'asc' | 'desc' | null`
- `WeGridSummaryFunction` = `'sum' | 'count' | 'avg' | 'min' | 'max' | 'none'`
- `WeGridHeaderFilterMode` = `'operator' | 'checklist'` — what the header funnel icon opens
- `WeGridHeaderFilterSelection` = `'multi' | 'single'` — checkboxes or radios in the checklist
- `WeGridHeaderFilterSource` = `'loaded' | 'provider'` — where a checklist's values come from
- `WeGridChecklistValuesProvider` = `(request: WeGridChecklistValuesRequest) => Observable<WeGridChecklistValuesResult>`,
  `WeGridChecklistValuesRequest` (`field`, `search`, `filters`, `limit`), `WeGridChecklistValuesResult`
  (`values`, `hasMore`), `WeGridChecklistValue` (`value`, `label?`) — see [server-side.md](server-side.md)
- `WeGridCellContext<T>` — `$implicit`, `row`, `value`, `rowIndex`, `column`, `tree?` (tree mode)
- `WeGridRowDetailContext<T>` — `$implicit`, `row`, `rowIndex`, `close()`, `tree?`
- `WeGridHeaderContext<T>` — `$implicit`, `column`, `title`
- `WeGridEmptyContext` *(0.8.0)* — `hasActiveFilters` (the grid's OWN filters only), `clearAllFilters()`,
  `message` (`noRecordsMatchFilter` while filtering, otherwise `emptyMessage`); `$implicit` carries the same fields
- `WeGridRowEventName` = `'click' | 'dblclick' | 'contextmenu'`
- `WeGridTreeInfo<T>` (`level`, `hasChildren`, `expanded`, `parent`, `index`, `siblingCount`),
  `WeGridTreeExpandEvent<T>`, `WeGridTreeNode<T>`, `WeGridScrollToRowOptions` — see [tree.md](tree.md)
- `WeGridDetailToggleEvent<T>` — see [row-detail.md](row-detail.md)
- `WeGridRenderItem<T>` — a body entry: `{ kind: 'row', row, index, tree }`, `{ kind: 'group', section, level }`
  or `{ kind: 'groupFooter', section, level }`
- `WeGridInternalColumn<T>` — merged runtime column state
- `WeGridColumnLayout`, `WeGridLayout`, `WeGridLayoutStore`, `WE_GRID_LAYOUT_STORE`
- `WeGridMenuAction` — discriminated union of every header-menu action
- `WeGridMenuItem`, `WeGridRowMenuContext<T>`, `WeGridRowMenuFn<T>`, `WeGridRowMenuItemClickEvent<T>` *(0.52.0)* — see [Row context menu](#row-context-menu)
- `WeGridPageChange`, `WeGridSortChange`, `WeGridSelectionMode`, `WeGridRowClickEvent<T>`, `WeGridRowClassFn<T>`
- `WeGridColumnFilterState`, `WeGridFilterOperator` (including `'in'`), `WeGridChecklistOption`,
  `WeGridFilterChangeEvent`, `weGridFilterValueKey(value)`, `WE_GRID_BLANK_FILTER_KEY` and friends
- `WeGridGroupSection<T>` (0.7.0 adds `field`, `level`, `path`, `children`), `WeGridGroupRowEntry<T>`
- `WeGridLocale`, `WE_GRID_LOCALE`, `weGridLocaleEn`, `weGridLocaleTr` — see [localization.md](localization.md);
  `intlLocale` / `intlCurrency` / `intlTimeZone` also drive value formatting, text matching and sorting
- `WeGridIcons`, `WE_GRID_ICONS`, `weGridDefaultIcons` — see [theming.md](theming.md)
- `WeGridExportFormat`, `WeGridImportFormat`, `WeGridExportScope`, `WeGridExportColumn`,
  `WeGridExportRow`, `WeGridExportTable`, `WeGridExportRequest<T>`, `WeGridExporter`,
  `WE_GRID_EXPORTER`, `WeGridImportSheet`, `WeGridImportParser`, `WE_GRID_IMPORT_PARSER`,
  `WeGridImportResult<T>` — see [export-import.md](export-import.md)
- `WeGridEditorType`, `WeGridEditorOption`, `WeGridCommitFn`, `WeGridRowEditEvent<T>`,
  `WeGridRowDeleteEvent<T>`, `WeGridEditState<T>`, `WE_GRID_NEW_ROW_KEY`, `WeGridEditMode`,
  `WeGridRowsPasteEvent<T>`, `WeGridPastedRow<T>` — see [row-editing.md](row-editing.md)
- `WeGridSavedView`, `WeGridViewShareEvent` — see [saved-views.md](saved-views.md) (0.9.0 adds `striped`, `formatRules`, `formulaColumns`)
- `WeGridFormatRule`, `WeGridFormatOperator`, `WeGridCellStyle`, `WeGridFormatColor`, `WE_GRID_FORMAT_COLORS`,
  `WeGridFormatPreset` / `WE_GRID_FORMAT_PRESETS`, `WeGridFormatScalePreset` / `WE_GRID_FORMAT_SCALES` *(0.9.0)*, `WeGridFormatIconSet` *(0.16.0)*
  — see [formatting.md](formatting.md)
- `WeGridFormulaColumn` *(0.9.0)* — a user formula column (`field` starting with `fx:`, `header`, `formula`, `type?`);
  `WeGridLayout` gains `striped`, `formatRules`, `formulaColumns` and `WeGridColumnLayout` gains `style`
- `WeGridMacro`, `WeGridMacroStep`, `WeGridMacroLine`, `WeGridMacroError`, `WeGridMacroCommand`,
  `WeGridMacroHost`, `WeGridMacroFilterOperator` *(0.10.0)* — see [macros.md](macros.md);
  `WeGridLayout` gains `macros`
- *(0.65.0)* `WeGridLayout` and `WeGridSavedView` gain `gridLines`, `gridLineStyle`, `gridLineWidth`;
  `WeGridMenuAction` gains `set-grid-lines`, `set-grid-line-style`, `set-grid-line-width`
- *(0.66.0)* `WeGridLayout` and `WeGridSavedView` gain `chart` (`WeGridChartSettings`); `WeGridRangeChartType`
  gains `combo`, `scatter`, `treemap`; new `WeGridRangeChartSort`, `weGridRangeChartRecommend`,
  `weGridRangeChartOrdered`, `weGridSanitizeChartSettings`; `WeGridRangeChartSpec` gains `sort` and `locale`;
  `WeGridChartDialogComponent` gains the `settings` input and `settingsChange` output, and its `type` input
  takes `null` (the remembered or suggested type)

## Utilities / services

- `LocalStorageGridLayoutStore` — default `WeGridLayoutStore` implementation
- `mergeGridLayout(columnDefs, saved, layoutVersion, defaultHeaderFilterMode?)`, `toColumnLayout(columns, columnDefs)`,
  `WE_GRID_DEFAULT_COLUMN_WIDTH`
- `formatWeGridValue(value, type, format?, options?)` — `options`: `locale`, `currency`, `timeZone`,
  `yesLabel`, `noLabel`, `minorUnits` — `getNestedValue(row, path)`, `setNestedValue(row, path, value)`
- `formatWeGridColumnValue(value, col, options?, row?)` — a column's display text, `formatter` and
  `minorUnits` included
- `weGridInputScale(col, currency?)`, `weGridToInputNumber(value, scale)`, `weGridFromInputNumber(input, scale)`
  — stored value ⇄ the number a user types (percent ×100, kuruş ÷100)
- `weGridCurrencyFractionDigits(currency)`, `weGridResolveCurrency(format, fallback?)`,
  `weGridLinkHref(value, type)`, `isWeGridLinkType(type)`
- `WeGridDefaultExporter` (default `WE_GRID_EXPORTER`), `WeGridDefaultImportParser`
  (default `WE_GRID_IMPORT_PARSER`)
- `weGridToCsv(table, options?)`, `weGridParseCsv(text, options?)`, `weGridDownloadBlob(blob, fileName)`
- `weGridBuildXlsx(table)`, `weGridReadXlsx(file)`; *(0.20.0)* `weGridBuildXlsxWorkbook(sheets)` (cell by cell, with formulas, number formats and several sheets — `WeGridXlsxSheet`, `WeGridXlsxCell`) and `weGridReadXlsxCells(file, shift?)` (every worksheet where its cells stand, formulas as `=…`, merges and *(0.31.0)* each cell's look — `WeGridXlsxCellSheet`, `WeGridXlsxCellFormat`). Both sides also carry *(0.37.0–0.49.0)* `notes` (comments), `hiddenRows` / `hiddenColumns`, `heights`, `tabColor`, `names` (defined names) and `chart` (`WeGridXlsxChart` when writing; its kind and range when reading)
- `weGridBuildPrintDocument(table, options?)`, `weGridPrintTable(table, options?)`
- `weGridMapImportedRows(sheet, columns)`, `weGridCoerceImportValue(raw, column)` — one cell's text
  in the column's type, shared by import and paste
- `weGridParseClipboardTable(text)` — a spreadsheet copy's `text/plain` as rows of cells
- `weGridEncodeView(view)`, `weGridDecodeView(token)`, `weGridSanitizeView(input)`,
  `weGridViewParamName(gridKey)` — saved views as link tokens
- `WE_GRID_INTERACTIVE_SELECTOR`, `weGridIsInteractiveTarget(event, boundary?)` — see [cell-templates.md](cell-templates.md)
- `applyWeGridFilters(rows, filters, columns, locale?, valueOf?)`, `isWeGridFilterActive(filter)`,
  `weGridFilterChipLabel(col, filter, locale?, valueLabel?)`, `weGridInFilterValueLabel(values, valueLabel, maxShown?)`
- `weGridFilterOperatorsFor(type, filterOperators?)`, `weGridQuickFilterOperator(col)`,
  `weGridFilterOperatorLabel(operator, type, locale?)`
- `WeGridEditFormComponent` (`<we-grid-edit-form>`) — the record form of `editMode: 'form'`
- `WeGridCellEditorComponent` (`<we-grid-cell-editor>`), `weGridDefaultEditor(type)`,
  `weGridSameEditValue(before, after)`
- `isWeGridNumericSummaryType(type)`, `computeWeGridSummary(rows, field, fn, valueOf?)`,
  `buildWeGridSummaryText(rows, col, scope, overrideValue?, locale?, valueOf?)`, `weGridSummaryLabel(fn, scope, locale?)`
  — `valueOf: (row, field) => unknown` replaces the plain field read (the tree uses it)
- `weGridQuickFilterValueToInputString(value, type)` — a date's local calendar day as `yyyy-MM-dd`
- `weGridResolveFormats(rows, rules, fields, read, columnStyles?, formula?)`, `weGridCellStyleCss(style)`,
  `weGridFormatFg(colour)` / `weGridFormatBg(colour)`, `weGridSanitizeFormatRules(input)`,
  `weGridSanitizeCellStyle(input)` *(0.9.0)* — see [formatting.md](formatting.md)
- `weGridCompileFormula(source)`, `weGridTryCompileFormula(source)`, `WeGridSheetEvaluator`,
  `WeGridFormulaError`, `WeGridFormulaSyntaxError`, `WeGridFormulaScope`, `WE_GRID_FORMULA_FUNCTIONS`,
  `weGridIsFormula`, `weGridColumnLetter`, `weGridColumnIndex`, `weGridFormulaValueToText`,
  `weGridSanitizeFormulaColumns(input)` *(0.9.0)* — see [formulas.md](formulas.md)
- `WeGridProtocolClient`, `WeGridProtocolDataSource`, `WeGridProtocolLayoutStore`, `WeSheetProtocolStore`,
  `weGridProtocolWhere(filters)`, `weGridColumnsFromTable(table)`, `WeGridProtocolError` *(0.11.0)* — see
  [data-sources.md](data-sources.md)
- `weGridParseMacro(script)`, `weGridMacroScript(steps)`, `weGridDiffViews(before, after, headerOf)`,
  `weGridSanitizeMacros(input)` *(0.10.0)* — see [macros.md](macros.md)
