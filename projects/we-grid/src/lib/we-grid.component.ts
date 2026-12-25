import { weGridFoldCase } from 'we-grid-angular/engine';
import { weGridSafeIcon } from './services/we-grid-icon.util';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { ComponentPortal, TemplatePortal } from '@angular/cdk/portal';
import { Overlay, OverlayRef } from '@angular/cdk/overlay';
import {
  AfterContentInit,
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ComponentRef,
  ContentChild,
  ContentChildren,
  ElementRef,
  EventEmitter,
  Inject,
  Input,
  NgZone,
  isDevMode,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  QueryList,
  SimpleChange,
  SimpleChanges,
  TemplateRef,
  ViewChild,
  ViewContainerRef,
  afterNextRender,
  Injector
} from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import {
  Observable,
  Subject,
  catchError,
  debounce,
  debounceTime,
  defer,
  fromEvent,
  map,
  merge,
  of,
  switchMap,
  take,
  takeUntil,
  timer
} from 'rxjs';
import { WeGridCellDirective } from './directives/we-grid-cell.directive';
import { WeGridRowDetailDirective } from './directives/we-grid-row-detail.directive';
import { WeGridHeaderDirective } from './directives/we-grid-header.directive';
import { WeGridEmptyDirective } from './directives/we-grid-empty.directive';
import { WeGridEmptyContext } from './models/we-grid-empty.model';
import {
  WeGridCellContext,
  WeGridColumnDef,
  WeGridDensity,
  WeGridLines,
  WeGridLineStyle,
  WeGridHeaderContext,
  WeGridHeaderFilterMode,
  WeGridSortDirection,
  WeGridSummaryFunction,
  WeGridValueKind,
  isWeGridNumericSummaryType,
  weGridValueKind
} from './models/we-grid-column.model';
import { WeGridInternalColumn, WeGridRenderItem, weGridDisplayHeader } from './models/we-grid-internal.model';
import { WeGridScrollToRowOptions, WeGridTreeExpandEvent, WeGridTreeInfo, WeGridTreeNode } from './models/we-grid-tree.model';
import { WeGridFormulaColumn, WeGridLayout, WeGridLayoutStore, WE_GRID_LAYOUT_STORE } from './models/we-grid-layout.model';
import { WeGridMacro, WeGridMacroCommand, WeGridMacroError, WeGridMacroStep } from './models/we-grid-macro.model';
import { weGridDiffViews, weGridMacroScript, weGridParseMacro } from './services/we-grid-macro.util';
import { WeGridMenuAction } from './models/we-grid-menu-action.model';
import {
  WeGridChecklistOption,
  WeGridChecklistValue,
  WeGridChecklistValuesProvider,
  WeGridChecklistValuesRequest,
  WeGridChecklistValuesResult,
  WeGridColumnFilterState,
  WeGridFilterChangeEvent,
  WeGridFilterOperator,
  isWeGridFilterActive,
  weGridEmptyFilterValue,
  weGridFilterChangeEvent,
  weGridFilterOperatorsFor,
  weGridFilterValueKey,
  weGridQuickFilterOperator
} from './models/we-grid-filter.model';
import { WeGridGroupSection } from './models/we-grid-group.model';
import {
  WeGridPageChange,
  WeGridRowClassFn,
  WeGridCellClickEvent,
  WeGridRowClickEvent,
  WeGridSelectionMode,
  WeGridSortChange
} from './models/we-grid-events.model';
import { WeGridDetailToggleEvent, WeGridRowDetailContext } from './models/we-grid-row-detail.model';
import { WE_GRID_ICONS, WeGridIcons } from './models/we-grid-icons.model';
import { WE_GRID_LOCALE, WeGridLocale } from './models/we-grid-locale.model';
import {
  WE_GRID_EXPORTER,
  WE_GRID_IMPORT_PARSER,
  WeGridExportFormat,
  WeGridExportRequest,
  WeGridExportScope,
  WeGridExportTable,
  WeGridExporter,
  WeGridImportFormat,
  WeGridImportParser,
  WeGridImportResult
} from './models/we-grid-export.model';
import {
  WE_GRID_NEW_ROW_KEY,
  WeGridEditMode,
  WeGridEditState,
  WeGridPastedRow,
  WeGridRowDeleteEvent,
  WeGridRowsPasteEvent,
  WeGridRowEditEvent,
  weGridSameEditValue
} from './models/we-grid-edit.model';
import { mergeGridLayout, toColumnLayout } from './services/we-grid-layout-merge';
import { weGridCompareGroupValues, weGridCompareSortValues, weGridSortedIndices } from './services/we-grid-sort.util';
import { WeGridDataPage, WeGridDataRequest, WeGridDataSource, WeGridGroupNode } from './models/we-grid-data-source.model';
import { WE_GRID_DEFAULT_ROW_PX, WE_GRID_MAX_SCROLL_PX, WeGridVirtualHeights } from './services/we-grid-virtual.util';
import {
  applyWeGridFilters,
  weGridFilterChipLabel,
  weGridFilterOperatorLabel,
  weGridInFilterValueLabel,
  weGridQuickFilterValueToInputString
} from './services/we-grid-filter.util';
import { buildWeGridSummaryText, weGridSummaryValueText } from './services/we-grid-summary.util';
import {
  WeGridFormatValueOptions,
  formatWeGridColumnValue,
  getNestedValue,
  setNestedValue,
  weGridCurrencyFractionDigits,
  weGridFromInputNumber,
  weGridInputScale,
  weGridLinkHref,
  weGridResolveCurrency,
  weGridToInputNumber
} from './services/we-grid-value.util';
import { WeGridImportColumn, weGridCoerceImportValue, weGridMapImportedRows } from './services/we-grid-import.util';
import { weGridParseClipboardTable } from './services/we-grid-clipboard.util';
import { weGridIsInteractiveTarget } from './services/we-grid-interactive.util';
import { weGridDecodeView, weGridEncodeView, weGridSanitizeView, weGridViewParamName } from './services/we-grid-view.util';
import { WeGridSavedView, WeGridViewShareEvent } from './models/we-grid-view.model';
import { WeGridHeaderMenuComponent } from './we-grid-header-menu/we-grid-header-menu.component';
import { WeGridRowMenuComponent } from './we-grid-row-menu/we-grid-row-menu.component';
import { WeGridMenuItem, WeGridRowMenuFn, WeGridRowMenuItemClickEvent } from './models/we-grid-row-menu.model';
import { WeGridHeaderBand, weGridHeaderBands } from './services/we-grid-header-bands.util';
import { WeGridCellRange, WeGridCellRef, WeGridRangeStats, weGridRangeStats, weGridSpan, weGridToTsv } from './services/we-grid-cell-range.util';
import { WeGridCellEditorComponent } from './we-grid-cell-editor/we-grid-cell-editor.component';
import { WeGridEditFormChange, WeGridEditFormComponent } from './we-grid-edit-form/we-grid-edit-form.component';
import { WeGridFilterPopoverAction, WeGridFilterPopoverComponent } from './we-grid-filter-popover/we-grid-filter-popover.component';
import { WeGridFormatPanelComponent } from './we-grid-format-panel/we-grid-format-panel.component';
import { WeGridFormulaDialogComponent } from './we-grid-formula-dialog/we-grid-formula-dialog.component';
import { WeGridMacroDialogComponent } from './we-grid-macro-dialog/we-grid-macro-dialog.component';
import { WeGridChartColumn, WeGridChartDialogComponent } from './we-grid-chart-dialog/we-grid-chart-dialog.component';
import { WE_GRID_RANGE_CHART_TYPES, WeGridChartSettings, WeGridRangeChartType } from './services/we-grid-range-chart.util';
import { WeGridCellStyle, WeGridFormatRule } from './models/we-grid-format.model';
import { WeGridCellCss, weGridResolveFormats } from './services/we-grid-format.util';
import { WeGridFormulaError, weGridTryCompileFormula } from './services/we-grid-formula.util';

type WeGridMenuOrigin = HTMLElement | { x: number; y: number };

/**
 * Custom properties copied into the standalone print document — it is rendered in its own window
 * and inherits nothing from the host page's stylesheet (see we-grid-pdf.util.ts).
 */
const WE_GRID_EXPORT_THEME_VARIABLES = [
  '--we-grid-print-color',
  '--we-grid-print-bg',
  '--we-grid-print-border-color',
  '--we-grid-print-header-bg',
  '--we-grid-print-muted-color',
  '--we-grid-accent-color'
];

/** A row of the full (unfiltered) tree — built from `data` and `treeChildren` once per data change */
interface WeGridTreeModelNode<T> {
  row: T;
  key: unknown;
  level: number;
  parent: WeGridTreeModelNode<T> | null;
  children: WeGridTreeModelNode<T>[];
}

interface WeGridTreeModel<T> {
  roots: WeGridTreeModelNode<T>[];
  /** Every row, depth first */
  all: WeGridTreeModelNode<T>[];
  /** First row per key */
  byKey: Map<unknown, WeGridTreeModelNode<T>>;
}

/** A row of the filtered and sorted tree; `heldOpen` = an active filter matched below it */
interface WeGridFilteredNode<T> {
  node: WeGridTreeModelNode<T>;
  children: WeGridFilteredNode<T>[];
  heldOpen: boolean;
}

/** Deeper than this the data is taken to be cyclic */
const WE_GRID_TREE_MAX_DEPTH = 32;

/** Width in px of the row-action column added when `editable` or `allowDelete` is on */
const WE_GRID_ACTION_COL_WIDTH = 92;

/** Width in px `virtualColumns` renders beyond each side of the viewport, so a short scroll needs no re-render */
const WE_GRID_COLUMN_OVERSCAN_PX = 300;

/**
 * Upper bound of the automatic fit when the column declares no `maxWidth`. The automatic pass runs
 * without anyone asking, so a single long free-text value must not stretch the table; an explicit
 * fit from the menu is not bounded by this.
 */
const WE_GRID_AUTO_FIT_MAX_WIDTH = 400;

/** Closes whichever grid's menu is open, so opening one from code never leaves two on screen */
let weGridOpenMenuCloser: (() => void) | null = null;

/** Rows a `dataSource` grid asks for at a time */
const WE_GRID_DATA_BLOCK = 256;

@Component({
  selector: 'we-grid',
  standalone: true,
  imports: [CommonModule, FormsModule, DragDropModule, WeGridCellEditorComponent, WeGridEditFormComponent, WeGridFormatPanelComponent, WeGridFormulaDialogComponent, WeGridMacroDialogComponent, WeGridChartDialogComponent],
  templateUrl: './we-grid.component.html',
  styleUrls: ['./we-grid.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'we-grid-host' }
})
export class WeGridComponent<T> implements OnInit, OnChanges, AfterContentInit, AfterViewInit, OnDestroy {
  @Input({ required: true }) gridKey!: string;
  @Input({ required: true }) columns: WeGridColumnDef<T>[] = [];
  @Input() data: T[] = [];
  @Input() loading = false;
  @Input() trackByField?: keyof T;

  // Server-side pagination/sorting
  @Input() totalCount = 0;
  @Input() page = 1;
  @Input() pageSize = 20;
  @Input() serverSide = false;
  @Input() sortField: string | null = null;
  @Input() sortDirection: WeGridSortDirection = null;

  /**
   * Who performs sorting. 'auto' (default): sorts on the server if serverSide=true AND the
   * consumer has bound (sortChange); otherwise the grid sorts the loaded page itself. This
   * removes the failure mode where a screen forgets to bind (sortChange) and clicking a header
   * silently does nothing. 'server' / 'client' force the behavior explicitly.
   */
  @Input() sortMode: 'auto' | 'client' | 'server' = 'auto';

  /**
   * Who performs filtering — same logic as sortMode. 'auto': if serverSide=true AND
   * (filterChange) is bound, the filter is NOT applied locally, it's only emitted outward (so it
   * isn't double-applied); otherwise a local filter runs over the loaded rows.
   */
  @Input() filterMode: 'auto' | 'client' | 'server' = 'auto';

  /**
   * How long the grid waits after the last filter edit before emitting `(filterChange)`. Only the
   * OUTGOING event is debounced — a client-side filter is still applied on every keystroke. Raise
   * it on a `filterMode='server'` grid where each emit costs a backend query, or set it to 0 to
   * emit immediately (the checklist header filter only emits once, on Apply, so it barely cares).
   */
  @Input() filterDebounceMs = 400;

  /**
   * What the header funnel of a column that doesn't declare its own `headerFilterMode` opens.
   * `'checklist'` (the default since 0.5.0) gives every filterable column the Excel/DevExpress style
   * list of its distinct values — the funnel shows even with `filterRow` off, and the filter row
   * shows a checklist button for those columns. `'operator'` restores the pre-0.5.0 behaviour: the
   * operator + value popover, with the funnel only while `filterRow` is on. `'custom'` columns
   * always default to `'operator'`.
   */
  @Input() headerFilterMode: WeGridHeaderFilterMode = 'checklist';

  /**
   * Where checklist columns take their values from on a server-filtered grid. Without it a checklist
   * lists the distinct values of the LOADED rows, exactly as before; with it the popover asks this
   * function instead — for the whole dataset, narrowed by the other active filters — and sends its
   * search box along too. Only consulted while filtering really runs on the server
   * (`isServerFilter`): a client-filtered grid applies the selection to the loaded rows, where a
   * value found anywhere else could never match. A column opts out with `headerFilterSource: 'loaded'`.
   */
  @Input() checklistValuesProvider?: WeGridChecklistValuesProvider;

  /** The most values one provider request asks for — a column's own `checklistValuesLimit` overrides it */
  @Input() checklistValuesLimit = 200;

  /** How long a provider-backed checklist waits after the last keystroke in its search box before asking again */
  @Input() checklistSearchDebounceMs = 300;

  @Input() selectable: WeGridSelectionMode = 'none';
  /** Message shown when there are no rows — falls back to the current locale's `emptyMessage` when omitted */
  @Input() emptyMessage?: string;
  /** Per-row class generator — the returned value is applied to `<tr>` via `[ngClass]` (see WeGridRowClassFn) */
  @Input() rowClass?: WeGridRowClassFn<T>;
  /** Compatibility version of the saved user layout — bumping it discards the old saved layout */
  @Input() layoutVersion = 1;

  /**
   * OVERALL total(s) coming from the backend — when given, the summary row shows this instead of
   * the loaded page ("Grand total: ..."). Key = column field, value = the result the backend
   * computed for that column using whichever function is currently selected for it. Columns not
   * present here continue to be computed by the grid over the loaded rows (see README "Summary row").
   */
  @Input() summaryValues?: Record<string, number>;

  /** Whether row expansion (master-detail) is enabled — used together with the `weGridRowDetail` template */
  @Input() expandable = false;

  /**
   * Enables the per-cell filter row — defaults to false (behavior of existing screens is
   * UNCHANGED). When true, a "Filter row" button appears in the toolbar; the row's open/closed
   * state is stored in the user layout, filter VALUES are not persisted (see WeGridLayout).
   * Filtering always operates on the LOADED ROWS (the `data` input) — see README "Filter row".
   */
  @Input() filterRow = false;

  /**
   * Adds grouping + "filter by this value" + "show all columns" options to the column
   * header/cell context menu and attaches a right-click listener to cells — defaults to false.
   * While false, cells keep the browser's default right-click menu working exactly as before.
   */
  @Input() grouping = false;

  // ─── Export / import ─────────────────────────────────────────────────
  /**
   * Formats offered by the toolbar's export buttons — empty (the default) hides the whole group,
   * so existing grids are unchanged. The export always covers the LOADED rows in their current
   * order, after the client-side filter and sort, and only the columns the user currently has
   * visible (a hidden column is not exported). When rows are selected, only those are exported.
   */
  @Input() exportFormats: WeGridExportFormat[] = [];

  /** Export file name without an extension — defaults to `gridKey` */
  @Input() exportFileName?: string;

  /**
   * Who produces the file — same 'auto' logic as sortMode/filterMode. 'auto': while serverSide=true
   * AND (exportRequest) is bound, the grid does NOT generate a file, it only emits the request so
   * the backend can export the FULL result set rather than the loaded page. 'client' always
   * generates locally, 'server' always delegates.
   */
  @Input() exportMode: 'auto' | 'client' | 'server' = 'auto';

  /** Formats the toolbar's import button accepts — empty (the default) hides the button */
  @Input() importFormats: WeGridImportFormat[] = [];

  // ─── Row editing (create / update / delete) ──────────────────────────
  /**
   * `'row'` edits in place; `'form'` opens a modal form for both editing and "Add row". The events,
   * the `done` callback and the validation are the same in both modes.
   */
  @Input() editMode: WeGridEditMode = 'row';

  /** Enables inline row editing — adds an edit button to each row's action cell */
  @Input() editable = false;

  /** Adds an "Add row" toolbar button that opens an empty draft row at the top of the table */
  @Input() allowAdd = false;

  /** Adds a delete button to each row's action cell */
  @Input() allowDelete = false;

  /** Whether deleting asks for confirmation first — turn off to run your own dialog before the event */
  @Input() confirmDelete = true;

  /** Adds a toolbar button that only emits (refresh) — the consumer decides what reloading means */
  @Input() showRefresh = false;

  /** Field values a newly created draft row starts from */
  @Input() newRowTemplate?: Partial<T>;

  /**
   * On an `editable` grid, clicking a cell makes it the paste target and Ctrl+V writes a range
   * copied from Excel or Google Sheets across the editable columns, starting there. Rows that run
   * past the last row become new rows when `allowAdd` is on. Turn off to keep paste out entirely.
   */
  @Input() allowPaste = true;

  /**
   * Adds a Views button to the toolbar: the user saves the current columns, filters, sort and
   * grouping under a name, switches between them, and copies a link that opens the grid in that
   * view. Views are stored through the layout store under `<gridKey>::views`.
   */
  @Input() savedViews = false;

  /**
   * When true, a click, double click or right click that starts on an interactive element inside a
   * row — a button, an input, a link, anything matching `WE_GRID_INTERACTIVE_SELECTOR` or marked
   * `data-we-grid-ignore` — stays with that element: no `(rowClick)` / `(rowDblClick)`, no grid cell
   * menu, and the browser's own context menu keeps working. `data-we-grid-allow` opts an element
   * back in. Defaults to false (every click reaches the row, as before).
   */
  @Input() ignoreInteractiveTargets = false;

  /**
   * Builds the right-click menu of a data row. A right click on a row that is not selected selects
   * it first; the ContextMenu key and Shift+F10 open the menu for the row that holds focus. `null` or
   * an empty array leaves the browser's own menu (and, with `grouping`, the column menu of the cell).
   * Group, summary and detail rows never call it.
   */
  @Input() rowContextMenu?: WeGridRowMenuFn<T>;

  /**
   * Lets the user select a block of cells — press and drag, Shift+click, or the arrow keys (with
   * Shift to grow the block) on a focused row. Ctrl+C copies the block as tab-separated text, a right
   * click offers Copy, Copy with headers and Export ahead of any `rowContextMenu` items, and the
   * footer shows the count, sum, average, min and max of its numbers. Off by default.
   */
  @Input() cellSelection = false;

  /**
   * Rows held above the data rows, below the header — a target line, a "this month" total. They are
   * not sorted, filtered, paged, grouped or selected; cell templates, formatters and format rules
   * apply. In a `maxHeight` grid they stay in view while the rows scroll. Not exported.
   */
  @Input() pinnedTopRows: T[] = [];
  /** Rows held below the data rows, above the summary row — see `pinnedTopRows` */
  @Input() pinnedBottomRows: T[] = [];

  /**
   * Bump this when state the rows are drawn from changes outside `data` — a Map of unsaved
   * decisions, say. Any change (`!==`) makes the grid re-evaluate `rowClass` and the cell templates
   * without rebuilding them, so an input inside a template keeps its focus. Use a counter or a
   * Symbol: a new object literal on every change detection would refresh on every cycle.
   */
  @Input() rowStateVersion?: unknown;

  /**
   * Upper bound of the scrolling area — a px number or any CSS length (`'calc(100vh - 330px)'`).
   * Given, the grid scrolls vertically inside itself with the header (and the filter row) stuck to
   * the top and the summary row to the bottom. Left out, the grid grows with its rows, as before.
   */
  @Input() maxHeight?: number | string;

  /** Lower bound of the scrolling area — keeps an empty or loading grid from collapsing */
  @Input() minHeight?: number | string;

  /**
   * Renders only the rows in view (plus a few on each side), so a grid of hundreds of thousands of
   * rows scrolls like one of fifty. Needs a bounded height — `maxHeight`, or 600px when that is
   * left out. Rows of very different heights (wrapped text, open details) make the scrollbar
   * approximate; the rows themselves stay correct.
   */
  @Input() virtualScroll = false;

  /**
   * Renders only the unpinned columns near the horizontal viewport (plus WE_GRID_COLUMN_OVERSCAN_PX
   * on each side); the ones left out are stood in for by one empty spacer cell per side, so the
   * table keeps its full width. Pinned columns are always rendered. For grids of a hundred columns
   * and more; works with or without `virtualScroll`.
   */
  @Input() virtualColumns = false;

  /** Row height in px used by `virtualScroll`; measured from the rendered rows when left out */
  @Input() rowHeight?: number;

  /**
   * Where the rows come from instead of `data`: the grid asks for the window in view only, so the
   * result can be far larger than the browser could hold as row objects — `WeGridColumnStore` keeps
   * tens of millions in memory, a remote source any number. Sorting, filters and the search box are
   * handed to the source; virtual scrolling is on. Grouping, trees and `scrollToRow` don't apply,
   * the summary row shows `summaryValues`, and "Export all" loads the whole result from the source.
   */
  @Input() dataSource?: WeGridDataSource<T> | null;

  /**
   * `'full'`: record count and pager (the default). `'count'`: the record count only. `'none'`: no
   * footer. Display only — on a `serverSide` grid hiding the pager leaves no way to change pages.
   */
  @Input() footer: 'full' | 'count' | 'none' = 'full';

  /**
   * `'auto'`: the toolbar is drawn as before. `'none'`: no toolbar at all — the features behind its
   * buttons (filterRow, exportFormats, savedViews, showRefresh, allowAdd …) still work, but have
   * no button; drive them from your own controls (`openColumnsMenu`, `toggleFilterRow`, `exportAs` …).
   */
  @Input() toolbar: 'auto' | 'none' = 'auto';

  /**
   * `'always'`: the column menu button shows on every header (the default). `'hover'`: it shows
   * only while the pointer is over the header or focus is inside it — it keeps its place, stays
   * reachable by keyboard, and stays visible on touch screens.
   */
  @Input() headerMenuButton: 'always' | 'hover' = 'always';

  /**
   * Turns on tree mode: `data` holds the root rows and this returns a row's children (empty,
   * null or undefined for a leaf). Children are drawn in the same columns as their parent,
   * indented and collapsible. `trackByField` must be unique across every level.
   */
  @Input() treeChildren?: (row: T) => readonly T[] | null | undefined;

  /** Field of the column that carries the indentation and the toggle — defaults to the first visible unpinned column */
  @Input() treeColumn?: string;

  /** `'inline'`: the grid draws the toggle and the indentation. `'none'`: a cell template does, from `ctx.tree` and `toggleTreeNode` */
  @Input() treeToggle: 'inline' | 'none' = 'inline';

  /** Indentation per tree level, in px */
  @Input() treeIndentPx = 16;

  /** Which rows start open: false (none), true (all), or a number n (levels below n) */
  @Input() treeDefaultExpanded: boolean | number = false;

  /**
   * false: a row that leaves `data` loses its open/closed state. true: the state is kept, so a row
   * an outside filter took away comes back the way the user left it. See `treeStateRetainLimit`.
   */
  @Input() treeRetainState = false;

  /** With `treeRetainState`: how many keys of rows missing from `data` are remembered — beyond it the earliest to go are forgotten first */
  @Input() treeStateRetainLimit = 5000;

  /** Rows the summary row adds up in tree mode — the roots (no double counting), only leaves, or every row */
  @Input() treeSummaryLevel: 'root' | 'leaf' | 'all' = 'root';

  /**
   * `'column'`: the expand arrow column opens the detail (the default). `'none'`: no arrow column
   * at all — open the detail from your own control with `toggleRowDetail` / `openRowDetail`, and
   * bind `detailId(row)` to its `aria-controls`.
   */
  @Input() detailTrigger: 'column' | 'none' = 'column';

  /** Keeps the detail content in view while the table scrolls sideways — it sticks to the left edge of the scroll area */
  @Input() detailSticky = false;

  /** With `detailSticky`: the largest width of the detail content, px or a CSS length (`'min(960px, 70vw)'`). Defaults to the scroll area's width */
  @Input() detailMaxWidth?: number | string;

  /** Whether a row has a detail at all — rows answering false get no arrow and can't be opened. Defaults to every row */
  @Input() canExpandRow?: (row: T) => boolean;

  /** `'once'`: mounted on first open, hidden when closed (the default). `'whileOpen'`: removed when closed and created fresh on every open */
  @Input() detailMount: 'once' | 'whileOpen' = 'once';

  /**
   * Groups the rows by these fields, outermost first — the same as the user picking "Group by this
   * field" and then "Add to grouping". Applies whenever the input changes; the user can still change
   * the grouping from the menu while `grouping` is on.
   */
  @Input() groupBy?: string[] | null;

  /**
   * Where group summaries appear: `'header'` in the group header line (the default), `'footer'`
   * in a row closing each expanded group with every value under its column, or `'both'`.
   */
  @Input() groupSummaryPosition: 'header' | 'footer' | 'both' = 'header';

  /** Adds up every numeric column in groups, without picking a summary per column — `groupSummary` or `summary` still win */
  @Input() groupAutoSummary = false;

  /**
   * Fits every column without an explicit width (neither `width` on its definition nor one in the
   * saved layout) to its content once, when the first rows arrive. Paging doesn't refit, so the
   * columns don't jump; a saved or dragged width always wins.
   */
  @Input() autoFitColumns = true;
  /** Zebra rows — every other row tinted with `--we-grid-stripe-bg`. With `formatting` on the user can switch it from the menu. */
  @Input() striped = false;
  /**
   * Cell borders, like a spreadsheet's gridlines: `'horizontal'` (the default) draws a line under
   * every row, `'vertical'` one between every column, `'both'` boxes every cell and `'none'` draws
   * none. Header, filter, summary and group-footer cells follow the vertical lines so columns line up.
   */
  @Input() gridLines: WeGridLines = 'horizontal';
  /** How the cell borders are drawn. Their colour is `--we-grid-gridline-color`. */
  @Input() gridLineStyle: WeGridLineStyle = 'solid';
  /** Thickness of the cell borders in pixels — 1 thin, 2 medium, 3 thick */
  @Input() gridLineWidth = 1;
  /**
   * Offers a Cell lines submenu in the column menu, where the user picks the lines, their style and
   * thickness. The choice is saved with the layout and with saved views; Reset layout goes back to
   * the inputs above.
   */
  @Input() gridLinesMenu = true;
  /**
   * Lets the user format the grid like a spreadsheet: a Format panel in the column menu (bold,
   * colours, conditional formatting rules, colour scales, data bars) and a Zebra rows switch. Their
   * choices are saved with the layout and with saved views.
   */
  @Input() formatting = false;
  /**
   * Conditional formatting rules the grid starts with — see WeGridFormatRule. Once the user edits
   * the rules in the Format panel, their list is saved and replaces this one.
   */
  @Input() formatRules: WeGridFormatRule[] = [];
  /**
   * Lets the user add their own computed columns from the column menu ("Add formula column…") with
   * Excel formulas over the other columns. They are saved with the layout and with saved views.
   */
  @Input() allowFormulaColumns = false;
  /**
   * Macros the grid offers — named scripts of steps (sort, filter, group, highlight, set values,
   * export …) the user runs from the Macros panel or a toolbar button. See docs/macros.md.
   */
  @Input() macros: WeGridMacro[] = [];
  /** Lets the user write, record, edit and pin their own macros; they are saved with the layout */
  @Input() allowMacros = false;
  /** Your own TypeScript steps, called from a script with `RUN name` */
  @Input() macroCommands: Record<string, WeGridMacroCommand<T>> = {};
  /**
   * A search box in the toolbar that finds text in every visible column, as the user types. On a
   * server-side grid with server filtering (or with `(searchChange)` bound) the text is handed to
   * you instead and the rows are left alone.
   */
  @Input() search = false;
  @Input() searchDebounceMs = 250;

  @Output() pageChange = new EventEmitter<WeGridPageChange>();
  @Output() sortChange = new EventEmitter<WeGridSortChange>();
  @Output() rowClick = new EventEmitter<WeGridRowClickEvent<T>>();
  @Output() rowDblClick = new EventEmitter<WeGridRowClickEvent<T>>();
  /** A click on a data cell, before the row's `rowClick` — same interactive-target rule as `rowClick` */
  @Output() cellClick = new EventEmitter<WeGridCellClickEvent<T>>();
  /** A leaf item of the `rowContextMenu` menu was chosen — after its own `action`, if any */
  @Output() rowMenuItemClick = new EventEmitter<WeGridRowMenuItemClickEvent<T>>();
  /** The selected block of cells (`cellSelection`) changed — null once it is cleared */
  @Output() cellRangeChange = new EventEmitter<WeGridCellRange<T> | null>();
  @Output() selectionChange = new EventEmitter<T[]>();
  @Output() layoutChange = new EventEmitter<WeGridLayout>();
  /**
   * Emits the list of active filters whenever the filter row, a filter popover or a checklist
   * changes (debounced — see `filterDebounceMs`). The default behavior is ENTIRELY client-side (no
   * request is sent to the backend); screens with serverSide=true can listen to this event and
   * trigger their own backend query if they want — see docs/server-side.md.
   *
   * The payload IS the `WeGridColumnFilterState[]` it has always been; it additionally carries
   * `resetPage`, which is true when the filter set really changed and the reload therefore belongs
   * on page 1. The grid never emits `(pageChange)` alongside it, so a screen that sets `page = 1`
   * on `resetPage` issues exactly one request.
   */
  @Output() filterChange = new EventEmitter<WeGridFilterChangeEvent>();
  /** Emitted when the grouping field changes (a group was selected/cleared) — fired on click, no debounce needed */
  @Output() groupChange = new EventEmitter<string | null>();
  /** Every grouping change, with all levels — `groupChange` keeps reporting only the outermost field */
  @Output() groupFieldsChange = new EventEmitter<string[]>();

  /**
   * Emitted for every export, carrying both the rows and the fully built table. On a serverSide
   * grid where this is bound, the grid produces no file itself — see `exportMode`.
   */
  @Output() exportRequest = new EventEmitter<WeGridExportRequest<T>>();

  /**
   * Emitted after an imported file has been parsed and mapped onto the columns. The grid does NOT
   * add the rows to `data` — the consumer owns the data and decides what to do (post them to the
   * backend, show a preview, merge them).
   */
  @Output() importData = new EventEmitter<WeGridImportResult<T>>();

  /** A draft row was submitted — call `event.done(true)` once the backend accepted it */
  @Output() rowCreate = new EventEmitter<WeGridRowEditEvent<T>>();

  /** An existing row was edited — call `event.done(true)` once the backend accepted it */
  @Output() rowUpdate = new EventEmitter<WeGridRowEditEvent<T>>();

  /** A row's delete button was confirmed — call `event.done(true)` once the backend accepted it */
  @Output() rowDelete = new EventEmitter<WeGridRowDeleteEvent<T>>();
  /**
   * A spreadsheet range was pasted onto the grid — call `event.done(true)` once it is saved. When
   * nothing is bound, the grid writes the values onto the loaded rows itself, like the row editor.
   */
  @Output() rowsPaste = new EventEmitter<WeGridRowsPasteEvent<T>>();
  /**
   * "Copy link" in the Views panel. Unbound, the grid copies the current page's URL with the view
   * in a `we-grid-view-<gridKey>` query parameter, which it reads back on load; bound, the grid
   * only emits and the consumer builds the link.
   */
  @Output() viewShare = new EventEmitter<WeGridViewShareEvent>();
  /** A tree row was opened or closed — by its toggle (`'user'`) or by a method call (`'api'`) */
  @Output() treeExpandChange = new EventEmitter<WeGridTreeExpandEvent<T>>();
  /** A row's detail opened or closed — by the arrow column (`'user'`) or a method call (`'api'`) */
  @Output() detailToggle = new EventEmitter<WeGridDetailToggleEvent<T>>();

  /** The toolbar's refresh button was pressed — reloading is entirely the consumer's business */
  @Output() refresh = new EventEmitter<void>();
  /** After a macro ran — with the problems it met, if any */
  @Output() macroRun = new EventEmitter<{ macro: WeGridMacro; errors: WeGridMacroError[] }>();
  /** The search box's text, debounced — for searching on the server */
  @Output() searchChange = new EventEmitter<string>();

  @ContentChildren(WeGridCellDirective) cellTemplateDirectives!: QueryList<WeGridCellDirective<T>>;
  @ContentChild(WeGridRowDetailDirective) rowDetailDirective?: WeGridRowDetailDirective<T>;
  @ContentChildren(WeGridHeaderDirective) headerTemplateDirectives!: QueryList<WeGridHeaderDirective>;
  @ContentChild(WeGridEmptyDirective) emptyDirective?: WeGridEmptyDirective;
  @ViewChild('headerHintTpl') headerHintTemplate?: TemplateRef<{ $implicit: string; id: string }>;
  @ViewChild('scrollArea') scrollAreaRef?: ElementRef<HTMLElement>;
  @ViewChild('gearButton') gearButtonRef?: ElementRef<HTMLElement>;
  @ViewChild('importFileInput') importFileInputRef?: ElementRef<HTMLInputElement>;

  internalColumns: WeGridInternalColumn<T>[] = [];
  renderColumns: WeGridInternalColumn<T>[] = [];
  /**
   * The columns the template draws: `renderColumns` itself, or under `virtualColumns` the window of
   * it with a spacer (`isColPad`) in place of each run of unpinned columns left out.
   */
  viewColumns: WeGridInternalColumn<T>[] = [];
  // Stand-ins, not columns: only `field` (the track key) and `width` (the skipped columns' sum) are read
  private readonly colPadStart = { field: '\u0000we-grid-pad-start', width: 0, headerGroup: null } as unknown as WeGridInternalColumn<T>;
  private readonly colPadEnd = { field: '\u0000we-grid-pad-end', width: 0, headerGroup: null } as unknown as WeGridInternalColumn<T>;
  displayData: T[] = [];
  density: WeGridDensity = 'normal';
  /** The user's zebra choice and rules — undefined until they make one, so the inputs decide */
  private userStriped: boolean | undefined;
  /** Cell borders the user picked from the menu — empty means the inputs decide */
  private userGridLines: Pick<WeGridLayout, 'gridLines' | 'gridLineStyle' | 'gridLineWidth'> = {};
  /** The chart dialog's look as the user last left it — saved with the layout */
  private userChartSettings: WeGridChartSettings | undefined;
  private userFormatRules: WeGridFormatRule[] | undefined;
  /** Formula columns the user added — see allowFormulaColumns */
  userFormulaColumns: WeGridFormulaColumn[] = [];
  /** The formula dialog: null when closed, `{}` for a new column, the column when editing */
  formulaDialog: { column: WeGridFormulaColumn | null; fieldNames: string[]; usedFields: string[] } | null = null;
  private formulaValues = new WeakMap<object, Map<string, unknown>>();
  private readonly formulaEvaluating = new Set<string>();
  /** A loop was met while the current chain of formula columns was worked out */
  private formulaCycle = false;
  /** Macros the user wrote or recorded — see allowMacros */
  userMacros: WeGridMacro[] = [];
  macrosPanelOpen = false;
  /** The macro editor: null when closed */
  macroDialog: { macro: WeGridMacro | null; script: string } | null = null;
  /** While recording: the grid as it was when recording started, plus steps the diff can't see */
  private recording: { before: WeGridSavedView; extra: WeGridMacroStep[] } | null = null;
  macroRunning = false;
  /** What the toolbar search box holds — applied after `searchDebounceMs` */
  searchInput = '';
  searchText = '';
  private readonly search$ = new Subject<string>();
  /** Field whose Format panel is open */
  formatPanelField: string | null = null;
  private formatCache: { items: unknown; rules: unknown; columns: unknown; map: Map<T, Record<string, WeGridCellCss>> } | null = null;
  selectedKeys = new Set<unknown>();
  /** Keys of expanded rows — NOT persisted, resets when the page changes */
  expandedKeys = new Set<unknown>();
  /**
   * A row is added here the first time it's expanded, and is NEVER removed again even after it's
   * collapsed — see the note on `toggleRowExpand`: the detail content is mounted with `@if` only
   * once (on first expansion), subsequent toggles use `[hidden]`. This works around a behavior
   * observed reproducibly in this environment's test setup: once an `@if`/`*ngIf` view has become
   * true, transitioning back to false does NOT remove it from the DOM again — only the very first
   * false→true transition is reliable.
   */
  private readonly mountedDetailKeys = new Set<unknown>();
  readonly skeletonRows = Array.from({ length: 6 }, (_, i) => i);
  readonly expandColWidth = 32;

  // ─── Filter row state ────────────────────────────────────────────────
  /** Whether the filter row is open — only togglable from the toolbar while `filterRow=true` */
  filterRowVisible = false;
  /** field → that column's current filter state; a column the user never touched is absent from the Map entirely */
  readonly filterState = new Map<string, WeGridColumnFilterState>();

  // ─── Grouping state ──────────────────────────────────────────────────
  /** Every field grouped by, outermost first — empty while grouping is off */
  groupFields: string[] = [];

  /** The outermost grouping field — null means grouping is off. Setting it groups by that one field */
  get groupField(): string | null {
    return this.groupFields[0] ?? null;
  }

  set groupField(field: string | null) {
    this.groupFields = field ? [field] : [];
  }
  /** null means the template renders the old (ungrouped) rows — see we-grid.component.html */
  groupedSections: WeGridGroupSection<T>[] | null = null;
  /** Collapsed group keys — preserves the user's open/closed preference even as displayData refreshes */
  private readonly groupCollapsedKeys = new Set<string>();

  /** What the body renders, in order — rows and group headers; see WeGridRenderItem */
  renderItems: WeGridRenderItem<T>[] = [];
  /** The slice of `renderItems` in the DOM — all of it unless `virtualScroll` is on */
  visibleItems: WeGridRenderItem<T>[] = [];
  /** Index of `visibleItems[0]` in `renderItems` */
  virtualStart = 0;
  /** Heights of the spacer rows standing in for the items above and below `visibleItems` */
  virtualPadTop = 0;
  virtualPadBottom = 0;
  /** Average px of the first measured data rows — the height assumed for items not drawn yet; 0 until then */
  private virtualEstimatePx = 0;
  /** Each item's top edge, from measured heights where known and the estimate elsewhere */
  private readonly virtualHeights = new WeGridVirtualHeights();
  /** Measured item heights (a row with its detail row) by track key — survives sorting and filtering */
  private virtualMeasured = new Map<unknown, number>();
  /** `renderItems` changed since `virtualHeights` was laid out */
  private virtualHeightsStale = true;
  /** Scroll position in unscaled px — differs from scrollTop once the list outgrows WE_GRID_MAX_SCROLL_PX */
  private virtualPos = 0;
  /** One stable track token per group key, so a group header keeps its DOM across refreshes */
  private readonly groupTrackTokens = new Map<string, object>();

  // ─── Tree state (treeChildren) ───────────────────────────────────────
  /** Keys of the rows the user (or the API) opened — survives new `data` arrays, cleared on a page change */
  readonly treeExpandedKeys = new Set<unknown>();
  /** Keys already seen, so `treeDefaultExpanded` applies to a row once, not on every refresh */
  private readonly treeKnownKeys = new Set<unknown>();
  /** Rows the user closed although an active filter holds them open — forgotten when the filters change */
  private readonly treeFilterClosedKeys = new Set<unknown>();
  /** With `treeRetainState`: keys kept although their row left `data`, in the order they left */
  private readonly treeRetainedKeys = new Set<unknown>();
  private treeModel: WeGridTreeModel<T> | null = null;
  private treeModelSource: { data: T[]; children: unknown } | null = null;
  /** The filtered and sorted tree the visible rows are flattened from */
  private treeFiltered: WeGridFilteredNode<T>[] = [];
  /** Every row's tree info — for the visible rows and the collapsed ones alike */
  private readonly treeInfoByRow = new Map<T, WeGridTreeInfo<T>>();
  /** The visible tree rows, in render order */
  treeNodes: WeGridTreeNode<T>[] = [];
  private treeFilterSignature = '';
  private treeColumnField: string | null = null;
  private readonly treeWarnings = new Set<string>();

  private readonly destroy$ = new Subject<void>();
  private readonly layoutSave$ = new Subject<void>();
  /** The filter row applies LOCALLY on every keystroke instantly; this subject only debounces the
   * OUTGOING (filterChange) event by 400ms — if the consumer binds it to the backend, it won't fire one request per keystroke. */
  private readonly filterEmit$ = new Subject<void>();
  /** Ends a pending `filterEmit$` debounce window right away — see resetLayout */
  private readonly filterEmitFlush$ = new Subject<void>();
  private readonly cellTemplateMap = new Map<string, TemplateRef<WeGridCellContext<T>>>();
  private readonly measureCanvas: HTMLCanvasElement | null = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  private clientSort: { field: string; direction: WeGridSortDirection } | null = null;
  /** Columns sorted after the first one (Shift+click), client-side sorting only */
  thenBy: { field: string; direction: 'asc' | 'desc' }[] = [];
  private overlayRef: OverlayRef | null = null;
  /** The filter popover opened from a column header's funnel icon — a SEPARATE overlay, independent from the header menu; the two never stay open at once */
  private filterOverlayRef: OverlayRef | null = null;
  private filterPopoverComponentRef: ComponentRef<WeGridFilterPopoverComponent> | null = null;
  /** Which column's popover was opened by clicking its funnel icon, so a second click on the same icon toggles it closed */
  filterPopoverOpenField: string | null = null;
  /** The column behind the open popover — kept so a `data` change can refresh an open checklist's values */
  private filterPopoverColumn: WeGridInternalColumn<T> | null = null;
  /** Search requests of the open provider-backed checklist — null while no such checklist is open */
  private checklistRequest$: Subject<{ search: string | null; debounce: boolean }> | null = null;
  /** The term the open checklist last asked the provider for, so Retry repeats exactly that request */
  private checklistSearch: string | null = null;
  /** Ends the open checklist's request stream when its popover closes */
  private readonly filterPopoverClosed$ = new Subject<void>();
  /**
   * field → (value key → readable label) of every checklist value seen so far. A picked value that
   * the next page no longer contains still has to render with its own label, both in the list and
   * on the filter chip, and by then there is no row left to run `displayValue` against.
   */
  private readonly checklistLabels = new Map<string, Map<string, string>>();
  /** Signature of the last emitted filter set — drives `resetPage` on the (filterChange) payload */
  private lastEmittedFilterSignature: string | null = null;
  /** A warning is logged once per field — doesn't spam the console every time the menu is opened */
  private readonly warnedNumericCustomFields = new Set<string>();
  /** Same once-per-field rule for a `filterOperators` list that shares nothing with the column type */
  private readonly warnedFilterOperatorFields = new Set<string>();
  /** Same once-per-field rule for a checklist whose provider is missing or can't apply */
  private readonly warnedChecklistSourceFields = new Set<string>();
  /** Columns whose checklist the provider declined (emitted null) — they filter with operators from then on */
  private readonly checklistUnsupportedFields = new Set<string>();

  // ─── Row editing state ───────────────────────────────────────────────
  /** The user's saved views, see `savedViews` */
  views: WeGridSavedView[] = [];
  viewsPanelOpen = false;
  newViewName = '';
  /** Name of the view last applied or saved — shown on the Views button */
  activeViewName: string | null = null;
  /** A view link is applied once, on the first layout load, not again on every reload of the layout */
  private sharedViewChecked = false;
  /**
   * The view a shared link carries, held until the user applies or ignores it — a link must not be
   * able to filter rows away or rename headers behind the user's back
   */
  pendingSharedView: WeGridSavedView | null = null;
  /** What the pending shared view changes, one line per kind — its filters, renamed headers, added columns */
  pendingSharedViewDetails: string[] = [];

  /**
   * The paste target cell — set by a click on an editable grid, see `allowPaste`. Held by row key,
   * so it stays put when the consumer answers a paste by replacing the row objects.
   */
  activeCell: { key: unknown; field: string } | null = null;

  /** The row currently being edited or created — null while nothing is in edit mode */
  edit: WeGridEditState<T> | null = null;
  /** Row keys whose delete is waiting on the consumer's `done` callback */
  readonly deletingKeys = new Set<unknown>();

  /**
   * The single strip under the toolbar used to report the outcome of an import, a failed commit or
   * a failed delete. One mechanism rather than three: these are all "something the user just asked
   * for finished this way" messages, and only the most recent one is worth showing.
   */
  notice: { text: string; error: boolean } | null = null;

  constructor(
    private readonly overlay: Overlay,
    private readonly cdr: ChangeDetectorRef,
    private readonly elementRef: ElementRef<HTMLElement>,
    private readonly ngZone: NgZone,
    private readonly sanitizer: DomSanitizer,
    @Inject(WE_GRID_LAYOUT_STORE) private readonly layoutStore: WeGridLayoutStore,
    @Inject(WE_GRID_LOCALE) readonly locale: WeGridLocale,
    @Inject(WE_GRID_ICONS) private readonly icons: WeGridIcons,
    @Inject(WE_GRID_EXPORTER) private readonly exporter: WeGridExporter,
    @Inject(WE_GRID_IMPORT_PARSER) private readonly importParser: WeGridImportParser,
    private readonly viewContainerRef: ViewContainerRef,
    private readonly injector: Injector
  ) {}

  icon(key: string): SafeHtml {
    return weGridSafeIcon(this.sanitizer, this.icons, key);
  }

  /** `emptyMessage` input if given, otherwise the current locale's default */
  get resolvedEmptyMessage(): string {
    return this.emptyMessage || this.locale.emptyMessage;
  }

  /**
   * Whether sorting is really happening on the server. While 'auto', whether (sortChange) has a
   * subscriber is the criterion — if the template wrote `(sortChange)="..."`, the EventEmitter's
   * `observed` becomes true.
   */
  get isServerSort(): boolean {
    if (!this.serverSide || this.sortMode === 'client') return false;
    return this.sortMode === 'server' || this.sortChange.observed;
  }

  /** Whether the search box's text goes to the server instead of filtering the loaded rows */
  get isServerSearch(): boolean {
    return this.serverSide && (this.isServerFilter || this.searchChange.observed);
  }

  onSearchInput(text: string): void {
    this.searchInput = text;
    this.search$.next(text);
  }

  /** Searches every visible column now — what the toolbar box does after its debounce */
  setSearch(text: string): void {
    const next = text.trim();
    this.searchInput = text;
    if (next === this.searchText) return;
    this.searchText = next;
    this.searchChange.emit(next);
    this.refreshDisplayData();
    this.cdr.markForCheck();
  }

  clearSearch(): void {
    this.searchInput = '';
    this.setSearch('');
  }

  /** Rows whose shown text in any visible column contains every word of `text`, case-insensitively */
  private searchRows(rows: T[], text: string): T[] {
    const intl = this.locale.intlLocale;
    const words = weGridFoldCase(text, intl).split(/\s+/).filter(Boolean);
    const columns = this.renderColumns;
    // Only a formatter reads the row, so other columns format each distinct value once — a million rows
    // formatted every cell on every keystroke
    const caches = columns.map((c) => (c.formatter ? null : new Map<unknown, string>()));
    const cellText = (row: T, i: number): string => {
      const cache = caches[i];
      if (!cache) return weGridFoldCase(this.formatCell(row, columns[i]), intl);
      const value = this.cellValue(row, columns[i]);
      if (value !== null && typeof value === 'object') return weGridFoldCase(this.formatCell(row, columns[i]), intl);
      let lowered = cache.get(value);
      if (lowered === undefined) {
        lowered = weGridFoldCase(this.formatCell(row, columns[i]), intl);
        cache.set(value, lowered);
      }
      return lowered;
    };
    // shortcut: a number or date column (no formatter) is skipped for a word with a character none of
    // its first 256 cells shows — formatting every price for "selin" was most of the time; sample every
    // distinct value instead if a format's characters ever vary beyond that
    const charsets = columns.map((c, i) => {
      const kind = weGridValueKind(c.type);
      if (c.formatter || (kind !== 'number' && kind !== 'date')) return null;
      const chars = new Set('0123456789');
      for (let r = 0; r < Math.min(256, rows.length); r++) for (const ch of cellText(rows[r], i)) chars.add(ch);
      return chars;
    });
    const searchable = words.map((w) => columns.map((_, i) => !charsets[i] || Array.from(w).every((ch) => charsets[i]!.has(ch))));
    return rows.filter((row) => {
      const texts = new Array<string | undefined>(columns.length);
      return words.every((w, k) => columns.some((_, i) => searchable[k][i] && (texts[i] ??= cellText(row, i)).includes(w)));
    });
  }

  /** Whether filtering is really happening on the server — see isServerSort */
  get isServerFilter(): boolean {
    if (!this.serverSide || this.filterMode === 'client') return false;
    return this.filterMode === 'server' || this.filterChange.observed;
  }

  get currentSort(): { field: string; direction: WeGridSortDirection } | null {
    if (this.isServerSort) {
      return this.sortField ? { field: this.sortField, direction: this.sortDirection } : null;
    }
    return this.clientSort;
  }

  /**
   * serverSide=true but the grid is sorting on its own — meaning only the LOADED PAGE was sorted.
   * The sort counterpart of the "only this page is searched" filter warning.
   */
  get isSortingPageOnly(): boolean {
    return this.serverSide && !this.isServerSort && !!this.clientSort;
  }

  /**
   * `table-layout:fixed` only fixes column sizes from the first row's widths in the browser, but
   * the table doesn't shrink itself with `width:auto` (confirmed in Chromium: after a resize that
   * narrows a column, the table's overall width isn't updated). So we compute the table's total
   * width here and bind it directly to `<table>`.
   */
  get tableWidthPx(): number {
    return (
      this.expandColWidthPx +
      this.selectColWidthPx +
      this.actionColWidthPx +
      this.renderColumns.reduce((sum, c) => sum + c.width, 0)
    );
  }

  /** Whether the row-action column is rendered at all — it costs a column, so only when it is used */
  get hasRowActions(): boolean {
    return this.editable || this.allowDelete;
  }

  /**
   * Row-action column width in px. It is pinned to the far RIGHT, so it also shifts every
   * right-pinned data column inward (see recomputeRenderColumns) — otherwise the last pinned
   * column would sit underneath the action buttons.
   */
  get actionColWidthPx(): number {
    return this.hasRowActions ? WE_GRID_ACTION_COL_WIDTH : 0;
  }

  /** Selection column width in px — also used when computing pinned-left offsets (recomputeRenderColumns) */
  get selectColWidthPx(): number {
    return this.selectable !== 'none' ? 42 : 0;
  }

  /**
   * Expand/collapse arrow column width in px — sits to the left of even the selection column
   * (leftmost of all). Public because the template binds it for the select-col's [style.left.px].
   */
  get expandColWidthPx(): number {
    return this.showExpandCol ? this.expandColWidth : 0;
  }

  /** The arrow column is drawn for `expandable` grids unless `detailTrigger` is 'none' */
  get showExpandCol(): boolean {
    return this.expandable && this.detailTrigger === 'column';
  }

  /** Total column count for the empty row's colspan and the detail row's single cell */
  get totalColSpan(): number {
    return (
      this.viewColumns.length +
      (this.selectable !== 'none' ? 1 : 0) +
      (this.showExpandCol ? 1 : 0) +
      (this.hasRowActions ? 1 : 0)
    );
  }

  /** The summary row is never rendered when no column has a summary selected — avoids an empty-looking strip */
  get hasSummaryRow(): boolean {
    return this.internalColumns.some((c) => c.summary !== 'none');
  }

  private emptyContextCache: WeGridEmptyContext | null = null;

  /** Context of the `weGridEmpty` template — the same object while nothing in it changed */
  get emptyContext(): WeGridEmptyContext {
    const hasActiveFilters = this.hasActiveFilters;
    const message = hasActiveFilters ? this.locale.noRecordsMatchFilter : this.resolvedEmptyMessage;
    const cached = this.emptyContextCache;
    if (cached && cached.hasActiveFilters === hasActiveFilters && cached.message === message) return cached;
    const state = { hasActiveFilters, clearAllFilters: () => this.clearAllFilters(), message };
    this.emptyContextCache = { $implicit: state, ...state };
    return this.emptyContextCache;
  }

  private toolbarWarned = false;

  private warnToolbarlessFeatures(): void {
    if (this.toolbar !== 'none' || this.toolbarWarned || !isDevMode()) return;
    const features = [
      this.filterRow && 'filterRow',
      this.exportFormats.length > 0 && 'exportFormats',
      this.importFormats.length > 0 && 'importFormats',
      this.savedViews && 'savedViews',
      this.showRefresh && 'showRefresh',
      this.allowAdd && 'allowAdd'
    ].filter(Boolean);
    if (features.length === 0) return;
    this.toolbarWarned = true;
    console.warn(`[we-grid] "${this.gridKey}": toolbar="none" — ${features.join(', ')} still work but have no button; trigger them from your own controls.`);
  }

  /** Whether at least one column has a truly applied (non-empty/default) filter */
  get hasActiveFilters(): boolean {
    for (const f of this.filterState.values()) {
      if (isWeGridFilterActive(f)) return true;
    }
    return false;
  }

  /**
   * While serverSide=true, filtering only operates on the LOADED PAGE — to prevent the user from
   * assuming "I'm searching across all records", this flag drives a warning shown in the active
   * filter chip strip. NOTE: this used to also depend on `filterRowVisible` — since filtering is
   * now primarily done via the header funnel icon, the filter row's open/closed state does NOT
   * affect this warning's visibility any more.
   */
  get isFilteringPageOnly(): boolean {
    if (this.serverSide && this.searchText && !this.isServerSearch) return true;
    return this.serverSide && !this.isServerFilter && this.hasColumnFilters && this.hasActiveFilters;
  }

  /**
   * Whether any column filtering UI exists on this grid at all — either the filter row is enabled,
   * or a column opted into the checklist header filter. Drives the chip strip and the page-scope
   * warning, which used to key off `filterRow` alone.
   */
  get hasColumnFilters(): boolean {
    return this.filterRow || this.internalColumns.some((c) => c.headerFilterMode === 'checklist');
  }

  /**
   * Whether this column's header shows a funnel icon. A checklist column carries its own, so
   * `headerFilterMode: 'checklist'` works without turning the whole filter row on; every other
   * column keeps the previous rule (visible only while `filterRow` is true). A checklist column the
   * provider declined keeps its funnel, now opening the operator filter.
   */
  showFilterIcon(col: WeGridInternalColumn<T>): boolean {
    return col.filterable && (this.filterRow || col.headerFilterMode === 'checklist' || this.checklistUnsupportedFields.has(col.field));
  }

  /** Active filter chips — "Column: value ×" style, shown in the strip above the table (see we-grid.component.html) */
  get activeFilterChips(): { field: string; label: string }[] {
    if (this.filterState.size === 0) return [];
    const chips: { field: string; label: string }[] = [];
    for (const col of this.internalColumns) {
      const filter = this.filterState.get(col.field);
      if (filter && isWeGridFilterActive(filter)) {
        chips.push({
          field: col.field,
          label: weGridFilterChipLabel(
            { type: col.type, format: col.format, minorUnits: col.minorUnits, formatter: col.formatter, header: weGridDisplayHeader(col) },
            filter,
            this.locale,
            (value) => this.checklistValueLabel(col, value)
          )
        });
      }
    }
    return chips;
  }

  /** "how many records" — the backend's overall total when serverSide, otherwise the loaded row count */
  get totalRecordCountForSummary(): number {
    // A data source grid only holds the window — the source's total is the count
    if (this.dataSource) return this.dsTotal;
    return this.serverSide ? this.totalCount : this.displayData.length;
  }

  get totalPagesComputed(): number {
    return Math.max(1, Math.ceil(this.totalCount / Math.max(1, this.pageSize)));
  }

  /**
   * The library-independent equivalent of ngb-pagination's maxSize=5 + rotate behavior — we-grid
   * must not depend on ng-bootstrap (it should work in other projects too), so the page window is
   * computed by hand here. The active page stays centered in the window, clamping at the ends.
   * First/last page numbers not in the window are shown separately by the template (with an
   * ellipsis if needed).
   */
  get pageNumbersComputed(): number[] {
    const total = this.totalPagesComputed;
    const maxSize = 5;
    if (total <= maxSize) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    let start = this.page - Math.floor(maxSize / 2);
    let end = this.page + Math.ceil(maxSize / 2) - 1;
    if (start < 1) {
      end += 1 - start;
      start = 1;
    }
    if (end > total) {
      start -= end - total;
      end = total;
    }
    start = Math.max(start, 1);
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  }

  get allSelected(): boolean {
    const rows = this.selectableRows;
    return rows.length > 0 && rows.every((row) => this.isSelected(row));
  }

  /** Rows "select all" covers — every filtered tree row in tree mode (each selects on its own), otherwise displayData */
  private get selectableRows(): T[] {
    return this.treeActive ? this.treeFilteredRows : this.displayData;
  }

  ngOnInit(): void {
    this.layoutSave$.pipe(debounceTime(500), takeUntil(this.destroy$)).subscribe(() => this.persistLayout());
    // debounce(() => timer(...)) rather than debounceTime(400) so a consumer can change
    // filterDebounceMs at runtime without the grid having to rebuild the subscription.
    this.filterEmit$
      .pipe(
        debounce(() => merge(timer(Math.max(0, this.filterDebounceMs)), this.filterEmitFlush$)),
        takeUntil(this.destroy$)
      )
      .subscribe(() => this.emitFilterChange());
    this.loadLayout();
    if (this.savedViews) this.loadViews();
    this.search$.pipe(debounceTime(Math.max(0, this.searchDebounceMs)), takeUntil(this.destroy$)).subscribe((text) => {
      // A search cleared or replaced while this one waited is not brought back
      if (text === this.searchInput) this.setSearch(text);
    });
    if (typeof document !== 'undefined') {
      // Outside the zone: neither event needs change detection
      this.ngZone.runOutsideAngular(() => {
        document.addEventListener('pointerdown', this.onDocumentPointerDown, true);
        document.addEventListener('copy', this.onDocumentCopy);
      });
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['pinnedTopRows'] || changes['pinnedBottomRows']) && this.scrollAreaRef) this.observePinnedRows();
    if (
      (changes['columns'] && !changes['columns'].firstChange) ||
      (changes['headerFilterMode'] && !changes['headerFilterMode'].firstChange)
    ) {
      this.rebuildColumnsFromDefs();
    }
    if (changes['treeChildren'] && !changes['treeChildren'].firstChange && !this.treeChildren) {
      // Back to flat rows — the tree's open state belongs to the tree
      this.resetTreeState();
    }
    if (changes['gridKey'] && !changes['gridKey'].firstChange) {
      // Another table: its own saved layout, user formatting, formula columns, macros and views apply.
      // shortcut: a layout save still pending from the old key lands under the new one; flush the debounce if that ever matters
      this.userStriped = undefined;
      this.userGridLines = {};
      this.userChartSettings = undefined;
      this.userFormatRules = undefined;
      this.userFormulaColumns = [];
      this.userMacros = [];
      this.loadLayout();
      if (this.savedViews) this.loadViews();
    }
    if (changes['gridKey'] && !changes['gridKey'].firstChange && this.treeActive) {
      // Another record set — the open rows of the previous one mean nothing here
      this.resetTreeState();
    }
    if (changes['toolbar'] && !changes['toolbar'].firstChange) this.closeHeaderMenu();
    if (changes['toolbar'] || changes['exportFormats'] || changes['importFormats'] || changes['savedViews'] || changes['showRefresh'] || changes['allowAdd'] || changes['filterRow']) {
      this.warnToolbarlessFeatures();
    }
    if (changes['treeColumn'] || changes['treeChildren']) this.resolveTreeColumn();
    if (
      (changes['gridKey'] && !changes['gridKey'].firstChange && this.treeActive) ||
      changes['data'] ||
      changes['sortField'] ||
      changes['sortDirection'] ||
      changes['serverSide'] ||
      changes['treeChildren'] ||
      changes['treeDefaultExpanded']
    ) {
      this.refreshDisplayData();
    }
    // A checklist lists the values of the LOADED rows, so a new page has to be reflected in an
    // already open popover — the selection itself lives in the popover and is left alone.
    // A provider-backed list doesn't come from the page, so paging leaves it alone.
    if (
      changes['data'] &&
      this.filterPopoverColumn?.headerFilterMode === 'checklist' &&
      this.checklistSource(this.filterPopoverColumn) === 'loaded'
    ) {
      this.filterPopoverComponentRef?.setInput('options', this.checklistOptionsFor(this.filterPopoverColumn));
    }
    // Expanded rows reset when the page changes — prevents the wrong row from appearing open;
    // expansion is transient UI state, not a persisted layout preference.
    if (changes['page'] && !changes['page'].firstChange) {
      this.expandedKeys.clear();
      this.mountedDetailKeys.clear();
      if (this.treeActive) {
        this.resetTreeState();
        this.refreshDisplayData();
      }
      // An open editor belongs to a row of the page being left — keeping it would attach the
      // draft to whichever row happens to land on the same key on the new page.
      this.edit = null;
    }
    if (changes['rowStateVersion']) {
      this.warnRowStateVersionLiteral(changes['rowStateVersion']);
      this.clearFormulaValues();
    }
    if (changes['detailSticky'] && !changes['detailSticky'].firstChange) this.syncViewportObserver();
    if (changes['dataSource'] && !changes['dataSource'].firstChange) {
      if (!changes['dataSource'].previousValue !== !this.dataSource) {
        this.unbindVirtualScroll();
        this.bindVirtualScroll();
      }
      // The old source's count means nothing for the new one
      this.dsTotal = 0;
      // A `data` change in the same pass has already reloaded through refreshDisplayData
      if (!changes['data']) this.refreshDisplayData();
    }
    if (changes['virtualScroll'] && !changes['virtualScroll'].firstChange) {
      this.unbindVirtualScroll();
      this.bindVirtualScroll();
    }
    if (changes['virtualColumns'] && !changes['virtualColumns'].firstChange) {
      this.unbindColumnWindow();
      this.bindColumnWindow();
      this.updateColumnWindow();
    }
    if ((changes['virtualScroll'] || changes['rowHeight']) && !changes['data']) {
      this.updateVirtualWindow();
      if (this.virtualActive) this.scheduleVirtualMeasure();
    }
    if (changes['groupBy'] && this.internalColumns.length > 0) this.setGrouping(this.groupBy ?? [], false);
    if ((changes['groupSummaryPosition'] && !changes['groupSummaryPosition'].firstChange) || changes['groupAutoSummary']) this.rebuildRenderItems();
    if ((changes['canExpandRow'] || changes['rowStateVersion']) && !changes['data']) this.closeDetailsThatCannotExpand();
    if (changes['detailTrigger'] && !changes['detailTrigger'].firstChange && this.internalColumns.length > 0) this.recomputeRenderColumns();
    if ((changes['footer'] || changes['serverSide']) && this.serverSide && this.footer !== 'full' && isDevMode() && !this.footerWarned) {
      this.footerWarned = true;
      console.warn(`[we-grid] "${this.gridKey}": footer="${this.footer}" on a serverSide grid hides the pager — the user can't reach other pages.`);
    }
    // The action column is pinned right, so turning it on or off changes every right-pinned
    // column's offset — without this the pinned columns would sit underneath the buttons.
    if ((changes['editable'] || changes['allowDelete']) && this.internalColumns.length > 0) {
      this.recomputeRenderColumns();
    }
  }

  ngAfterViewInit(): void {
    this.observePinnedRows();
    this.syncViewportObserver();
    this.bindVirtualScroll();
    if (this.virtualActive) this.scheduleVirtualMeasure();
    this.bindColumnWindow();
  }

  ngAfterContentInit(): void {
    this.rebuildCellTemplateMap();
    this.cellTemplateDirectives.changes.pipe(takeUntil(this.destroy$)).subscribe(() => {
      this.rebuildCellTemplateMap();
      this.cdr.markForCheck();
    });
    this.headerTemplateDirectives.changes.pipe(takeUntil(this.destroy$)).subscribe(() => this.cdr.markForCheck());
  }

  ngOnDestroy(): void {
    if (typeof document !== 'undefined') {
      document.removeEventListener('pointerdown', this.onDocumentPointerDown, true);
      document.removeEventListener('copy', this.onDocumentCopy);
      this.endRangeDrag?.();
      this.pinnedObserver?.disconnect();
    }
    this.closeHeaderMenu();
    this.closeFilterPopover();
    this.hideHeaderHint();
    if (this.liveTimer) clearTimeout(this.liveTimer);
    this.unbindVirtualScroll();
    this.unbindColumnWindow();
    this.viewportObserver?.disconnect();
    this.viewportObserver = null;
    this.destroy$.next();
    this.destroy$.complete();
  }

  trackByRow = (row: T): unknown => this.rowKey(row);

  // ─── Layout loading / merging ─────────────────────────────────────────
  private loadLayout(): void {
    this.layoutStore
      .load(this.gridKey)
      .pipe(takeUntil(this.destroy$))
      .subscribe((saved) => {
        const merged = mergeGridLayout(this.columnDefs, saved, this.layoutVersion, this.headerFilterMode);
        this.internalColumns = merged.columns;
        if (merged.density) this.density = merged.density;
        this.filterRowVisible = merged.filterRowVisible ?? false;
        this.userStriped = merged.striped;
        this.userGridLines = merged.gridLines;
        this.userChartSettings = merged.chart;
        this.userFormatRules = merged.formatRules;
        if (merged.formulaColumns?.length) this.applyFormulaColumns(merged.formulaColumns, saved);
        this.userMacros = merged.macros ?? [];
        this.recomputeRenderColumns();
        if (this.groupBy?.length && this.groupFields.length === 0) this.groupFields = this.validGroupFields(this.groupBy);
        this.refreshDisplayData();
        if (!this.sharedViewChecked) {
          this.sharedViewChecked = true;
          // A synchronous store answers inside ngOnInit — the view's (sortChange)/(filterChange)
          // must not reach the consumer while its own template is still being checked.
          void Promise.resolve().then(() => this.applyViewFromUrl());
        }
        this.cdr.markForCheck();
      });
  }

  private rebuildColumnsFromDefs(): void {
    const synthetic: WeGridLayout = {
      gridKey: this.gridKey,
      version: this.layoutVersion,
      density: this.density,
      columns: toColumnLayout(this.internalColumns, this.columnDefs)
    };
    const merged = mergeGridLayout(this.columnDefs, synthetic, this.layoutVersion, this.headerFilterMode);
    this.internalColumns = merged.columns;
    this.recomputeRenderColumns();
  }

  /** Bands over the header row (`headerGroup`); empty when no visible column has one, and then no band row is drawn */
  headerBands: WeGridHeaderBand<WeGridInternalColumn<T>>[] = [];

  private recomputeRenderColumns(): void {
    const visible = this.internalColumns.filter((c) => c.visible).sort((a, b) => a.order - b.order);
    const left = visible.filter((c) => c.pinned === 'left');
    const right = visible.filter((c) => c.pinned === 'right');
    const middle = visible.filter((c) => !c.pinned);

    // Left-pinned columns are laid out cumulatively after the expand arrow (32px if present) and
    // the selection column (42px if present) — otherwise they'd all get left:0 and overlap.
    let leftOffset = this.expandColWidthPx + this.selectColWidthPx;
    for (const col of left) {
      col.pinnedOffset = leftOffset;
      leftOffset += col.width;
    }

    // On the right side, the last-rendered (rightmost) column gets right:0, and each preceding
    // one shifts inward by the cumulative width of the ones after it. The row-action column is
    // itself pinned right at right:0, so the whole stack starts after it.
    let rightOffset = this.actionColWidthPx;
    for (let i = right.length - 1; i >= 0; i--) {
      right[i].pinnedOffset = rightOffset;
      rightOffset += right[i].width;
    }

    this.renderColumns = [...left, ...middle, ...right];
    this.updateColumnWindow();
    this.resolveTreeColumn();
  }

  isColPad(col: WeGridInternalColumn<T>): boolean {
    return col === this.colPadStart || col === this.colPadEnd;
  }

  /**
   * Picks `viewColumns` (see virtualColumns) for the current horizontal scroll position and the
   * header bands over them, so a band over columns partly left out spans only the drawn ones.
   * True when the drawn set changed.
   */
  private updateColumnWindow(): boolean {
    const all = this.renderColumns;
    let next = all;
    let padStart = 0;
    let padEnd = 0;
    if (this.virtualColumns) {
      const area = this.scrollAreaRef?.nativeElement;
      this.windowKey = { scrollLeft: area?.scrollLeft ?? NaN, clientWidth: area?.clientWidth ?? NaN, columns: all };
      const viewport = area?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 0) || 1200;
      // Math.abs: in a right-to-left grid scrollLeft runs from 0 down to negative values
      const from = Math.abs(area?.scrollLeft ?? 0) - WE_GRID_COLUMN_OVERSCAN_PX;
      const to = from + viewport + 2 * WE_GRID_COLUMN_OVERSCAN_PX;
      const left: WeGridInternalColumn<T>[] = [];
      const middle: WeGridInternalColumn<T>[] = [];
      const right: WeGridInternalColumn<T>[] = [];
      // renderColumns is left-pinned, unpinned, right-pinned in that order, so x is each unpinned column's start
      let x = this.expandColWidthPx + this.selectColWidthPx;
      for (const col of all) {
        if (col.pinned === 'right') right.push(col);
        else if (col.pinned === 'left') left.push(col);
        else if (x + col.width <= from) padStart += col.width;
        else if (x >= to) padEnd += col.width;
        else middle.push(col);
        if (col.pinned !== 'right') x += col.width;
      }
      next = [...left, ...(padStart ? [this.colPadStart] : []), ...middle, ...(padEnd ? [this.colPadEnd] : []), ...right];
      const prev = this.viewColumns;
      if (
        prev !== all &&
        padStart === this.colPadStart.width &&
        padEnd === this.colPadEnd.width &&
        prev.length === next.length &&
        prev.every((c, i) => c === next[i])
      ) {
        return false;
      }
    } else if (this.viewColumns === all) {
      return false;
    }
    this.colPadStart.width = padStart;
    this.colPadEnd.width = padEnd;
    this.viewColumns = next;
    this.colIndexes = this.virtualColumns ? new Map(all.map((c, i) => [c, i + 1])) : null;
    this.headerBands = all.some((c) => c.headerGroup) ? weGridHeaderBands(next) : [];
    return true;
  }

  /** What the last window was picked for — a scroll that changed none of it (a vertical one) does no work */
  private windowKey: { scrollLeft: number; clientWidth: number; columns: WeGridInternalColumn<T>[] } | null = null;

  /** Position of each column among all of them (1-based) under virtualColumns, for `aria-colindex` */
  private colIndexes: Map<WeGridInternalColumn<T>, number> | null = null;

  colIndex(col: WeGridInternalColumn<T>): number | null {
    return this.colIndexes?.get(col) ?? null;
  }

  /** Re-picks the column window on horizontal scroll and resize — outside the zone, rendering only when it changed */
  private readonly onColumnWindowScroll = (): void => {
    const area = this.scrollAreaRef?.nativeElement;
    const key = this.windowKey;
    if (this.dragColumns || (area && key && key.scrollLeft === area.scrollLeft && key.clientWidth === area.clientWidth && key.columns === this.renderColumns)) return;
    if (this.updateColumnWindow()) this.cdr.detectChanges();
  };

  /**
   * The headers rendered when a column drag started — the drop list's indices count these. Held
   * until the drop is applied: the window waits, and a scroll meanwhile can't shift the mapping.
   */
  private dragColumns: WeGridInternalColumn<T>[] | null = null;

  onColumnDragStarted(): void {
    this.dragColumns = this.viewColumns.filter((c) => !this.isColPad(c));
  }

  onColumnDragEnded(): void {
    // The CDK emits `ended` before `dropped`; the snapshot must outlive the drop, and a drag that
    // ends without one still lets the window catch up
    setTimeout(() => {
      if (!this.dragColumns) return;
      this.dragColumns = null;
      if (this.updateColumnWindow()) this.cdr.markForCheck();
    });
  }

  private columnResizeObserver: ResizeObserver | null = null;

  private bindColumnWindow(): void {
    const area = this.scrollAreaRef?.nativeElement;
    if (!area || !this.virtualColumns || this.columnResizeObserver) return;
    this.ngZone.runOutsideAngular(() => {
      area.addEventListener('scroll', this.onColumnWindowScroll, { passive: true });
      if (typeof ResizeObserver !== 'undefined') {
        this.columnResizeObserver = new ResizeObserver(this.onColumnWindowScroll);
        this.columnResizeObserver.observe(area);
      }
    });
    // The first window was picked before the scroll area could be measured
    afterNextRender(() => this.onColumnWindowScroll(), { injector: this.injector });
  }

  private unbindColumnWindow(): void {
    this.scrollAreaRef?.nativeElement.removeEventListener('scroll', this.onColumnWindowScroll);
    this.columnResizeObserver?.disconnect();
    this.columnResizeObserver = null;
  }

  /**
   * Scrolls an unpinned column fully into view and draws it — the keyboard's twin of scrolling
   * there, for a column `virtualColumns` left out of the DOM.
   */
  private revealColumn(field: string): void {
    const area = this.scrollAreaRef?.nativeElement;
    if (!this.virtualColumns || !area) return;
    let x = this.expandColWidthPx + this.selectColWidthPx;
    let leftPinned = x;
    let rightPinned = this.actionColWidthPx;
    let start = -1;
    let width = 0;
    for (const col of this.renderColumns) {
      if (col.pinned === 'right') {
        rightPinned += col.width;
        continue;
      }
      if (col.pinned === 'left') leftPinned += col.width;
      else if (col.field === field) [start, width] = [x, col.width];
      x += col.width;
    }
    if (start === -1) return;
    const scroll = Math.abs(area.scrollLeft);
    const sign = area.scrollLeft < 0 || this.isRtl ? -1 : 1;
    let next = scroll;
    if (start - leftPinned < scroll) next = start - leftPinned;
    else if (start + width > scroll + area.clientWidth - rightPinned) next = start + width - area.clientWidth + rightPinned;
    if (next !== scroll) area.scrollLeft = sign * next;
    this.updateColumnWindow();
  }

  private persistLayout(): void {
    const layout = this.buildLayoutSnapshot();
    this.layoutStore.save(this.gridKey, layout).pipe(takeUntil(this.destroy$)).subscribe();
    this.layoutChange.emit(layout);
  }

  private buildLayoutSnapshot(): WeGridLayout {
    return {
      gridKey: this.gridKey,
      version: this.layoutVersion,
      density: this.density,
      columns: toColumnLayout(this.internalColumns, this.columnDefs),
      filterRowVisible: this.filterRowVisible,
      ...(this.userStriped !== undefined ? { striped: this.userStriped } : {}),
      ...this.userGridLines,
      ...(this.userChartSettings ? { chart: this.userChartSettings } : {}),
      ...(this.userFormatRules ? { formatRules: this.userFormatRules } : {}),
      ...(this.userFormulaColumns.length ? { formulaColumns: this.userFormulaColumns } : {}),
      ...(this.userMacros.length ? { macros: this.userMacros } : {})
    };
  }

  private scheduleLayoutSave(): void {
    this.layoutSave$.next();
  }

  // ─── Cell templates ────────────────────────────────────────────────────
  private rebuildCellTemplateMap(): void {
    this.cellTemplateMap.clear();
    this.cellTemplateDirectives?.forEach((d) => this.cellTemplateMap.set(d.field, d.templateRef));
  }

  /** The column's header template — the `weGridHeader` directive first, then the definition's `headerTemplate` */
  getHeaderTemplate(col: WeGridInternalColumn<T>): TemplateRef<WeGridHeaderContext<T>> | null {
    const directive = this.headerTemplateDirectives?.find((d) => d.field === col.field);
    return (directive?.templateRef as TemplateRef<WeGridHeaderContext<T>> | undefined) ?? col.headerTemplate ?? null;
  }

  private readonly headerContextCache = new Map<string, WeGridHeaderContext<T>>();

  /** Cached per column so the template view is updated, not rebuilt, on every check */
  headerContext(col: WeGridInternalColumn<T>): WeGridHeaderContext<T> {
    const def = this.columnDefs.find((d) => d.field === col.field) ?? ({ field: col.field, header: col.defaultHeader } as WeGridColumnDef<T>);
    const title = weGridDisplayHeader(col);
    const cached = this.headerContextCache.get(col.field);
    if (cached && cached.column === def && cached.title === title) return cached;
    const ctx: WeGridHeaderContext<T> = { $implicit: def, column: def, title };
    this.headerContextCache.set(col.field, ctx);
    return ctx;
  }

  /** The `title` attribute of a header — dropped when a `headerHint` icon already explains the column */
  headerTitle(col: WeGridInternalColumn<T>): string | null {
    return col.headerHint ? null : col.headerTooltip || null;
  }

  // ─── Header hint (headerHint) ───────────────────────────────────────
  private hintOverlayRef: OverlayRef | null = null;
  /** The icon whose hint is open — a second show for the same icon is a no-op */
  hintOpenFor: HTMLElement | null = null;
  private hintSeq = 0;
  hintId: string | null = null;

  showHeaderHint(anchor: HTMLElement, col: WeGridInternalColumn<T>): void {
    if (!col.headerHint || !this.headerHintTemplate) return;
    if (this.hintOpenFor === anchor) return;
    this.hideHeaderHint();
    const positionStrategy = this.overlay
      .position()
      .flexibleConnectedTo(anchor)
      .withPositions([
        { originX: 'center', originY: 'bottom', overlayX: 'center', overlayY: 'top', offsetY: 6 },
        { originX: 'center', originY: 'top', overlayX: 'center', overlayY: 'bottom', offsetY: -6 }
      ])
      .withPush(true)
      .withViewportMargin(8);
    this.hintOverlayRef = this.overlay.create({
      positionStrategy,
      scrollStrategy: this.overlay.scrollStrategies.close(),
      panelClass: 'we-grid-hint-panel'
    });
    this.hintId = `we-grid-hint-${++this.hintSeq}`;
    this.hintOverlayRef.attach(new TemplatePortal(this.headerHintTemplate, this.viewContainerRef, { $implicit: col.headerHint, id: this.hintId }));
    this.hintOpenFor = anchor;
    this.cdr.markForCheck();
  }

  hideHeaderHint(): void {
    if (!this.hintOverlayRef) return;
    this.hintOverlayRef.dispose();
    this.hintOverlayRef = null;
    this.hintOpenFor = null;
    this.hintId = null;
    this.cdr.markForCheck();
  }

  onHeaderHintKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.hintOverlayRef) {
      event.stopPropagation();
      this.hideHeaderHint();
    }
  }

  // ─── Bounded height (maxHeight / minHeight) ────────────────────────
  get scrollMaxHeight(): string | null {
    return this.cssLength(this.maxHeight) ?? (this.virtualActive ? '600px' : null);
  }

  get scrollMinHeight(): string | null {
    return this.cssLength(this.minHeight);
  }

  private cssLength(value: number | string | undefined): string | null {
    if (value === undefined || value === null || value === '') return null;
    return typeof value === 'number' ? `${value}px` : value;
  }

  private footerWarned = false;

  // ─── Live announcements ──────────────────────────────────────────────
  /** The polite live region is only added once there is something to say, so it never costs markup up front */
  liveRegionOn = false;
  liveMessage = '';
  private liveTimer: ReturnType<typeof setTimeout> | null = null;

  /**
   * Announces `text` to screen readers. The region is created first and filled a moment later —
   * a live region that appears together with its text is not reliably read out.
   */
  announce(text: string): void {
    this.liveRegionOn = true;
    this.liveMessage = '';
    this.cdr.markForCheck();
    if (this.liveTimer) clearTimeout(this.liveTimer);
    this.liveTimer = setTimeout(() => {
      this.liveTimer = null;
      this.liveMessage = text;
      this.cdr.markForCheck();
    }, 50);
  }

  getCellTemplate(col: WeGridInternalColumn<T>): TemplateRef<WeGridCellContext<T>> | null {
    return this.cellTemplateMap.get(col.field) ?? col.cellTemplate ?? null;
  }

  buildCellContext(row: T, col: WeGridInternalColumn<T>, rowIndex: number): WeGridCellContext<T> {
    const context: WeGridCellContext<T> = {
      $implicit: row,
      row,
      value: this.cellValue(row, col),
      rowIndex,
      column: { field: col.field, header: weGridDisplayHeader(col), type: col.type }
    };
    const tree = this.treeActive ? this.treeInfoByRow.get(row) : undefined;
    if (tree) context.tree = tree;
    return context;
  }

  // ─── Formatting ────────────────────────────────────────────────────────
  get stripedActive(): boolean {
    return this.userStriped ?? this.striped;
  }

  get gridLinesActive(): WeGridLines {
    return this.userGridLines.gridLines ?? this.gridLines;
  }

  get gridLineStyleActive(): WeGridLineStyle {
    return this.userGridLines.gridLineStyle ?? this.gridLineStyle;
  }

  get gridLineWidthActive(): number {
    return this.userGridLines.gridLineWidth ?? this.gridLineWidth;
  }

  get activeFormatRules(): WeGridFormatRule[] {
    return this.userFormatRules ?? this.formatRules;
  }

  get formatPanelColumn(): WeGridInternalColumn<T> | null {
    return this.internalColumns.find((c) => c.field === this.formatPanelField) ?? null;
  }

  /**
   * The cell's formatting — column style, conditional rules, colour scale, data bar — or null.
   * Resolved for all shown rows at once and cached until the rows, the rules or the columns change.
   */
  cellCss(row: T, col: WeGridInternalColumn<T>): WeGridCellCss | null {
    const rules = this.activeFormatRules;
    const cache = this.formatCache;
    // A data source grid only ever has the window — colour scales and data bars span what is in view
    const items = this.dataSource ? this.visibleItems : this.renderItems;
    if (!cache || cache.items !== items || cache.rules !== rules || cache.columns !== this.renderColumns) {
      const styles = new Map<string, WeGridCellStyle>();
      for (const c of this.renderColumns) if (c.style) styles.set(c.field, c.style);
      // Nothing to resolve — skips a pass over every row of a large grid on each change
      const map =
        rules.length === 0 && styles.size === 0
          ? new Map()
          : weGridResolveFormats(
              items.flatMap((item) => (item.kind === 'row' ? [item.row] : [])),
              rules,
              this.renderColumns.map((c) => c.field),
              this.readCellValue,
              styles,
              this.evaluateRowFormula
            );
      this.formatCache = { items, rules, columns: this.renderColumns, map };
    }
    return this.formatCache!.map.get(row)?.[col.field] ?? null;
  }

  /** `[Name]` in a formula rule reads the row's value of the column with that field or header */
  private readonly evaluateRowFormula = (source: string, row: T): unknown => {
    const compiled = weGridTryCompileFormula(source);
    if ('error' in compiled) return new WeGridFormulaError('#ERROR!');
    return compiled.formula.evaluate({
      field: (name) => {
        const col = this.columnByRef(name);
        return col ? this.cellValue(row, col) : undefined;
      }
    });
  };

  /** The developer's columns plus the formula columns the user added */
  get columnDefs(): WeGridColumnDef<T>[] {
    const unsupported = this.checklistUnsupportedFields;
    const columns = unsupported.size ? this.columns.map((c) => (unsupported.has(c.field) ? { ...c, headerFilterMode: 'operator' as const } : c)) : this.columns;
    if (this.userFormulaColumns.length === 0) return columns;
    const added = this.userFormulaColumns.map(
      (c) => ({ field: c.field, header: c.header, formula: c.formula, type: c.type ?? 'number', align: 'end', userFormula: true }) as WeGridColumnDef<T>
    );
    return [...columns, ...added];
  }

  /** The column a formula's `[Name]` means — its field or its header, case-insensitively */
  private columnByRef(name: string): WeGridInternalColumn<T> | undefined {
    const key = name.trim().toLocaleLowerCase();
    return (
      this.internalColumns.find((c) => c.field.toLocaleLowerCase() === key) ??
      this.internalColumns.find((c) => weGridDisplayHeader(c).toLocaleLowerCase() === key || c.defaultHeader.toLocaleLowerCase() === key)
    );
  }

  /** A formula column's value for the row — cached per row object, `#CIRC!` when columns refer to each other */
  private formulaValue(row: T, col: WeGridInternalColumn<T>): unknown {
    const rowKey = row as unknown as object;
    let values = this.formulaValues.get(rowKey);
    if (values?.has(col.field)) return values.get(col.field);
    if (this.formulaEvaluating.has(col.field)) {
      this.formulaCycle = true;
      return new WeGridFormulaError('#CIRC!');
    }
    const compiled = weGridTryCompileFormula(col.formula ?? '');
    let value: unknown;
    if ('error' in compiled) {
      value = new WeGridFormulaError('#ERROR!');
    } else {
      this.formulaEvaluating.add(col.field);
      try {
        value = compiled.formula.evaluate({
          field: (name) => {
            const ref = this.columnByRef(name);
            return ref ? this.cellValue(row, ref) : new WeGridFormulaError('#NAME?');
          }
        });
      } finally {
        this.formulaEvaluating.delete(col.field);
      }
      // Every column of a loop is #CIRC!, whichever one is worked out first — even where IFERROR hides the error
      if (this.formulaCycle) value = new WeGridFormulaError('#CIRC!');
      if (!this.formulaEvaluating.size) this.formulaCycle = false;
    }
    // Read again: the columns this one refers to may have made the row's map meanwhile
    values = this.formulaValues.get(rowKey);
    if (!values) this.formulaValues.set(rowKey, (values = new Map()));
    values.set(col.field, value);
    return value;
  }

  private clearFormulaValues(): void {
    this.formulaValues = new WeakMap();
    this.formatCache = null;
  }

  /** Puts the user's formula columns in and re-merges, keeping their saved layout (width, order …) */
  private applyFormulaColumns(columns: WeGridFormulaColumn[], saved: WeGridLayout | null): void {
    this.userFormulaColumns = columns;
    this.clearFormulaValues();
    this.internalColumns = mergeGridLayout(this.columnDefs, saved, this.layoutVersion, this.headerFilterMode).columns;
  }

  openFormulaDialog(column: WeGridFormulaColumn | null): void {
    // Worked out once: a getter would hand the dialog a new array on every check
    const fieldNames = this.internalColumns.filter((c) => c.field !== column?.field && c.type !== 'custom').map((c) => weGridDisplayHeader(c));
    this.formulaDialog = { column, fieldNames, usedFields: this.internalColumns.map((c) => c.field) };
    this.cdr.markForCheck();
  }

  closeFormulaDialog(): void {
    this.formulaDialog = null;
    this.cdr.markForCheck();
  }

  /** Adds or replaces a user formula column, keeping every column's current layout */
  saveFormulaColumn(column: WeGridFormulaColumn): void {
    const exists = this.userFormulaColumns.some((c) => c.field === column.field);
    const snapshot = this.buildLayoutSnapshot();
    this.userFormulaColumns = exists
      ? this.userFormulaColumns.map((c) => (c.field === column.field ? column : c))
      : [...this.userFormulaColumns, column];
    this.clearFormulaValues();
    this.internalColumns = mergeGridLayout(this.columnDefs, snapshot, this.layoutVersion, this.headerFilterMode).columns;
    this.formulaDialog = null;
    this.recomputeRenderColumns();
    this.refreshDisplayData();
    this.scheduleLayoutSave();
    this.cdr.markForCheck();
  }

  deleteFormulaColumn(field: string): void {
    const snapshot = this.buildLayoutSnapshot();
    this.userFormulaColumns = this.userFormulaColumns.filter((c) => c.field !== field);
    this.filterState.delete(field);
    if (this.groupFields.includes(field)) this.setGrouping(this.groupFields.filter((f) => f !== field));
    this.thenBy = this.thenBy.filter((t) => t.field !== field);
    if (this.clientSort?.field === field) this.clientSort = null;
    if (this.userFormatRules) this.userFormatRules = this.userFormatRules.filter((r) => r.field !== field);
    this.clearFormulaValues();
    this.internalColumns = mergeGridLayout(this.columnDefs, snapshot, this.layoutVersion, this.headerFilterMode).columns;
    this.recomputeRenderColumns();
    this.refreshDisplayData();
    this.scheduleLayoutSave();
    this.cdr.markForCheck();
  }

  /** The formula's result on the first shown row — the dialog's live preview */
  readonly previewFormula = (formula: string, type: WeGridFormulaColumn['type']): string => {
    const row = this.displayData[0];
    if (row === undefined) return '';
    const probe = { field: 'fx:preview', formula, type: type ?? 'number' } as WeGridInternalColumn<T>;
    this.formulaValues.get(row as unknown as object)?.delete('fx:preview');
    const value = this.formulaValue(row, probe);
    this.formulaValues.get(row as unknown as object)?.delete('fx:preview');
    if (value instanceof WeGridFormulaError) return value.code;
    return formatWeGridColumnValue(value, { ...probe, minorUnits: false, format: undefined } as WeGridInternalColumn<T>, this.valueFormatOptions(), row);
  };

  // ─── Macros ──────────────────────────────────────────────────────────
  /** Developer macros first, then the user's */
  get allMacros(): WeGridMacro[] {
    return this.userMacros.length ? [...this.macros, ...this.userMacros] : this.macros;
  }

  get pinnedMacros(): WeGridMacro[] {
    return this.allMacros.filter((m) => m.pinned);
  }

  get isRecording(): boolean {
    return this.recording !== null;
  }

  isUserMacro(macro: WeGridMacro): boolean {
    return this.userMacros.includes(macro);
  }

  toggleMacrosPanel(): void {
    this.macrosPanelOpen = !this.macrosPanelOpen;
  }

  onMacrosFocusOut(event: FocusEvent, container: HTMLElement): void {
    const next = event.relatedTarget as Node | null;
    if (!next || !container.contains(next)) this.macrosPanelOpen = false;
  }

  /** Runs a macro by object or id; resolves with the problems it met */
  async runMacro(macroOrId: WeGridMacro | string): Promise<WeGridMacroError[]> {
    const macro = typeof macroOrId === 'string' ? this.allMacros.find((m) => m.id === macroOrId) : macroOrId;
    if (!macro || this.macroRunning) return [];
    this.macrosPanelOpen = false;
    const errors = await this.runScript(macro.script);
    const first = errors[0];
    this.showNotice(
      first ? `${this.locale.macroFailed(macro.name, errors.length)} — ${this.locale.macroLineError(first.line, first.message)}` : this.locale.macroDone(macro.name),
      errors.length > 0
    );
    this.macroRun.emit({ macro, errors });
    return errors;
  }

  /**
   * Runs a script, step by step. Grid steps (sort, filter, group, columns, density, zebra, formats)
   * are gathered and applied together as a view, so the grid recomputes once and a server-side grid
   * gets one round of events; SET, VIEW, EXPORT, RUN and MESSAGE apply what came before them first.
   */
  async runScript(script: string): Promise<WeGridMacroError[]> {
    const { lines, errors } = weGridParseMacro(script);
    this.macroRunning = true;
    let view: WeGridSavedView | null = null;
    const flush = (): void => {
      // The gathered steps are not a saved view — the Views button keeps the name it had
      const active = this.activeViewName;
      if (view) this.applyView(view);
      this.activeViewName = active;
      view = null;
    };
    const work = (): WeGridSavedView => (view ??= this.getCurrentView('macro'));
    try {
      for (const { line, step } of lines) {
        const problem = await this.runStep(step, work, flush);
        if (problem) errors.push({ line, message: problem });
      }
      flush();
    } finally {
      this.macroRunning = false;
      this.cdr.markForCheck();
    }
    return errors.sort((a, b) => a.line - b.line);
  }

  /** One step — returns a problem message, or null */
  private async runStep(step: WeGridMacroStep, work: () => WeGridSavedView, flush: () => void): Promise<string | null> {
    const col = (name: string) => this.columnByRef(name);
    switch (step.op) {
      case 'sort': {
        if (!step.field) {
          work().sort = null;
          delete work().thenBy;
          return null;
        }
        const c = col(step.field);
        if (!c) return this.locale.macroUnknownColumn(step.field);
        work().sort = step.direction ? { field: c.field, direction: step.direction } : null;
        delete work().thenBy;
        const then: { field: string; direction: 'asc' | 'desc' }[] = [];
        for (const t of step.then ?? []) {
          const tc = col(t.field);
          if (!tc) return this.locale.macroUnknownColumn(t.field);
          then.push({ field: tc.field, direction: t.direction });
        }
        if (step.direction && then.length) work().thenBy = then;
        return null;
      }
      case 'filter': {
        const c = col(step.field);
        if (!c) return this.locale.macroUnknownColumn(step.field);
        const filter = this.macroFilter(c, step.operator, step.values);
        const v = work();
        v.filters = [...(v.filters ?? []).filter((f) => f.field !== c.field), filter];
        return null;
      }
      case 'clearFilters':
        work().filters = [];
        return null;
      case 'group': {
        const fields: string[] = [];
        for (const name of step.fields) {
          const c = col(name);
          if (!c) return this.locale.macroUnknownColumn(name);
          fields.push(c.field);
        }
        const v = work();
        v.groupField = fields[0] ?? null;
        v.groupFields = fields.length > 1 ? fields : undefined;
        return null;
      }
      case 'ungroup': {
        const v = work();
        v.groupField = null;
        v.groupFields = undefined;
        return null;
      }
      case 'show':
      case 'hide': {
        const v = work();
        for (const name of step.fields) {
          const c = col(name);
          if (!c) return this.locale.macroUnknownColumn(name);
          const layout = v.columns.find((l) => l.field === c.field);
          if (layout && !(step.op === 'hide' && c.lockVisible)) layout.visible = step.op === 'show';
        }
        return null;
      }
      case 'density':
        work().density = step.density;
        return null;
      case 'zebra':
        work().striped = step.on;
        return null;
      case 'clearFormats': {
        const v = work();
        const c = step.field ? col(step.field) : null;
        if (step.field && !c) return this.locale.macroUnknownColumn(step.field);
        v.formatRules = c ? (v.formatRules ?? this.activeFormatRules).filter((r) => r.field !== c.field) : [];
        return null;
      }
      case 'format': {
        const v = work();
        const field = step.rule.field === '*' ? this.renderColumns[0]?.field : col(step.rule.field)?.field;
        if (!field) return this.locale.macroUnknownColumn(step.rule.field);
        const rules = v.formatRules ?? [...this.activeFormatRules];
        let n = rules.length + 1;
        while (rules.some((r) => r.id === `m${n}`)) n++;
        v.formatRules = [...rules, { ...step.rule, field, id: `m${n}` }];
        return null;
      }
      case 'set':
        flush();
        return this.macroSet(step.field, step.formula, step.where);
      case 'deleteColumn': {
        flush();
        const target = this.userFormulaColumns.find((c) => c.header.toLocaleLowerCase() === step.header.toLocaleLowerCase());
        if (!target) return this.locale.macroUnknownColumn(step.header);
        this.deleteFormulaColumn(target.field);
        return null;
      }
      case 'column': {
        // A formula column of that name gets the new formula; otherwise the column is added
        flush();
        const same = this.userFormulaColumns.find((c) => c.header.toLocaleLowerCase() === step.header.toLocaleLowerCase());
        if (!same && this.internalColumns.some((c) => weGridDisplayHeader(c).toLocaleLowerCase() === step.header.toLocaleLowerCase())) return this.locale.macroColumnTaken(step.header);
        let n = 1;
        while (this.internalColumns.some((c) => c.field === `fx:${n}`) || this.userFormulaColumns.some((c) => c.field === `fx:${n}`)) n++;
        this.saveFormulaColumn({ field: same?.field ?? `fx:${n}`, header: step.header, formula: step.formula, ...(step.type ? { type: step.type } : {}) });
        return null;
      }
      case 'view': {
        flush();
        const target = this.views.find((x) => x.name.toLocaleLowerCase() === step.name.toLocaleLowerCase());
        if (!target) return this.locale.macroUnknownView(step.name);
        this.applyView(target);
        return null;
      }
      case 'export':
        flush();
        this.exportAs(step.format);
        return null;
      case 'run': {
        flush();
        const command = this.macroCommands[step.command];
        if (!command) return this.locale.macroUnknownCommand(step.command);
        try {
          await command(this);
        } catch (error: unknown) {
          return error instanceof Error ? error.message : String(error);
        }
        return null;
      }
      case 'message':
        flush();
        this.showNotice(step.text, false);
        return null;
    }
  }

  /** A script comparison in the column's own filter terms — text equality, number and date ranges */
  private macroFilter(col: WeGridInternalColumn<T>, operator: string, values: (string | number | boolean)[]): WeGridColumnFilterState {
    const kind = weGridValueKind(col.type);
    if (kind === 'boolean') {
      const b = values[0];
      return { field: col.field, operator: 'eq', value: b === true || String(b).toLowerCase() === 'true' ? 'true' : 'false' };
    }
    // Scripts write numbers as the user sees them: 25 for 25 %, 12.5 for a minor-units 1250
    const scale = this.inputScale(col);
    const v = (x: string | number | boolean | undefined): string | number | boolean | null =>
      x === undefined ? null : typeof x === 'number' ? weGridFromInputNumber(x, scale) : x;
    const map: Record<string, WeGridFilterOperator> =
      kind === 'date' ? { '=': 'eq', '>': 'after', '<': 'before' } : kind === 'number' ? { '=': 'eq', '>': 'gt', '<': 'lt' } : { '=': 'equals', '>': 'gt', '<': 'lt' };
    const op = (map[operator] ?? operator) as WeGridFilterOperator;
    if (op === 'in') return { field: col.field, operator: op, value: values.map(v) };
    if (op === 'between') return { field: col.field, operator: op, value: v(values[0]), value2: v(values[1]) };
    return { field: col.field, operator: op, value: v(values[0]) };
  }

  /** `SET [Column] = formula WHERE condition` — over the rows shown, through the paste/batch contract */
  private macroSet(name: string, formula: string, where: string | null): string | null {
    const target = this.columnByRef(name);
    if (!target) return this.locale.macroUnknownColumn(name);
    if (!this.editable || !target.editable || target.formula) return this.locale.macroReadOnlyColumn(weGridDisplayHeader(target));
    const updates: WeGridPastedRow<T>[] = [];
    for (const row of this.treeActive ? this.treeFilteredRows : this.displayData) {
      if (this.treeActive && this.isMappedTreeCell(row, target)) continue;
      if (where) {
        const ok = this.evaluateRowFormula(where, row);
        if (!(ok === true || (typeof ok === 'number' && ok !== 0))) continue;
      }
      const value = this.evaluateRowFormula(formula, row);
      if (value instanceof WeGridFormulaError || Array.isArray(value)) continue;
      if (weGridSameEditValue(getNestedValue(row, target.field), value)) continue;
      const updated = { ...(row as object) } as T;
      setNestedValue(updated, target.field, value);
      updates.push({ row: updated, original: row, rowIndex: this.displayData.indexOf(row), changes: { [target.field]: value } });
    }
    if (updates.length) this.commitRowBatch(updates, [], [], this.locale.macroRowsUpdated(updates.length), false);
    return null;
  }

  startRecording(): void {
    this.macrosPanelOpen = false;
    this.recording = { before: this.getCurrentView('before'), extra: [] };
    this.cdr.markForCheck();
  }

  /** Stops recording and opens the editor with the recorded steps */
  stopRecording(): string {
    if (!this.recording) return '';
    const { before, extra } = this.recording;
    this.recording = null;
    const steps = [...weGridDiffViews(before, this.getCurrentView('after'), (f) => this.headerForField(f), (f) => {
      const col = this.internalColumns.find((c) => c.field === f);
      return col ? this.inputScale(col) : 1;
    }), ...extra];
    const script = weGridMacroScript(steps);
    this.openMacroDialog(null, script);
    return script;
  }

  private headerForField(field: string): string {
    const col = this.internalColumns.find((c) => c.field === field);
    return col ? weGridDisplayHeader(col) : field;
  }

  /** Ids in use, for the dialog to pick a new one — worked out when it opens */
  macroIds: string[] = [];

  openMacroDialog(macro: WeGridMacro | null, script = ''): void {
    this.macrosPanelOpen = false;
    this.macroIds = this.allMacros.map((m) => m.id);
    this.macroDialog = { macro, script: macro?.script ?? script };
    this.cdr.markForCheck();
  }

  closeMacroDialog(): void {
    this.macroDialog = null;
    this.cdr.markForCheck();
  }

  saveMacro(macro: WeGridMacro): void {
    const exists = this.userMacros.some((m) => m.id === macro.id);
    this.userMacros = exists ? this.userMacros.map((m) => (m.id === macro.id ? macro : m)) : [...this.userMacros, macro];
    this.macroDialog = null;
    this.scheduleLayoutSave();
    this.cdr.markForCheck();
  }

  deleteMacro(macro: WeGridMacro): void {
    this.userMacros = this.userMacros.filter((m) => m !== macro);
    this.scheduleLayoutSave();
    this.cdr.markForCheck();
  }

  togglePinMacro(macro: WeGridMacro): void {
    if (!this.isUserMacro(macro)) return;
    this.userMacros = this.userMacros.map((m) => (m === macro ? { ...m, pinned: !m.pinned || undefined } : m));
    this.scheduleLayoutSave();
    this.cdr.markForCheck();
  }

  /** Bound for the macro dialog's "Run now" */
  readonly tryMacroScript = (script: string): Promise<WeGridMacroError[]> => this.runScript(script);

  onFormatStyleChange(style: WeGridCellStyle): void {
    const col = this.formatPanelColumn;
    if (!col) return;
    col.style = style;
    this.formatCache = null;
    this.scheduleLayoutSave();
    this.cdr.markForCheck();
  }

  onFormatNumberChange(format: string | undefined): void {
    const col = this.formatPanelColumn;
    if (!col) return;
    col.format = format ?? this.columnDefs.find((d) => d.field === col.field)?.format;
    this.renderColumns = [...this.renderColumns];
    this.updateColumnWindow();
    this.formatCache = null;
    this.scheduleLayoutSave();
    this.cdr.markForCheck();
  }

  onFormatRulesChange(rules: WeGridFormatRule[]): void {
    this.userFormatRules = rules;
    this.scheduleLayoutSave();
    this.cdr.markForCheck();
  }

  closeFormatPanel(): void {
    this.formatPanelField = null;
    this.cdr.markForCheck();
  }

  formatCell(row: T, col: WeGridInternalColumn<T>): string {
    const value = this.cellValue(row, col);
    if (value instanceof WeGridFormulaError) return value.code;
    return formatWeGridColumnValue(value, col, this.valueFormatOptions(), row);
  }

  /**
   * The value a cell shows, sorts, filters and exports by. Outside tree mode that is the field; in
   * tree mode `treeValue` wins, then `childField` on child rows, then the field.
   */
  cellValue(row: T, col: WeGridInternalColumn<T>): unknown {
    if (col.formula) return this.formulaValue(row, col);
    if (!this.treeActive) return getNestedValue(row, col.field);
    const tree = this.treeInfoByRow.get(row);
    if (!tree) return getNestedValue(row, col.field);
    if (col.treeValue) return col.treeValue(row, tree);
    if (tree.level > 0 && col.childField !== undefined) {
      return col.childField === null ? undefined : getNestedValue(row, col.childField);
    }
    return getNestedValue(row, col.field);
  }

  /** `cellValue` by field — the shape the filter and summary helpers read through */
  private readonly readCellValue = (row: T, field: string): unknown => {
    const col = this.internalColumns.find((c) => c.field === field);
    return col ? this.cellValue(row, col) : getNestedValue(row, field);
  };

  /** Whether a tree cell shows a mapped value (`treeValue` / `childField`) — editing and paste leave those alone */
  private isMappedTreeCell(row: T, col: WeGridInternalColumn<T>): boolean {
    if (!this.treeActive) return false;
    const tree = this.treeInfoByRow.get(row);
    return !!tree && (!!col.treeValue || (tree.level > 0 && col.childField !== undefined));
  }

  /** A value's display text without its row — the column's formatter or the built-in formatting */
  private formatColumnValue(col: WeGridInternalColumn<T>, value: unknown): string {
    return formatWeGridColumnValue(value, col, this.valueFormatOptions());
  }

  /** The `href` of an email/url/phone cell — null renders plain text (other types, empty values) */
  cellLink(row: T, col: WeGridInternalColumn<T>): string | null {
    return weGridLinkHref(this.cellValue(row, col), col.type);
  }

  /** The family the column filters and edits like — the templates branch on this, not on `type` */
  valueKind(col: WeGridInternalColumn<T>): WeGridValueKind {
    return weGridValueKind(col.type);
  }

  /**
   * Stored value × this = the number the user types in a filter input or the inline editor — 100 on
   * a percent column, 0.01 on a `minorUnits` currency column, 1 otherwise.
   */
  inputScale(col: WeGridInternalColumn<T>): number {
    return weGridInputScale(col, this.locale.intlCurrency);
  }

  /** A filter row number input's value, in the units the user types — the filter state keeps stored units */
  filterInputNumber(col: WeGridInternalColumn<T>, which: 'value' | 'value2'): number | null {
    return weGridToInputNumber(this.getFilterState(col)[which], this.inputScale(col));
  }

  /** What every rendering of a cell value shares — the locale's Intl settings and its yes/no words */
  private valueFormatOptions(): WeGridFormatValueOptions {
    return {
      locale: this.locale.intlLocale,
      currency: this.locale.intlCurrency,
      timeZone: this.locale.intlTimeZone,
      yesLabel: this.locale.yes,
      noLabel: this.locale.no
    };
  }

  displayHeader(col: WeGridInternalColumn<T>): string {
    return weGridDisplayHeader(col);
  }

  // ─── Sorting ─────────────────────────────────────────────────────────
  onHeaderLabelClick(col: WeGridInternalColumn<T>, event?: MouseEvent): void {
    if (!col.sortable) return;
    // Shift+click: one more sort column after the first — ascending, descending, then off again
    const primary = this.clientSort;
    if (event?.shiftKey && !this.isServerSort && primary?.direction && primary.field !== col.field) {
      const at = this.thenBy.findIndex((t) => t.field === col.field);
      const thenBy = [...this.thenBy];
      if (at < 0) thenBy.push({ field: col.field, direction: 'asc' });
      else if (thenBy[at].direction === 'asc') thenBy[at] = { field: col.field, direction: 'desc' };
      else thenBy.splice(at, 1);
      this.applySort(primary.field, primary.direction, thenBy.slice(0, 5));
      return;
    }
    let next: WeGridSortDirection;
    const current = this.currentSort;
    if (!current || current.field !== col.field) next = 'asc';
    else if (current.direction === 'asc') next = 'desc';
    else next = null;
    // Shift+click on the first sort column turns it around and keeps the columns after it
    this.applySort(col.field, next, event?.shiftKey && current?.field === col.field ? this.thenBy : []);
  }

  private applySort(field: string, direction: WeGridSortDirection, thenBy: { field: string; direction: 'asc' | 'desc' }[] = []): void {
    this.thenBy = direction && !this.isServerSort ? thenBy.filter((t) => t.field !== field) : [];
    if (!this.isServerSort) {
      this.clientSort = direction ? { field, direction } : null;
      this.refreshDisplayData();
    }
    this.sortChange.emit({ field: direction ? field : null, direction, ...(this.thenBy.length ? { thenBy: [...this.thenBy] } : {}) });
    this.scheduleLayoutSave();
    this.cdr.markForCheck();
  }

  /** The column's place and direction in a multi-column sort (2, 3 …), or null */
  thenSortOf(col: WeGridInternalColumn<T>): { order: number; direction: 'asc' | 'desc' } | null {
    const i = this.thenBy.findIndex((t) => t.field === col.field);
    return i < 0 ? null : { order: i + 2, direction: this.thenBy[i].direction };
  }

  /** Compares two values the way the client sort does: blanks first ascending, last descending */

  ariaSort(col: WeGridInternalColumn<T>): 'ascending' | 'descending' | 'none' {
    const sort = this.currentSort;
    if (!sort || sort.field !== col.field) return 'none';
    return sort.direction === 'asc' ? 'ascending' : 'descending';
  }

  private refreshDisplayData(): void {
    // Rows may have been edited in place (paste, inline edit) — computed values are worked out again
    this.clearFormulaValues();
    if (this.dataSource) {
      this.reloadDataSource();
      return;
    }
    if (this.treeActive) {
      this.refreshTree();
      this.autoFitPendingColumns();
      this.closeDetailsThatCannotExpand();
      return;
    }
    // The filter row only ever operates on the loaded rows (this.data) — on screens with
    // serverSide=true, that means "the loaded page", not the entire dataset (see the filterRow
    // Input JSDoc and the "only this page is searched" hint in the template). If there's no
    // filter, the same reference is kept as-is — no unnecessary copy or CD trigger.
    // If isServerFilter is true, the backend already returns filtered data — filtering again here
    // would double-apply it (especially with operators like 'contains', where the backend and the
    // local comparison rules can differ, causing rows to be lost).
    const filtered =
      this.hasActiveFilters && !this.isServerFilter
        ? applyWeGridFilters(this.data, this.filterState, this.internalColumns, this.locale, this.readCellValue)
        : this.data;
    const source = this.searchText && !this.isServerSearch ? this.searchRows(filtered, this.searchText) : filtered;

    if (this.isServerSort || !this.clientSort) {
      this.displayData = source;
      this.applyGrouping();
      this.autoFitPendingColumns();
      this.closeDetailsThatCannotExpand();
      return;
    }
    const keys = [this.clientSort, ...this.thenBy];
    // Each value is read once, not once per comparison — n log n reads made a million rows take seconds
    const readers = keys.map(({ field }) => {
      const col = this.internalColumns.find((c) => c.field === field);
      return col ? (row: T) => this.cellValue(row, col) : (row: T) => getNestedValue(row, field);
    });
    const order = weGridSortedIndices(
      readers.map((read) => source.map((row) => read(row))),
      keys.map((k) => k.direction),
      this.locale.intlLocale
    );
    this.displayData = Array.from(order, (i) => source[i]);
    this.applyGrouping();
    this.autoFitPendingColumns();
    this.closeDetailsThatCannotExpand();
  }

  // ─── Pagination ──────────────────────────────────────────────────────
  goToPage(newPage: number): void {
    const clamped = Math.min(Math.max(1, newPage), this.totalPagesComputed);
    if (clamped === this.page) return;
    this.pageChange.emit({ page: clamped, pageSize: this.pageSize });
  }

  // ─── Row events / selection ────────────────────────────────────────
  onRowClick(row: T, index: number, event?: Event): void {
    if (event && this.isFromInteractiveTarget(event)) return;
    this.rowClick.emit({ row, rowIndex: index });
  }

  onRowDblClick(row: T, index: number, event?: Event): void {
    if (event && this.isFromInteractiveTarget(event)) return;
    this.rowDblClick.emit({ row, rowIndex: index });
  }

  /** `ignoreInteractiveTargets` — whether the event began on a control inside the row it reached */
  private isFromInteractiveTarget(event: Event): boolean {
    if (!this.ignoreInteractiveTargets) return false;
    const current = event.currentTarget instanceof Element ? event.currentTarget : null;
    const row = current?.closest('tr') ?? null;
    return weGridIsInteractiveTarget(event, row);
  }

  /** A cell keeps a double click to itself when its column lists it in `stopRowEvents` */
  onCellDblClick(event: MouseEvent, col: WeGridInternalColumn<T>): void {
    if (col.stopRowEvents.includes('dblclick')) event.stopPropagation();
  }

  /**
   * Re-evaluates `rowClass` and the cell templates now — the imperative twin of `rowStateVersion`,
   * for state the grid cannot see changing. Template views are updated in place, never rebuilt.
   */
  refreshRows(): void {
    this.clearFormulaValues();
    this.cdr.markForCheck();
  }

  private rowStateVersionWarned = false;

  /** A fresh object literal each cycle compares unequal every time — worth one hint in dev mode */
  private warnRowStateVersionLiteral(change: SimpleChange): void {
    if (this.rowStateVersionWarned || change.firstChange || !isDevMode()) return;
    const { previousValue, currentValue } = change;
    if (typeof currentValue !== 'object' || currentValue === null || typeof previousValue !== 'object' || previousValue === null) return;
    let same = false;
    try {
      same = JSON.stringify(previousValue) === JSON.stringify(currentValue);
    } catch {
      return;
    }
    if (!same) return;
    this.rowStateVersionWarned = true;
    console.warn(
      `[we-grid] "${this.gridKey}": rowStateVersion received a new object with the same content — every such change refreshes the rows. Pass a counter or a Symbol instead.`
    );
  }

  /** Returns null when `rowClass` isn't given — [ngClass] accepts null fine, no extra class is added */
  rowClassFor(row: T, index: number, tree?: WeGridTreeInfo<T> | null): string | string[] | Record<string, boolean> | null {
    if (!this.rowClass) return null;
    return tree ? this.rowClass(row, index, tree) : this.rowClass(row, index);
  }

  private rowKey(row: T): unknown {
    return this.trackByField ? row[this.trackByField] : row;
  }

  // ─── Subtotal (summary row) ────────────────────────────────────────────
  /** Builds a column's summary cell text — null when 'none' (nothing at all is printed in the cell) */
  summaryCellText(col: WeGridInternalColumn<T>): string | null {
    const scope = this.serverSide || this.dataSource ? 'server' : 'client';
    if (!this.treeActive) return buildWeGridSummaryText(this.displayData, col, scope, this.summaryValues?.[col.field], this.locale, this.readCellValue);
    return buildWeGridSummaryText(this.treeSummaryRows, col, scope, this.summaryValues?.[col.field], this.locale, this.readCellValue);
  }

  /** The rows `treeSummaryLevel` adds up — over the filtered tree, collapsed rows included */
  private get treeSummaryRows(): T[] {
    if (this.treeSummaryLevel === 'root') return this.displayData;
    const rows = this.treeFilteredRows;
    if (this.treeSummaryLevel === 'all') return rows;
    return rows.filter((row) => !this.treeInfoByRow.get(row)?.hasChildren);
  }

  // ─── Filter row ────────────────────────────────────────────────────────
  toggleFilterRowVisible(): void {
    this.toggleFilterRow();
  }

  /** Opens or closes the filter row (`open` picks the state) — only while `filterRow=true` */
  toggleFilterRow(open?: boolean): void {
    if (!this.filterRow) return;
    const next = open ?? !this.filterRowVisible;
    if (next === this.filterRowVisible) return;
    this.filterRowVisible = next;
    this.scheduleLayoutSave();
    this.cdr.markForCheck();
  }

  /** Returns the column's current filter state, producing a type-appropriate empty default if never touched (does NOT write to the Map) */
  getFilterState(col: WeGridInternalColumn<T>): WeGridColumnFilterState {
    const current = this.filterState.get(col.field);
    if (current) return current;
    // A checklist column starts from an empty 'in' selection rather than the type's operator
    // default — that is what the popover reads to seed its checkboxes.
    if (col.headerFilterMode === 'checklist') {
      return { field: col.field, operator: 'in', value: [] };
    }
    return {
      field: col.field,
      operator: this.filterOperatorsFor(col)[0],
      value: weGridEmptyFilterValue(col.type)
    };
  }

  /**
   * The operators a column's filter row cell and popover offer — the type's list narrowed by the
   * column's `filterOperators`. A list that shares nothing with the type falls back to the full list
   * and says so once per field in dev mode, rather than silently leaving the restriction off.
   */
  filterOperatorsFor(col: WeGridInternalColumn<T>): WeGridFilterOperator[] {
    const operators = weGridFilterOperatorsFor(col.type, col.filterOperators);
    if (
      col.filterOperators &&
      isDevMode() &&
      !this.warnedFilterOperatorFields.has(col.field) &&
      !col.filterOperators.some((op) => operators.includes(op))
    ) {
      this.warnedFilterOperatorFields.add(col.field);
      // eslint-disable-next-line no-console
      console.warn(
        `[we-grid] Column '${col.field}' declares filterOperators [${col.filterOperators.join(', ')}], none of which ` +
          `apply to type: '${col.type}' — the full operator list (${operators.join(', ')}) is offered instead.`
      );
    }
    return operators;
  }

  filterOperatorLabel(col: WeGridInternalColumn<T>, operator: WeGridFilterOperator): string {
    return weGridFilterOperatorLabel(operator, col.type, this.locale);
  }

  setFilterOperator(col: WeGridInternalColumn<T>, operator: WeGridFilterOperator): void {
    if (!this.filterOperatorsFor(col).includes(operator)) return;
    const current = this.getFilterState(col);
    this.filterState.set(col.field, { ...current, operator, value2: operator === 'between' ? current.value2 : undefined });
    this.applyFiltersNow();
  }

  /**
   * `rawValue`'s type varies with the control: Angular's `NumberValueAccessor` gives a plain
   * `number | null` on a number input, while a date/text input gives a `string`. Both are
   * normalized here in one place.
   */
  setFilterValue(col: WeGridInternalColumn<T>, rawValue: string | number | null, which: 'value' | 'value2' = 'value'): void {
    const current = this.getFilterState(col);
    const isEmpty = rawValue === '' || rawValue === null || rawValue === undefined;
    let value: unknown;
    if (weGridValueKind(col.type) === 'number') {
      // Typed in display units (25 for 25%, 123.45 for 12345 kuruş) — kept and emitted in the units
      // the rows hold, so a server-side filter compares like with like.
      value = isEmpty ? null : weGridFromInputNumber(rawValue, this.inputScale(col));
    } else if (isEmpty) {
      value = col.type === 'boolean' ? 'all' : null;
    } else {
      value = rawValue;
    }
    this.filterState.set(col.field, { ...current, [which]: value });
    this.applyFiltersNow();
  }

  // ─── Checklist header filter ──────────────────────────────────────────
  /**
   * The distinct values of the LOADED rows for a checklist popover. Deliberately computed from the
   * `data` input only — collecting the values a column can take across every page would need a
   * request the library has no business making, so the list is what the user can currently see.
   *
   * Anything the user already picked is merged in even when this page no longer contains it:
   * otherwise paging would silently drop ticks off an active filter.
   */
  checklistOptionsFor(col: WeGridInternalColumn<T>): WeGridChecklistOption[] {
    const labels = this.checklistLabelsFor(col.field);
    const byKey = new Map<string, WeGridChecklistOption>();

    for (const row of this.treeActive ? (this.treeModel?.all.map((n) => n.row) ?? this.data) : this.data) {
      const raw = this.cellValue(row, col);
      const blank = raw === null || raw === undefined || raw === '';
      const value = blank ? null : raw;
      const key = weGridFilterValueKey(value);
      if (byKey.has(key)) continue;
      const label = blank ? this.locale.emptyGroupValue : col.displayValue ? col.displayValue(row) : this.formatCell(row, col);
      labels.set(key, label);
      byKey.set(key, { value, key, label, blank });
    }

    this.mergeTickedChecklistValues(col, byKey);
    return this.sortChecklistOptions(byKey);
  }

  /**
   * The provider counterpart of `checklistOptionsFor`: the same option shape, labelled by the
   * provider's `label`, then the column's `checklistValueLabel`, then plain formatting. Only the
   * unsearched list keeps ticked values the provider didn't return — a search result that listed
   * every tick regardless of the term would no longer be a search result.
   */
  private checklistOptionsFromValues(col: WeGridInternalColumn<T>, values: WeGridChecklistValue[], keepTicked: boolean): WeGridChecklistOption[] {
    const labels = this.checklistLabelsFor(col.field);
    const byKey = new Map<string, WeGridChecklistOption>();

    for (const entry of values) {
      const blank = entry.value === null || entry.value === undefined || entry.value === '';
      const value = blank ? null : entry.value;
      const key = weGridFilterValueKey(value);
      if (byKey.has(key)) continue;
      const label = blank
        ? this.locale.emptyGroupValue
        : (entry.label ?? col.checklistValueLabel?.(value) ?? this.formatColumnValue(col, value));
      labels.set(key, label);
      byKey.set(key, { value, key, label, blank });
    }

    if (keepTicked) this.mergeTickedChecklistValues(col, byKey);
    return this.sortChecklistOptions(byKey);
  }

  /** Adds every ticked value the list doesn't already contain — otherwise paging or a narrower result would silently drop ticks */
  private mergeTickedChecklistValues(col: WeGridInternalColumn<T>, byKey: Map<string, WeGridChecklistOption>): void {
    const current = this.filterState.get(col.field);
    if (current?.operator !== 'in' || !Array.isArray(current.value)) return;
    for (const value of current.value as unknown[]) {
      const key = weGridFilterValueKey(value);
      if (byKey.has(key)) continue;
      const blank = value === null || value === undefined || value === '';
      byKey.set(key, { value: blank ? null : value, key, label: this.checklistValueLabel(col, value), blank });
    }
  }

  /** "(Empty)" first, then alphabetically by label in the locale's collation — the same ordering the group headers use */
  private sortChecklistOptions(byKey: Map<string, WeGridChecklistOption>): WeGridChecklistOption[] {
    return Array.from(byKey.values()).sort((a, b) => {
      if (a.blank !== b.blank) return a.blank ? -1 : 1;
      return a.label.localeCompare(b.label, this.locale.intlLocale);
    });
  }

  /**
   * Where a checklist column's values come from right now. The provider applies only while the grid
   * filters on the server; a column can pin itself to the loaded rows. Both misconfigurations — a
   * server-filtered checklist without a provider, a provider on a client-filtered grid — fall back
   * to the loaded rows and say so once per field in dev mode.
   */
  private checklistSource(col: WeGridInternalColumn<T>): 'loaded' | 'provider' {
    if (col.headerFilterSource === 'loaded') return 'loaded';
    // A data source holds the whole result, so its own list is the right one
    if (this.dataSource) return this.checklistProvider ? 'provider' : 'loaded';
    if (!this.checklistValuesProvider) {
      if (this.isServerFilter) {
        this.warnChecklistSourceOnce(
          col,
          `lists only the loaded page's values although filtering runs on the server — pass checklistValuesProvider ` +
            `to list the whole dataset, or set headerFilterSource: 'loaded' on the column if the page is enough.`
        );
      }
      return 'loaded';
    }
    if (!this.isServerFilter) {
      this.warnChecklistSourceOnce(
        col,
        `ignores checklistValuesProvider because filtering runs client-side (filterMode / serverSide), where a ` +
          `value the loaded rows don't contain could never match — it lists the loaded rows' values instead.`
      );
      return 'loaded';
    }
    return 'provider';
  }

  private warnChecklistSourceOnce(col: WeGridInternalColumn<T>, message: string): void {
    if (!isDevMode() || this.warnedChecklistSourceFields.has(col.field)) return;
    this.warnedChecklistSourceFields.add(col.field);
    // eslint-disable-next-line no-console
    console.warn(`[we-grid] The checklist of column '${col.field}' ${message}`);
  }

  /** Applies a checklist selection — an empty selection removes the column's filter entirely */
  setChecklistFilter(col: WeGridInternalColumn<T>, values: unknown[]): void {
    if (values.length === 0) {
      this.clearColumnFilter(col);
      return;
    }
    this.filterState.set(col.field, { field: col.field, operator: 'in', value: values });
    this.applyFiltersNow();
  }

  /** What the filter row's checklist cell shows — the picked labels, or "All" while nothing is picked */
  checklistButtonLabel(col: WeGridInternalColumn<T>): string {
    const filter = this.filterState.get(col.field);
    if (!filter || !isWeGridFilterActive(filter) || !Array.isArray(filter.value)) return this.locale.all;
    return weGridInFilterValueLabel(filter.value as unknown[], (value) => this.checklistValueLabel(col, value));
  }

  /** The readable label of a single picked value — the remembered one, then the column's `checklistValueLabel`, then plain formatting */
  private checklistValueLabel(col: WeGridInternalColumn<T>, value: unknown): string {
    if (value === null || value === undefined || value === '') return this.locale.emptyGroupValue;
    const remembered = this.checklistLabels.get(col.field)?.get(weGridFilterValueKey(value));
    if (remembered) return remembered;
    return col.checklistValueLabel?.(value) ?? this.formatColumnValue(col, value);
  }

  private checklistLabelsFor(field: string): Map<string, string> {
    let labels = this.checklistLabels.get(field);
    if (!labels) {
      labels = new Map<string, string>();
      this.checklistLabels.set(field, labels);
    }
    return labels;
  }

  clearColumnFilter(col: WeGridInternalColumn<T>): void {
    if (!this.filterState.has(col.field)) return;
    this.filterState.delete(col.field);
    this.applyFiltersNow();
  }

  clearAllFilters(): void {
    if (this.filterState.size === 0) return;
    this.filterState.clear();
    this.applyFiltersNow();
  }

  /** The header funnel icon appears filled/colored when this column has an active filter */
  isColumnFilterActive(col: WeGridInternalColumn<T>): boolean {
    return isWeGridFilterActive(this.filterState.get(col.field));
  }

  /** The × button on an active filter chip — looks up the column by field and delegates to clearColumnFilter */
  clearFilterByField(field: string): void {
    const col = this.internalColumns.find((c) => c.field === field);
    if (col) this.clearColumnFilter(col);
  }

  // ─── Header funnel icon — filter popover ──────────────────────────────
  onFilterIconClick(event: Event, col: WeGridInternalColumn<T>, anchorEl: HTMLElement): void {
    event.stopPropagation();
    if (this.filterPopoverOpenField === col.field) {
      this.closeFilterPopover();
      return;
    }
    this.openFilterPopover(anchorEl, col);
  }

  private openFilterPopover(origin: HTMLElement, col: WeGridInternalColumn<T>): void {
    this.closeHeaderMenu();
    this.closeFilterPopover();

    const positionStrategy = this.overlay
      .position()
      .flexibleConnectedTo(origin)
      .withPositions([
        { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 4 },
        { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -4 },
        { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
        { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 }
      ])
      .withPush(true)
      .withViewportMargin(8);

    this.filterOverlayRef = this.overlay.create({
      positionStrategy,
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
      hasBackdrop: true,
      backdropClass: 'we-grid-menu-backdrop',
      panelClass: 'we-grid-menu-panel'
    });
    this.filterPopoverOpenField = col.field;

    this.filterOverlayRef
      .backdropClick()
      .pipe(take(1), takeUntil(this.destroy$))
      .subscribe(() => this.closeFilterPopover(origin));

    this.filterOverlayRef
      .keydownEvents()
      .pipe(takeUntil(this.destroy$))
      .subscribe((e) => {
        if (e.key === 'Escape') this.closeFilterPopover(origin);
      });

    const portal = new ComponentPortal(WeGridFilterPopoverComponent);
    const componentRef = this.filterOverlayRef.attach(portal);
    this.filterPopoverComponentRef = componentRef;
    this.filterPopoverColumn = col;
    componentRef.setInput('column', col);
    componentRef.setInput('filterState', this.getFilterState(col));
    const source = col.headerFilterMode === 'checklist' ? this.checklistSource(col) : null;
    componentRef.setInput('options', source === 'loaded' ? this.checklistOptionsFor(col) : []);
    if (source === 'provider') {
      componentRef.setInput('remoteSearch', true);
      componentRef.setInput('valuesLimit', col.checklistValuesLimit ?? this.checklistValuesLimit);
    }
    componentRef.setInput('pageOnlyHint', source === 'loaded' && this.isServerFilter);
    componentRef.setInput('valueScale', this.inputScale(col));

    componentRef.instance.action.pipe(takeUntil(this.destroy$)).subscribe((action) => this.handleFilterPopoverAction(col, action, origin));
    if (source === 'provider') this.startChecklistRequests(col, origin);

    componentRef.changeDetectorRef.detectChanges();
    componentRef.instance.focusFirstControl();
  }

  /**
   * Wires the open popover to `checklistValuesProvider`: the unsearched list right away, then one
   * request per search term once `checklistSearchDebounceMs` has passed. `switchMap` unsubscribes an
   * outdated request as soon as a newer term arrives — a slow answer for "ist" can never overwrite
   * the list for "istanbul" — and the stream ends with the popover.
   */
  /** `checklistValuesProvider`, else the data source's own */
  private get checklistProvider(): WeGridChecklistValuesProvider | undefined {
    return this.checklistValuesProvider ?? this.dataSource?.checklistValues;
  }

  private startChecklistRequests(col: WeGridInternalColumn<T>, origin: HTMLElement): void {
    const provider = this.checklistProvider;
    if (!provider) return;
    const requests$ = new Subject<{ search: string | null; debounce: boolean }>();
    this.checklistRequest$ = requests$;

    requests$
      .pipe(
        switchMap(({ search, debounce: debounced }) => {
          const wait$: Observable<unknown> = debounced ? timer(Math.max(0, this.checklistSearchDebounceMs)) : of(null);
          return wait$.pipe(
            switchMap(() => {
              this.checklistSearch = search;
              const request = this.buildChecklistValuesRequest(col, search);
              this.updateChecklistPopover({ loading: true, loadError: false });
              return defer(() => provider(request)).pipe(
                map((result): { request: WeGridChecklistValuesRequest; result: WeGridChecklistValuesResult | null | 'failed' } => ({ request, result })),
                catchError(() => of({ request, result: 'failed' as const }))
              );
            })
          );
        }),
        takeUntil(merge(this.filterPopoverClosed$, this.destroy$))
      )
      .subscribe(({ request, result }) => {
        if (result === null) {
          this.useOperatorFilter(col, origin);
          return;
        }
        if (result === 'failed') {
          this.updateChecklistPopover({ loading: false, loadError: true, hasMore: false, options: [] });
          return;
        }
        this.updateChecklistPopover({
          loading: false,
          loadError: false,
          hasMore: result.hasMore,
          options: this.checklistOptionsFromValues(col, result.values ?? [], request.search === null)
        });
      });

    requests$.next({ search: null, debounce: false });
  }

  /** The provider can't list this column — reopen its funnel as the operator filter, now and from then on */
  private useOperatorFilter(col: WeGridInternalColumn<T>, origin: HTMLElement): void {
    this.checklistUnsupportedFields.add(col.field);
    for (const c of this.internalColumns) {
      if (c.field === col.field) c.headerFilterMode = 'operator';
    }
    this.closeFilterPopover();
    if (origin.isConnected) this.openFilterPopover(origin, col);
    this.cdr.markForCheck();
  }

  private buildChecklistValuesRequest(col: WeGridInternalColumn<T>, search: string | null): WeGridChecklistValuesRequest {
    const term = search?.trim() ?? '';
    return {
      field: col.field,
      search: term === '' ? null : term,
      // The column's own filter stays out — see WeGridChecklistValuesRequest.filters
      filters: Array.from(this.filterState.values()).filter((filter) => filter.field !== col.field && isWeGridFilterActive(filter)),
      limit: col.checklistValuesLimit ?? this.checklistValuesLimit
    };
  }

  /** The popover is OnPush and owns no state of its own here — every change is fed in through setInput */
  private updateChecklistPopover(state: { loading?: boolean; loadError?: boolean; hasMore?: boolean; options?: WeGridChecklistOption[] }): void {
    const ref = this.filterPopoverComponentRef;
    if (!ref) return;
    for (const [name, value] of Object.entries(state)) {
      ref.setInput(name, value);
    }
  }

  private handleFilterPopoverAction(col: WeGridInternalColumn<T>, action: WeGridFilterPopoverAction, returnFocusEl: HTMLElement): void {
    switch (action.type) {
      case 'search':
        this.checklistRequest$?.next({ search: action.term, debounce: true });
        return;
      case 'retry':
        this.checklistRequest$?.next({ search: this.checklistSearch, debounce: false });
        return;
      case 'operator':
        this.setFilterOperator(col, action.operator);
        break;
      case 'value':
        this.setFilterValue(col, action.value, action.which);
        break;
      case 'checklist':
        // Unlike the operator mode the checklist applies once, on Apply — so it closes right after,
        // the way a dialog with an OK button does.
        this.setChecklistFilter(col, action.values);
        this.closeFilterPopover(returnFocusEl);
        return;
      case 'clear':
        this.clearColumnFilter(col);
        this.closeFilterPopover(returnFocusEl);
        return;
      case 'close':
        this.closeFilterPopover(returnFocusEl);
        return;
    }
    // Selecting the 'between' operator reveals a value2 field etc. — the popover has its own CD
    // (OnPush, a separate component), so we feed the up-to-date state back manually (same pattern
    // as re-setInput'ing allColumns after a 'toggle-column' in the header menu).
    this.filterPopoverComponentRef?.setInput('filterState', this.getFilterState(col));
  }

  private closeFilterPopover(returnFocusEl?: HTMLElement | null): void {
    // Ended before the overlay goes: a response arriving after this has no popover to write into
    this.filterPopoverClosed$.next();
    this.checklistRequest$ = null;
    this.checklistSearch = null;
    this.filterPopoverOpenField = null;
    this.filterPopoverColumn = null;
    if (!this.filterOverlayRef) return;
    this.filterOverlayRef.dispose();
    this.filterOverlayRef = null;
    this.filterPopoverComponentRef = null;
    returnFocusEl?.focus();
  }

  private applyFiltersNow(): void {
    // Local application happens INSTANTLY (no backend request per keystroke) — only the outgoing
    // (filterChange) event is debounced, see the filterEmit$ subscription in ngOnInit.
    this.refreshDisplayData();
    this.filterEmit$.next();
    this.cdr.markForCheck();
  }

  /**
   * Emits the debounced (filterChange). `resetPage` compares the filter set against the previously
   * emitted one: a debounce window that happens to end on the same filters (typed and deleted
   * again) is not a reason to send the screen back to page 1.
   */
  private emitFilterChange(): void {
    const active = Array.from(this.filterState.values()).filter(isWeGridFilterActive);
    const signature = JSON.stringify(active.map((f) => [f.field, f.operator, f.value ?? null, f.value2 ?? null]));
    const resetPage = signature !== this.lastEmittedFilterSignature;
    this.lastEmittedFilterSignature = signature;
    this.filterChange.emit(weGridFilterChangeEvent(active, resetPage));
  }

  private applyQuickFilter(field: string, rawValue: unknown): void {
    const col = this.internalColumns.find((c) => c.field === field);
    // The header menu already hides the item on a non-filterable column and on one whose
    // filterOperators rule out an exact match — this guards every other way the action can arrive.
    const operator = col?.filterable ? weGridQuickFilterOperator(col) : null;
    if (!col || !operator) return;
    if (operator === 'in') {
      // A checklist column's filter is always 'in' over raw values: the shape its popover reads the
      // ticks back from, and the only operator the server-side contract gives an array.
      const blank = rawValue === null || rawValue === undefined || rawValue === '';
      this.filterState.set(field, { field, operator, value: [blank ? null : rawValue] });
    } else {
      this.filterState.set(field, { field, operator, value: weGridQuickFilterValueToInputString(rawValue, col.type) });
    }
    this.filterRowVisible = true;
    this.applyFiltersNow();
    this.scheduleLayoutSave();
  }

  // ─── Grouping ────────────────────────────────────────────────────────
  /** Called at the end of refreshDisplayData whenever displayData (post filter+sort) changes */
  private applyGrouping(): void {
    if (this.dataSource) {
      this.reloadDataSource();
      return;
    }
    if (this.groupField && this.treeActive) {
      this.warnTreeOnce('grouping', 'grouping is ignored while treeChildren is set — rows and a tree cannot be grouped at the same time.');
    }
    if (!this.groupField || this.treeActive) {
      this.groupedSections = null;
      this.rebuildRenderItems();
      return;
    }
    const indexOf = new Map<T, number>();
    this.displayData.forEach((row, i) => indexOf.set(row, i));
    this.groupedSections = this.buildGroupSections(this.displayData, 0, '', indexOf);
    this.rebuildRenderItems();
  }

  /** One grouping level: buckets `rows` by `groupFields[level]` and recurses into the next field */
  private buildGroupSections(rows: T[], level: number, parentPath: string, indexOf: Map<T, number>): WeGridGroupSection<T>[] {
    const field = this.groupFields[level];
    const col = this.internalColumns.find((c) => c.field === field);
    // When displayValue is given, the group key is also built from the LABEL — otherwise
    // different raw codes that map to the same label (e.g. two legacy status codes both showing
    // "Draft") would end up as two separate groups with the same visible heading, which is confusing.
    const buckets = new Map<string, T[]>();
    const sortValue = new Map<string, unknown>();
    for (const row of rows) {
      const raw = this.readCellValue(row, field);
      const isEmptyRaw = raw === null || raw === undefined || raw === '';
      const key = isEmptyRaw ? ' EMPTY' : col?.displayValue ? col.displayValue(row) : String(raw);
      const bucket = buckets.get(key);
      if (bucket) bucket.push(row);
      else {
        buckets.set(key, [row]);
        // A label groups by its text; a plain value by itself, so 2 comes before 10 and dates in date order
        sortValue.set(key, isEmptyRaw ? null : col?.displayValue ? key : raw);
      }
    }
    return Array.from(buckets.entries())
      .sort((a, b) => weGridCompareGroupValues(sortValue.get(a[0]), sortValue.get(b[0]), this.locale.intlLocale))
      .map(([key, bucketRows]) => {
        const isEmpty = key === ' EMPTY';
        const label = isEmpty
          ? this.locale.emptyGroupValue
          : col?.displayValue
            ? col.displayValue(bucketRows[0])
            : col
              ? this.formatColumnValue(col, this.readCellValue(bucketRows[0], field))
              : key;
        // The outermost level keeps its plain key, so a collapsed group from before survives
        const path = level === 0 ? key : `${parentPath}\u001f${key}`;
        const section: WeGridGroupSection<T> = {
          key,
          label,
          collapsed: this.groupCollapsedKeys.has(path),
          rows: bucketRows.map((row) => ({ row, index: indexOf.get(row) ?? -1 })),
          field,
          level,
          path
        };
        if (level + 1 < this.groupFields.length) section.children = this.buildGroupSections(bucketRows, level + 1, path, indexOf);
        return section;
      });
  }

  /** The × button on the toolbar's grouping chip — does the same thing as 'Remove grouping' in the context menu */
  clearGrouping(): void {
    if (!this.groupField) return;
    this.setGrouping([]);
  }

  /**
   * Groups by `fields`, outermost first — unknown fields are dropped. Emits `(groupFieldsChange)`
   * and, when the outermost field changed, `(groupChange)`.
   */
  setGrouping(fields: string[], emit = true): void {
    const next = this.validGroupFields(fields);
    if (next.join('\u0000') === this.groupFields.join('\u0000')) return;
    const outerBefore = this.groupField;
    this.groupFields = next;
    this.applyGrouping();
    if (emit) {
      if (this.groupField !== outerBefore) this.groupChange.emit(this.groupField);
      this.groupFieldsChange.emit([...this.groupFields]);
    }
    this.cdr.markForCheck();
  }

  /** Adds a grouping level under the current ones */
  addGroupField(field: string): void {
    if (this.groupFields.includes(field)) return;
    this.setGrouping([...this.groupFields, field]);
  }

  removeGroupField(field: string): void {
    this.setGrouping(this.groupFields.filter((f) => f !== field));
  }

  expandAllGroups(): void {
    this.groupCollapsedKeys.clear();
    this.regroupView();
    this.cdr.markForCheck();
  }

  /** Shows the open/closed state again — a data source's groups are already known, so nothing is asked again */
  private regroupView(): void {
    if (!this.dataSource) {
      this.applyGrouping();
      return;
    }
    const walk = (sections: WeGridGroupSection<T>[]): void =>
      sections.forEach((section) => {
        section.collapsed = this.groupCollapsedKeys.has(section.path ?? section.key);
        walk(section.children ?? []);
      });
    walk(this.groupedSections ?? []);
    this.rebuildRenderItems();
  }

  collapseAllGroups(): void {
    const collect = (sections: WeGridGroupSection<T>[]): void =>
      sections.forEach((section) => {
        this.groupCollapsedKeys.add(section.path ?? section.key);
        collect(section.children ?? []);
      });
    collect(this.groupedSections ?? []);
    this.regroupView();
    this.cdr.markForCheck();
  }

  /** Distinct fields of known columns, at most one level per field */
  private validGroupFields(fields: readonly string[]): string[] {
    const known = new Set(this.internalColumns.map((c) => c.field));
    return Array.from(new Set(fields)).filter((f) => known.has(f));
  }

  toggleGroupCollapse(section: WeGridGroupSection<T>): void {
    section.collapsed = !section.collapsed;
    const key = section.path ?? section.key;
    if (section.collapsed) this.groupCollapsedKeys.add(key);
    else this.groupCollapsedKeys.delete(key);
    this.rebuildRenderItems();
    this.cdr.markForCheck();
  }

  private rebuildRenderItems(): void {
    this.layoutRenderItems();
    this.virtualHeightsStale = true;
    this.updateVirtualWindow();
    if (this.virtualActive) this.scheduleVirtualMeasure();
  }

  /** Lays out what the body renders — see `renderItems` */
  private layoutRenderItems(): void {
    if (this.dataSource) {
      this.renderItems = [];
      this.layoutDataSourceGroups();
      return;
    }
    if (this.treeActive) {
      this.renderItems = this.treeNodes.map((node, index) => ({
        kind: 'row',
        row: node.row,
        index,
        tree: this.treeInfoByRow.get(node.row) ?? null,
        trackKey: this.rowKey(node.row)
      }));
      return;
    }
    if (!this.groupedSections) {
      this.renderItems = this.displayData.map((row, index) => ({ kind: 'row', row, index, tree: null, trackKey: this.rowKey(row) }));
      return;
    }
    const items: WeGridRenderItem<T>[] = [];
    const footers = this.groupSummaryPosition !== 'header';
    const walk = (sections: WeGridGroupSection<T>[], level: number): void => {
      for (const section of sections) {
        const path = section.path ?? section.key;
        items.push({ kind: 'group', section, level, trackKey: this.groupTrackToken(path) });
        if (section.collapsed) continue;
        if (section.children) {
          walk(section.children, level + 1);
        } else {
          section.rows.forEach((entry, stripe) => {
            items.push({ kind: 'row', row: entry.row, index: entry.index, stripe, tree: null, trackKey: this.rowKey(entry.row) });
          });
        }
        if (footers) items.push({ kind: 'groupFooter', section, level, trackKey: this.groupTrackToken(`\u0001${path}`) });
      }
    };
    walk(this.groupedSections, 0);
    this.renderItems = items;
  }

  // ─── Virtual scrolling ─────────────────────────────────────────────
  private get virtualRowPx(): number {
    return this.rowHeight || this.virtualEstimatePx || WE_GRID_DEFAULT_ROW_PX;
  }

  private get virtualViewportPx(): number {
    return this.scrollAreaRef?.nativeElement.clientHeight || 600;
  }

  /**
   * `virtualScroll`, or a `dataSource` — which is only ever shown through the window. The scroll
   * area then turns off the browser's scroll anchoring (template): it would answer every change of
   * the top spacer by moving scrollTop, which the window follows, and past WE_GRID_MAX_SCROLL_PX
   * that walks the grid to the last row on its own.
   */
  get virtualActive(): boolean {
    return this.virtualScroll || !!this.dataSource;
  }

  /** Items the scrollbar spans — the source's total for a `dataSource` grid */
  private get virtualCount(): number {
    if (!this.dataSource) return this.renderItems.length;
    return this.dsSegments ? this.dsItemCount : this.dsTotal;
  }

  /** Picks the slice of `renderItems` for the current scroll position */
  private updateVirtualWindow(): void {
    if (!this.virtualActive) {
      this.visibleItems = this.renderItems;
      this.virtualStart = this.virtualPadTop = this.virtualPadBottom = 0;
      return;
    }
    const heights = this.virtualHeights;
    if (this.virtualHeightsStale || heights.count !== this.virtualCount || heights.estimate !== this.virtualRowPx) this.resetVirtualHeights();
    const win = heights.window(this.virtualPos, this.virtualViewportPx);
    this.virtualPos = win.pos;
    this.virtualScrollTop = win.scrollTop;
    if (this.dataSource) {
      this.visibleItems = this.dataSourceItems(win.start, win.end);
      this.displayData = this.visibleItems.flatMap((item) => (item.kind === 'row' ? [item.row] : []));
      this.requestBlocks(this.visibleItems);
    } else if (win.start !== this.virtualStart || win.end !== this.virtualStart + this.visibleItems.length || this.visibleItems[0] !== this.renderItems[win.start]) {
      this.visibleItems = this.renderItems.slice(win.start, win.end);
    }
    this.virtualStart = win.start;
    this.virtualPadTop = win.padTop;
    this.virtualPadBottom = win.padBottom;
  }

  private virtualScrollTop = 0;
  private virtualMeasurePending = false;

  /** Measures the rows once they are in the DOM and puts the scrollbar where the window expects it */
  private scheduleVirtualMeasure(): void {
    if (this.virtualMeasurePending) return;
    this.virtualMeasurePending = true;
    afterNextRender(
      () => {
        this.virtualMeasurePending = false;
        if (!this.virtualActive) return;
        this.measureVirtualItems();
        this.updateVirtualWindow();
        this.cdr.detectChanges();
        this.syncVirtualScrollTop();
      },
      { injector: this.injector }
    );
  }

  private syncVirtualScrollTop(): void {
    const area = this.scrollAreaRef?.nativeElement;
    if (area && Math.abs(area.scrollTop - this.virtualScrollTop) > 1) this.setScrollTop(area, this.virtualScrollTop);
  }

  /** Where the grid itself last put the scrollbar — the scroll event that follows is not the user's */
  private ownScrollTop: number | null = null;

  /**
   * Moves the scrollbar without the move counting as the user's scroll. Read back, the browser
   * rounds or clamps the value; past WE_GRID_MAX_SCROLL_PX a pixel is thousands of rows, so taking
   * that value as a new position would walk the window away on its own.
   */
  private setScrollTop(area: HTMLElement, top: number): void {
    area.scrollTop = top;
    this.ownScrollTop = area.scrollTop;
  }

  /** Lays `virtualHeights` out for the current items, keeping the heights measured before */
  private resetVirtualHeights(): void {
    this.virtualHeightsStale = false;
    const previous = this.virtualMeasured;
    const measured = (this.virtualMeasured = new Map());
    // A source's items are fetched by position, so there is nothing to carry over between queries
    const items = this.dataSource || previous.size === 0 ? null : this.renderItems;
    this.virtualHeights.reset(
      this.virtualCount,
      this.virtualRowPx,
      items
        ? (i) => {
            const px = previous.get(items[i].trackKey);
            if (px !== undefined) measured.set(items[i].trackKey, px);
            return px;
          }
        : undefined
    );
  }

  /**
   * Measures the drawn items — a row together with its detail row — into `virtualHeights`, then
   * moves `virtualPos` so that the item at the top of the viewport stays where it is on screen: a
   * height change above it shifts the position by the same amount, one below it changes nothing.
   * Placeholders of rows still on their way are left out. Returns whether a height changed.
   */
  private measureVirtualItems(): boolean {
    const body = this.scrollAreaRef?.nativeElement.querySelector<HTMLElement>('.we-grid__table > tbody:not(.we-grid__pinned-body)');
    if (!body || this.visibleItems.length === 0) return false;
    const itemPx: number[] = [];
    const rowPx: number[] = [];
    for (const tr of Array.from(body.children) as HTMLElement[]) {
      if (tr.classList.contains('we-grid__virtual-pad') || (this.showDraftRow && tr === body.firstElementChild)) continue;
      const px = tr.getBoundingClientRect().height;
      if (tr.classList.contains('we-grid__detail-row')) {
        if (itemPx.length > 0) itemPx[itemPx.length - 1] += px;
      } else {
        itemPx.push(px);
        rowPx.push(px);
      }
    }
    // Not the item list (the first-load skeleton): nothing to measure
    if (itemPx.length !== this.visibleItems.length) return false;
    const heights = this.virtualHeights;
    if (!this.rowHeight && !this.virtualEstimatePx) {
      // Detail rows stay out of the estimate: one open detail would stretch every row not drawn yet
      const dataRows = rowPx.filter((px, j) => px > 0 && this.visibleItems[j].kind === 'row');
      if (dataRows.length === 0) return false;
      this.virtualEstimatePx = dataRows.reduce((sum, px) => sum + px, 0) / dataRows.length;
      this.resetVirtualHeights();
    }
    const anchor = heights.indexAt(this.virtualPos);
    const anchorOffset = this.virtualPos - heights.offset(anchor);
    let changed = false;
    this.visibleItems.forEach((item, j) => {
      if (item.kind === 'pending' || !(itemPx[j] > 0)) return;
      if (!this.dataSource) this.virtualMeasured.set(item.trackKey, itemPx[j]);
      if (heights.set(this.virtualStart + j, itemPx[j])) changed = true;
    });
    if (changed) this.virtualPos = heights.offset(anchor) + anchorOffset;
    return changed;
  }

  private readonly onVirtualScroll = (): void => {
    const area = this.scrollAreaRef?.nativeElement;
    if (!this.virtualActive || !area || Math.abs(area.scrollTop - this.virtualScrollTop) < 1) return;
    if (this.ownScrollTop !== null && Math.abs(area.scrollTop - this.ownScrollTop) < 2) {
      this.ownScrollTop = null;
      return;
    }
    this.ownScrollTop = null;
    this.virtualPos = this.virtualHeights.posForScrollTop(area.scrollTop, this.virtualViewportPx);
    this.renderVirtualWindow();
  };

  /**
   * Past WE_GRID_MAX_SCROLL_PX one scrollbar pixel spans many rows, so a wheel notch would jump
   * thousands of them. The wheel moves the unscaled position instead.
   */
  private readonly onVirtualWheel = (event: WheelEvent): void => {
    const area = this.scrollAreaRef?.nativeElement;
    const rowPx = this.virtualRowPx;
    if (!this.virtualActive || !area || this.virtualHeights.total <= WE_GRID_MAX_SCROLL_PX) return;
    if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? rowPx : event.deltaMode === 2 ? this.virtualViewportPx : 1;
    this.virtualPos += event.deltaY * unit;
    this.renderVirtualWindow();
    this.setScrollTop(area, this.virtualScrollTop);
  };

  private renderVirtualWindow(): void {
    this.updateVirtualWindow();
    this.cdr.detectChanges();
    // Items taller or shorter than estimated: lay out again with their heights, which can bring
    // new items into the window — a few passes settle it
    let measured = false;
    for (let pass = 0; pass < 3 && this.measureVirtualItems(); pass++) {
      measured = true;
      this.updateVirtualWindow();
      this.cdr.detectChanges();
    }
    if (measured) this.syncVirtualScrollTop();
  }

  /** Scrolls a virtual grid so that the item is in the DOM, near the middle of the viewport */
  private revealVirtualItem(key: unknown): void {
    const index = this.renderItems.findIndex((item) => item.kind === 'row' && this.rowKey(item.row) === key);
    if (!this.virtualActive || index === -1) return;
    this.virtualPos = this.virtualHeights.offset(index) - this.virtualViewportPx / 2;
    this.renderVirtualWindow();
    this.syncVirtualScrollTop();
  }

  private virtualResizeObserver: ResizeObserver | null = null;
  private virtualMeasureFrame = 0;

  private bindVirtualScroll(): void {
    const area = this.scrollAreaRef?.nativeElement;
    if (!area || !this.virtualActive) return;
    this.ngZone.runOutsideAngular(() => {
      area.addEventListener('scroll', this.onVirtualScroll, { passive: true });
      area.addEventListener('wheel', this.onVirtualWheel, { passive: false });
      if (typeof ResizeObserver !== 'undefined') {
        let height = area.clientHeight;
        this.virtualResizeObserver = new ResizeObserver((entries) => {
          if (!this.virtualActive) return;
          if (entries.some((entry) => entry.target !== area)) {
            // An item grew or shrank on its own (a detail row loading its content). Measured on the
            // next frame: changing the layout inside this callback would loop the observer.
            cancelAnimationFrame(this.virtualMeasureFrame);
            this.virtualMeasureFrame = requestAnimationFrame(() => {
              if (!this.virtualActive || !this.measureVirtualItems()) return;
              this.updateVirtualWindow();
              this.cdr.detectChanges();
              this.syncVirtualScrollTop();
            });
          }
          if (area.clientHeight === height) return;
          height = area.clientHeight;
          this.renderVirtualWindow();
        });
        this.virtualResizeObserver.observe(area);
        const body = area.querySelector('.we-grid__table > tbody:not(.we-grid__pinned-body)');
        if (body) this.virtualResizeObserver.observe(body);
      }
    });
  }

  private unbindVirtualScroll(): void {
    const area = this.scrollAreaRef?.nativeElement;
    area?.removeEventListener('scroll', this.onVirtualScroll);
    area?.removeEventListener('wheel', this.onVirtualWheel);
    this.virtualResizeObserver?.disconnect();
    this.virtualResizeObserver = null;
    cancelAnimationFrame(this.virtualMeasureFrame);
  }

  // ─── Data source ───────────────────────────────────────────────────
  /** Rows the source reported for the current query */
  private dsTotal = 0;
  /** Loaded blocks of WE_GRID_DATA_BLOCK rows, by block number */
  private readonly dsBlocks = new Map<number, T[]>();
  private readonly dsPending = new Set<number>();
  /** Bumped on every new query — an answer for an older one is dropped */
  private dsGeneration = 0;
  /** True until the first answer for the current query is in */
  dsLoading = false;
  /**
   * A grouped data source grid as runs of items: a group header, the rows of an open innermost group
   * (offsets `start` … `start + count` of the grouped result), a group footer. Null when not grouped.
   */
  private dsSegments: ({ kind: 'group' | 'groupFooter'; section: WeGridGroupSection<T> } | { kind: 'rows'; start: number; count: number })[] | null = null;
  /** Item index just past each segment */
  private dsSegmentEnds: number[] = [];
  private dsItemCount = 0;

  /** Whether the data source is asked for groups — it can group, and the grid is grouped */
  private get dsGrouped(): boolean {
    return !!this.dataSource?.groups && this.groupFields.length > 0 && !this.treeActive;
  }

  /** Nothing to show — no rows loaded, or a data source reporting none */
  get bodyEmpty(): boolean {
    return this.dataSource ? this.dsTotal === 0 : this.displayData.length === 0;
  }

  /** The record count the footer and aria-rowcount show */
  get rowTotal(): number {
    return this.dataSource ? this.dsTotal : this.totalCount || this.displayData.length;
  }

  /** A `dataSource` grid has no pages — its footer shows the count only */
  get footerMode(): 'full' | 'count' | 'none' {
    return this.dataSource && this.footer === 'full' ? 'count' : this.footer;
  }

  /**
   * Asks the source again — after the consumer changed rows in it (`WeGridColumnStore.set`). The
   * scroll position stays; a new sort, filter or search starts from the top instead.
   */
  refreshDataSource(): void {
    if (this.dataSource) this.reloadDataSource(true);
  }

  private reloadDataSource(keepPosition = false): void {
    this.dsGeneration++;
    this.dsBlocks.clear();
    this.dsPending.clear();
    this.dsLoading = true;
    this.groupedSections = null;
    this.dsSegments = null;
    this.renderItems = [];
    if (!keepPosition) {
      this.virtualPos = 0;
      const area = this.scrollAreaRef?.nativeElement;
      if (area) this.setScrollTop(area, 0);
    }
    if (this.dsGrouped) this.fetchGroups();
    else this.fetchBlock(Math.floor(this.virtualPos / this.virtualRowPx / WE_GRID_DATA_BLOCK));
    this.updateVirtualWindow();
    this.cdr.markForCheck();
  }

  /** Asks the source for the groups of the current query, then lays them out */
  private fetchGroups(): void {
    const source = this.dataSource;
    if (!source?.groups) return;
    const generation = this.dsGeneration;
    const aggregates = this.internalColumns.flatMap((col) => {
      const fn = this.groupSummaryFunction(col);
      return fn === 'none' ? [] : [{ field: col.field, fn, ...(col.summaryWeightField ? { weightField: col.summaryWeightField } : {}) }];
    });
    Promise.resolve()
      .then(() => source.groups!({ ...this.dataSourceQuery(), groupBy: [...this.groupFields], aggregates }))
      .then(
        (nodes) => {
          if (generation !== this.dsGeneration) return;
          this.groupedSections = this.sectionsFromGroups(nodes, '');
          this.dsTotal = nodes.reduce((n, g) => n + g.count, 0);
          this.dsLoading = false;
          this.rebuildRenderItems();
          this.cdr.detectChanges();
        },
        (error: unknown) => {
          if (generation !== this.dsGeneration) return;
          this.dsLoading = false;
          this.showNotice(this.describeError(error, this.locale.loadFailed), true);
          this.cdr.detectChanges();
        }
      );
  }

  /** A data source's groups in the shape the group rows render — the rows themselves stay in the source */
  private sectionsFromGroups(nodes: WeGridGroupNode[], parentPath: string): WeGridGroupSection<T>[] {
    return nodes.map((node) => {
      const col = this.internalColumns.find((c) => c.field === node.field);
      const empty = node.value === null || node.value === undefined || node.value === '';
      // The same keys as the client grouping, so a collapsed group stays collapsed either way
      const key = empty ? ' EMPTY' : node.key;
      const path = node.level === 0 ? key : `${parentPath}\u001f${key}`;
      const section: WeGridGroupSection<T> = {
        key,
        label: empty ? this.locale.emptyGroupValue : col ? this.formatColumnValue(col, node.value) : String(node.value),
        rows: [],
        collapsed: this.groupCollapsedKeys.has(path),
        field: node.field,
        level: node.level,
        path,
        count: node.count,
        start: node.start,
        aggregates: node.aggregates
      };
      if (node.children) section.children = this.sectionsFromGroups(node.children, path);
      return section;
    });
  }

  /** Header, rows of an open group, footer — the segments the window walks; see `dsSegments` */
  private layoutDataSourceGroups(): void {
    if (!this.groupedSections || !this.dsGrouped) {
      this.dsSegments = null;
      return;
    }
    const segments: NonNullable<typeof this.dsSegments> = [];
    const footers = this.groupSummaryPosition !== 'header';
    const walk = (sections: WeGridGroupSection<T>[]): void => {
      for (const section of sections) {
        segments.push({ kind: 'group', section });
        // A closed group shows its header only — as on a grid with data
        if (section.collapsed) continue;
        if (section.children) walk(section.children);
        else if (section.count) segments.push({ kind: 'rows', start: section.start ?? 0, count: section.count });
        if (footers) segments.push({ kind: 'groupFooter', section });
      }
    };
    walk(this.groupedSections);
    let end = 0;
    this.dsSegmentEnds = segments.map((seg) => (end += seg.kind === 'rows' ? seg.count : 1));
    this.dsSegments = segments;
    this.dsItemCount = end;
  }

  /** What the source is asked for — the grid's sort, filters and search, and how its columns read */
  private dataSourceQuery(): Omit<WeGridDataRequest, 'offset' | 'limit'> {
    const sort = this.clientSort ? [this.clientSort, ...this.thenBy] : [];
    return {
      sort: sort.filter((k): k is { field: string; direction: 'asc' | 'desc' } => !!k.direction),
      filters: Array.from(this.filterState.values()).filter((f) => isWeGridFilterActive(f)),
      search: this.searchText || undefined,
      ...(this.dsGrouped ? { groupBy: [...this.groupFields] } : {}),
      columns: this.renderColumns.map((col) => ({
        field: col.field,
        type: col.type,
        format: (value: unknown) => this.formatColumnValue(col, value),
        ...(col.formatter ? {} : { formatSpec: { format: col.format, minorUnits: col.minorUnits, options: this.valueFormatOptions() } })
      })),
      locale: this.locale.intlLocale
    };
  }

  private dataSourceItems(start: number, end: number): WeGridRenderItem<T>[] {
    const items: WeGridRenderItem<T>[] = [];
    const rowAt = (offset: number, stripe?: number): WeGridRenderItem<T> => {
      const row = this.dsBlocks.get(Math.floor(offset / WE_GRID_DATA_BLOCK))?.[offset % WE_GRID_DATA_BLOCK];
      return row === undefined
        ? { kind: 'pending', index: offset, trackKey: `\u0002${offset}` }
        : { kind: 'row', row, index: offset, ...(stripe === undefined ? {} : { stripe }), tree: null, trackKey: this.rowKey(row) };
    };
    const segments = this.dsSegments;
    if (!segments) {
      for (let i = start; i < end; i++) items.push(rowAt(i));
      return items;
    }
    // The segment holding `start`: the first whose end lies past it
    let lo = 0;
    let hi = segments.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.dsSegmentEnds[mid] > start) hi = mid;
      else lo = mid + 1;
    }
    for (let seg = lo, i = start; seg < segments.length && i < end; seg++) {
      const segment = segments[seg];
      const first = seg === 0 ? 0 : this.dsSegmentEnds[seg - 1];
      if (segment.kind === 'rows') {
        for (; i < end && i < this.dsSegmentEnds[seg]; i++) items.push(rowAt(segment.start + (i - first), i - first));
        continue;
      }
      const path = segment.section.path ?? segment.section.key;
      const level = segment.section.level ?? 0;
      items.push(
        segment.kind === 'group'
          ? { kind: 'group', section: segment.section, level, trackKey: this.groupTrackToken(path) }
          : { kind: 'groupFooter', section: segment.section, level, trackKey: this.groupTrackToken(`\u0001${path}`) }
      );
      i++;
    }
    return items;
  }

  /** Loads the blocks of the rows in the window and lets go of the ones far from them */
  private requestBlocks(items: WeGridRenderItem<T>[]): void {
    const needed = new Set<number>();
    for (const item of items) if (item.kind === 'row' || item.kind === 'pending') needed.add(Math.floor(item.index / WE_GRID_DATA_BLOCK));
    if (needed.size === 0) return;
    const first = Math.min(...needed);
    const last = Math.max(...needed);
    for (const block of this.dsBlocks.keys()) if (block < first - 8 || block > last + 8) this.dsBlocks.delete(block);
    for (const block of needed) this.fetchBlock(block);
  }

  private fetchBlock(block: number): void {
    const source = this.dataSource;
    if (!source || this.dsBlocks.has(block) || this.dsPending.has(block)) return;
    const generation = this.dsGeneration;
    this.dsPending.add(block);
    const apply = (page: WeGridDataPage<T>): void => {
      if (generation !== this.dsGeneration) return;
      this.dsPending.delete(block);
      this.dsBlocks.set(block, page.rows);
      this.dsTotal = page.total;
      this.dsLoading = false;
      this.updateVirtualWindow();
      this.cdr.detectChanges();
      this.scheduleVirtualMeasure();
    };
    // Answered a microtask later even when the source is synchronous, so a load never runs inside the window update that asked for it
    Promise.resolve()
      .then(() => source.load({ ...this.dataSourceQuery(), offset: block * WE_GRID_DATA_BLOCK, limit: WE_GRID_DATA_BLOCK }))
      .then(apply, (error: unknown) => {
        if (generation !== this.dsGeneration) return;
        this.dsPending.delete(block);
        this.dsLoading = false;
        this.showNotice(this.describeError(error, this.locale.loadFailed), true);
        this.cdr.detectChanges();
      });
  }

  /** aria-rowindex of a virtual row — header rows count, the rows scrolled out of the DOM too */
  virtualRowIndex(i: number): number | null {
    return this.virtualActive ? this.virtualStart + i + (this.filterRow ? 3 : 2) + (this.headerBands.length ? 1 : 0) : null;
  }

  private groupTrackToken(key: string): object {
    let token = this.groupTrackTokens.get(key);
    if (!token) {
      token = { group: key };
      this.groupTrackTokens.set(key, token);
    }
    return token;
  }

  groupFieldHeaderLabel(field: string | null = this.groupField): string {
    const col = this.internalColumns.find((c) => c.field === field);
    return col ? weGridDisplayHeader(col) : (field ?? '');
  }

  /** The header text of a group section's own field */
  groupSectionFieldLabel(section: WeGridGroupSection<T>): string {
    return this.groupFieldHeaderLabel(section.field ?? this.groupField);
  }

  /** Inner levels are indented; the outermost keeps the plain cell padding */
  groupIndent(level: number): string | null {
    return level > 0 ? `calc(0.6rem + ${level * 1.25}rem)` : null;
  }

  /**
   * The function a column summarises a group with: its `groupSummary`, else its `summary`, else
   * 'sum' for a numeric column when `groupAutoSummary` is on.
   */
  groupSummaryFunction(col: WeGridInternalColumn<T>): WeGridSummaryFunction {
    if (col.groupSummary) return col.groupSummary;
    if (col.summary !== 'none') return col.summary;
    return this.groupAutoSummary && isWeGridNumericSummaryType(col.type) ? 'sum' : 'none';
  }

  /** Whether any column has a group summary — drives the header text and the footer row */
  get hasGroupSummary(): boolean {
    return this.internalColumns.some((c) => this.groupSummaryFunction(c) !== 'none');
  }

  /** "Column Label: value" fragments shown in the group header — null if no column has a group summary */
  groupSummaryLabel(section: WeGridGroupSection<T>): string | null {
    if (this.groupSummaryPosition === 'footer' || !this.hasGroupSummary) return null;
    const parts: string[] = [];
    for (const col of this.internalColumns) {
      const text = this.groupSummaryText(section, col);
      if (text) parts.push(`${weGridDisplayHeader(col)} ${text}`);
    }
    return parts.length ? parts.join(' · ') : null;
  }

  /** A record count as the locale writes numbers — 50.000.000, not 50000000 */
  countText(count: number): string {
    return count.toLocaleString(this.locale.intlLocale);
  }

  /** A group's row count — its rows, or what the data source counted */
  groupCount(section: WeGridGroupSection<T>): number {
    return section.count ?? section.rows.length;
  }

  /** One column's group summary — over the group's rows, or the data source's subtotal */
  private groupSummaryText(section: WeGridGroupSection<T>, col: WeGridInternalColumn<T>): string | null {
    const fn = this.groupSummaryFunction(col);
    if (fn === 'none') return null;
    if (section.aggregates) return weGridSummaryValueText(section.aggregates[col.field] ?? null, { ...col, summary: fn }, fn, 'client', this.locale);
    return buildWeGridSummaryText(
      section.rows.map((e) => e.row),
      { ...col, summary: fn },
      'client',
      undefined,
      this.locale,
      this.readCellValue
    );
  }

  /** A group footer cell — the column's group summary over the group's rows, or null */
  groupFooterCellText(section: WeGridGroupSection<T>, col: WeGridInternalColumn<T>): string | null {
    return this.groupSummaryText(section, col);
  }

  // ─── Tree rows (treeChildren) ───────────────────────────────────────
  /** Whether the grid is in tree mode — `treeChildren` is set */
  get treeActive(): boolean {
    return !!this.treeChildren;
  }

  /** Every row of the filtered tree, depth first — collapsed ones included (exports, selection, summaries) */
  treeFilteredRows: T[] = [];

  /** Whether this cell draws the tree's indentation and toggle */
  isTreeCell(item: WeGridRenderItem<T>, col: WeGridInternalColumn<T>): boolean {
    return item.kind === 'row' && item.tree !== null && this.treeToggle === 'inline' && col.field === this.treeColumnField;
  }

  treeIndent(tree: WeGridTreeInfo<T> | null): string | null {
    return tree ? `calc(0.5rem + ${tree.level * this.treeIndentPx}px)` : null;
  }

  /** The text a toggle's accessible name is built from — the row's value in the tree column */
  treeRowLabel(row: T): string {
    const col = this.internalColumns.find((c) => c.field === this.treeColumnField);
    return col ? this.formatCell(row, col) : '';
  }

  /** `id` of a tree row's element — the target `scrollToRow` and deep links use; only with `trackByField` */
  rowDomId(row: T): string | null {
    return this.treeActive && this.trackByField ? `we-grid-row-${encodeURIComponent(String(this.rowKey(row)))}` : null;
  }

  rowKeyAttr(row: T): string | null {
    return this.treeActive && this.trackByField ? encodeURIComponent(String(this.rowKey(row))) : null;
  }

  isTreeExpanded(row: T): boolean {
    const info = this.treeInfoByRow.get(row);
    if (info) return info.expanded;
    return this.treeExpandedKeys.has(this.rowKey(row));
  }

  /** True when every row that has children is open — drives an "Expand all / Collapse all" label */
  get treeAllExpanded(): boolean {
    const parents = (this.treeModel?.all ?? []).filter((n) => n.children.length > 0);
    return parents.length > 0 && parents.every((n) => this.treeExpandedKeys.has(n.key));
  }

  /** Opens or closes a row's children; `force` picks the state. Emits `(treeExpandChange)` with source 'api' */
  toggleTreeNode(row: T, force?: boolean): void {
    this.setTreeExpanded(row, force ?? !this.isTreeExpanded(row), 'api');
  }

  onTreeToggleClick(event: Event, row: T): void {
    event.stopPropagation();
    this.setTreeExpanded(row, !this.isTreeExpanded(row), 'user');
  }

  expandAllTree(): void {
    const opened = (this.treeModel?.all ?? []).filter((n) => n.children.length > 0 && !this.treeExpandedKeys.has(n.key));
    opened.forEach((n) => {
      this.treeExpandedKeys.add(n.key);
      this.treeFilterClosedKeys.delete(n.key);
    });
    this.flattenTree();
    opened.forEach((n) => this.treeExpandChange.emit({ row: n.row, expanded: true, source: 'api' }));
    this.announce(this.locale.treeRowsShown(this.treeNodes.length));
    this.cdr.markForCheck();
  }

  collapseAllTree(): void {
    const all = this.treeModel?.all ?? [];
    const closed = all.filter((n) => n.children.length > 0 && this.isTreeExpanded(n.row));
    // Only the rows in data — the remembered state of rows that left (treeRetainState) is kept
    all.forEach((n) => this.treeExpandedKeys.delete(n.key));
    // Rows an active filter holds open close too, until the filters change
    all.filter((n) => n.children.length > 0).forEach((n) => this.treeFilterClosedKeys.add(n.key));
    this.flattenTree();
    closed.forEach((n) => this.treeExpandChange.emit({ row: n.row, expanded: false, source: 'api' }));
    this.announce(this.locale.treeRowsShown(this.treeNodes.length));
    this.cdr.markForCheck();
  }

  /**
   * Brings a row into view: opens its ancestors (unless `expandParents: false`), then scrolls it
   * into the scroll area after the next render. False when no row has that key, or a filter hides it.
   */
  scrollToRow(key: unknown, opts: WeGridScrollToRowOptions = {}): boolean {
    if (this.treeActive) {
      const node = this.treeModel?.byKey.get(key);
      if (!node || !this.treeFilteredRows.includes(node.row)) return false;
      if (opts.expandParents !== false) {
        const ancestors: T[] = [];
        for (let parent = node.parent; parent; parent = parent.parent) ancestors.unshift(parent.row);
        ancestors.forEach((row) => {
          if (!this.isTreeExpanded(row)) this.setTreeExpanded(row, true, 'api');
        });
      }
    }
    const rowItems = this.renderItems.filter((item) => item.kind === 'row');
    const position = rowItems.findIndex((item) => item.kind === 'row' && this.rowKey(item.row) === key);
    if (position === -1) return false;
    this.revealVirtualItem(key);
    this.cdr.markForCheck();
    afterNextRender(() => this.scrollRowIntoView(key, opts), { injector: this.injector });
    return true;
  }

  private scrollRowIntoView(key: unknown, opts: WeGridScrollToRowOptions): void {
    const host = this.elementRef.nativeElement as HTMLElement;
    const position = this.visibleItems
      .filter((item) => item.kind === 'row')
      .findIndex((item) => item.kind === 'row' && this.rowKey(item.row) === key);
    // The draft row of "Add row" is the first .we-grid__row while it is open
    const rows = host.querySelectorAll<HTMLElement>('tbody:not(.we-grid__pinned-body) > tr.we-grid__row');
    const element = rows[position + (this.showDraftRow ? 1 : 0)];
    if (!element) return;
    // Inside a bounded grid the sticky header would cover a row scrolled to the very top
    const head = host.querySelector<HTMLElement>('.we-grid__table > thead');
    if (this.scrollMaxHeight && head) element.style.scrollMarginTop = `${head.offsetHeight}px`;
    const reduceMotion = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    element.scrollIntoView({ block: opts.block ?? 'center', behavior: reduceMotion ? 'auto' : (opts.behavior ?? 'auto') });
  }

  private setTreeExpanded(row: T, expanded: boolean, source: 'user' | 'api'): void {
    const key = this.rowKey(row);
    const node = this.treeModel?.byKey.get(key);
    if (!node || node.children.length === 0 || this.isTreeExpanded(row) === expanded) return;
    if (expanded) {
      this.treeExpandedKeys.add(key);
      this.treeFilterClosedKeys.delete(key);
    } else {
      this.treeExpandedKeys.delete(key);
      this.treeFilterClosedKeys.add(key);
    }
    this.flattenTree();
    this.treeExpandChange.emit({ row, expanded, source });
    this.cdr.markForCheck();
  }

  /**
   * Forgets every row's open/closed state — remembered ones included — and applies
   * `treeDefaultExpanded` again. For switching to an unrelated record set; a `gridKey` change does it by itself.
   */
  clearTreeState(): void {
    this.resetTreeState();
    if (this.treeActive) this.refreshDisplayData();
    this.cdr.markForCheck();
  }

  private resetTreeState(): void {
    this.treeExpandedKeys.clear();
    this.treeKnownKeys.clear();
    this.treeFilterClosedKeys.clear();
    this.treeRetainedKeys.clear();
    this.treeModel = null;
    this.treeModelSource = null;
    this.treeInfoByRow.clear();
    this.treeFiltered = [];
    this.treeNodes = [];
    this.treeFilteredRows = [];
  }

  private resolveTreeColumn(): void {
    if (!this.treeActive) {
      this.treeColumnField = null;
      return;
    }
    if (this.treeColumn) {
      // A hidden tree column takes its toggle with it — "Expand all" in the menu stays available
      this.treeColumnField = this.renderColumns.some((c) => c.field === this.treeColumn) ? this.treeColumn : null;
      return;
    }
    this.treeColumnField = (this.renderColumns.find((c) => !c.pinned) ?? this.renderColumns[0])?.field ?? null;
  }

  /**
   * Tree mode's refreshDisplayData: filter (a row stays when it or a descendant matches; a matching
   * row with no matching child keeps all its children), sort siblings, flatten what is open.
   * `displayData` holds the filtered roots, so paging, the footer and server-side totals stay root based.
   */
  private refreshTree(): void {
    const model = this.ensureTreeModel();
    this.fillTreeInfo(model);

    const columnFilters = this.hasActiveFilters && !this.isServerFilter;
    const searching = !!this.searchText && !this.isServerSearch;
    const filtering = columnFilters || searching;
    const signature = filtering ? `${columnFilters ? this.activeFilterSignature() : ''}\u0001${searching ? this.searchText : ''}` : '';
    if (signature !== this.treeFilterSignature) {
      this.treeFilterClosedKeys.clear();
      this.treeFilterSignature = signature;
    }
    let found = model.all.map((n) => n.row);
    if (columnFilters) found = applyWeGridFilters(found, this.filterState, this.internalColumns, this.locale, this.readCellValue);
    if (searching) found = this.searchRows(found, this.searchText);
    const matched = filtering ? new Set(found) : null;
    const relevant = new Map<WeGridTreeModelNode<T>, boolean>();
    const isRelevant = (node: WeGridTreeModelNode<T>): boolean => {
      let result = relevant.get(node);
      if (result === undefined) {
        result = matched!.has(node.row) || node.children.some(isRelevant);
        relevant.set(node, result);
      }
      return result;
    };
    const compare = this.treeComparator();
    const build = (nodes: WeGridTreeModelNode<T>[], showAll: boolean): WeGridFilteredNode<T>[] => {
      const kept = !matched || showAll ? nodes : nodes.filter(isRelevant);
      // Array.prototype.sort is stable, so equal values keep their original order
      const ordered = compare ? [...kept].sort(compare) : kept;
      return ordered.map((node) => {
        if (!matched || showAll) return { node, children: build(node.children, showAll), heldOpen: false };
        const matchingChildren = node.children.filter(isRelevant);
        if (matchingChildren.length > 0) return { node, children: build(matchingChildren, false), heldOpen: true };
        // The row matched on its own: its children stay visible so it keeps its context
        return { node, children: matched.has(node.row) ? build(node.children, true) : [], heldOpen: false };
      });
    };
    this.treeFiltered = build(model.roots, false);
    this.displayData = this.treeFiltered.map((f) => f.node.row);
    this.groupedSections = null;
    this.flattenTree();
  }

  /**
   * treeRetainState bookkeeping: a key that left `data` joins the end of `treeRetainedKeys`, one
   * that came back leaves it, and past `treeStateRetainLimit` the earliest to leave are forgotten.
   */
  private retainMissingTreeKeys(present: Map<unknown, unknown>): void {
    for (const key of Array.from(this.treeRetainedKeys)) if (present.has(key)) this.treeRetainedKeys.delete(key);
    for (const key of this.treeKnownKeys) if (!present.has(key)) this.treeRetainedKeys.add(key);
    for (const key of this.treeExpandedKeys) if (!present.has(key)) this.treeRetainedKeys.add(key);
    const limit = Math.max(0, this.treeStateRetainLimit);
    for (const key of Array.from(this.treeRetainedKeys)) {
      if (this.treeRetainedKeys.size <= limit) break;
      this.treeRetainedKeys.delete(key);
      this.treeKnownKeys.delete(key);
      this.treeExpandedKeys.delete(key);
    }
  }

  /** Sibling comparator for the client sort — null when the grid isn't sorting itself */
  private treeComparator(): ((a: WeGridTreeModelNode<T>, b: WeGridTreeModelNode<T>) => number) | null {
    if (this.isServerSort || !this.clientSort?.direction) return null;
    const keys = [this.clientSort, ...this.thenBy].map(({ field, direction }) => {
      const col = this.internalColumns.find((c) => c.field === field);
      return { direction, read: (row: T): unknown => (col ? this.cellValue(row, col) : getNestedValue(row, field)) };
    });
    return (a, b) => {
      for (const { read, direction } of keys) {
        const c = weGridCompareSortValues(read(a.row), read(b.row), direction, this.locale.intlLocale);
        if (c) return c;
      }
      return 0;
    };
  }

  /** The full tree, rebuilt only when `data` or `treeChildren` changed — not on a sort, filter or toggle */
  private ensureTreeModel(): WeGridTreeModel<T> {
    if (this.treeModel && this.treeModelSource?.data === this.data && this.treeModelSource.children === this.treeChildren) {
      return this.treeModel;
    }
    if (!this.trackByField) {
      this.warnTreeOnce('trackBy', 'tree mode needs trackByField, unique across every level — rows are tracked by object reference until it is set.');
    }
    const all: WeGridTreeModelNode<T>[] = [];
    const byKey = new Map<unknown, WeGridTreeModelNode<T>>();
    let duplicate = false;
    const visit = (rows: readonly T[], level: number, parent: WeGridTreeModelNode<T> | null): WeGridTreeModelNode<T>[] => {
      if (level > WE_GRID_TREE_MAX_DEPTH) {
        if (isDevMode()) {
          throw new Error(`[we-grid] "${this.gridKey}": the tree is deeper than ${WE_GRID_TREE_MAX_DEPTH} levels — treeChildren probably returns a row's own ancestor.`);
        }
        return [];
      }
      return rows.map((row) => {
        const node: WeGridTreeModelNode<T> = { row, key: this.rowKey(row), level, parent, children: [] };
        all.push(node);
        if (byKey.has(node.key)) duplicate = true;
        else byKey.set(node.key, node);
        const children = this.treeChildren?.(row) ?? [];
        node.children = children.length > 0 ? visit(children, level + 1, node) : [];
        return node;
      });
    };
    const roots = visit(this.data ?? [], 0, null);
    if (duplicate && this.trackByField) {
      this.warnTreeOnce('duplicate', `two tree rows share a trackByField value — they share their open/closed state.`);
    }

    // treeDefaultExpanded applies to a row the first time it is seen; rows that disappeared lose
    // their state — unless treeRetainState keeps it for when they come back
    for (const node of all) {
      if (node.children.length === 0 || this.treeKnownKeys.has(node.key)) continue;
      this.treeKnownKeys.add(node.key);
      const open = this.treeDefaultExpanded === true || (typeof this.treeDefaultExpanded === 'number' && node.level < this.treeDefaultExpanded);
      if (open) this.treeExpandedKeys.add(node.key);
    }
    if (this.treeRetainState) {
      this.retainMissingTreeKeys(byKey);
      for (const key of Array.from(this.treeFilterClosedKeys)) if (!byKey.has(key)) this.treeFilterClosedKeys.delete(key);
    } else {
      this.treeRetainedKeys.clear();
      for (const set of [this.treeExpandedKeys, this.treeKnownKeys, this.treeFilterClosedKeys]) {
        for (const key of Array.from(set)) if (!byKey.has(key)) set.delete(key);
      }
    }

    this.treeModel = { roots, all, byKey };
    this.treeModelSource = { data: this.data, children: this.treeChildren };
    return this.treeModel;
  }

  /**
   * Gives every row a provisional tree info from the unfiltered tree — `childField`/`treeValue`
   * need the level while filtering and sorting, before the filtered positions are known.
   */
  private fillTreeInfo(model: WeGridTreeModel<T>): void {
    this.treeInfoByRow.clear();
    const fill = (nodes: WeGridTreeModelNode<T>[]) =>
      nodes.forEach((node, index) => {
        this.treeInfoByRow.set(node.row, {
          level: node.level,
          hasChildren: node.children.length > 0,
          expanded: this.treeExpandedKeys.has(node.key),
          parent: node.parent?.row ?? null,
          index,
          siblingCount: nodes.length
        });
        fill(node.children);
      });
    fill(model.roots);
  }

  /** Recomputes the tree infos of the filtered tree and lays out the open rows — the cheap part of a toggle */
  private flattenTree(): void {
    const visible: WeGridTreeNode<T>[] = [];
    const everyRow: T[] = [];
    const walk = (list: WeGridFilteredNode<T>[], parent: T | null, shown: boolean): void => {
      list.forEach((f, index) => {
        const { row, key, level } = f.node;
        const expanded = f.children.length > 0 && (this.treeExpandedKeys.has(key) || (f.heldOpen && !this.treeFilterClosedKeys.has(key)));
        this.treeInfoByRow.set(row, { level, hasChildren: f.children.length > 0, expanded, parent, index, siblingCount: list.length });
        everyRow.push(row);
        if (shown) visible.push({ row, level, parent, index, siblingCount: list.length });
        walk(f.children, row, shown && expanded);
      });
    };
    walk(this.treeFiltered, null, true);
    this.treeNodes = visible;
    this.treeFilteredRows = everyRow;
    this.rebuildRenderItems();
  }

  private warnTreeOnce(id: string, message: string): void {
    if (!isDevMode() || this.treeWarnings.has(id)) return;
    this.treeWarnings.add(id);
    console.warn(`[we-grid] "${this.gridKey}": ${message}`);
  }

  // ─── Row expansion (master-detail) ─────────────────────────────────────
  /** Expansion is active when expandable=true AND the consumer supplied a weGridRowDetail template */
  get canExpandRows(): boolean {
    return this.expandable && !!this.rowDetailDirective;
  }

  isRowExpanded(row: T): boolean {
    return this.expandedKeys.has(this.rowKey(row));
  }

  /** Whether the detail content has been mounted at least once for this row — see the note on `mountedDetailKeys` */
  isRowDetailMounted(row: T): boolean {
    return this.mountedDetailKeys.has(this.rowKey(row));
  }

  toggleRowExpand(row: T, event?: Event): void {
    event?.stopPropagation();
    this.setDetailOpen(row, !this.isRowExpanded(row), event ? 'user' : 'api');
  }

  /** Whether `canExpandRow` lets this row have a detail */
  rowCanExpand(row: T): boolean {
    return !this.canExpandRow || this.canExpandRow(row);
  }

  /** Opens or closes a row's detail — `force` picks the state. Emits `(detailToggle)` with source 'api' */
  toggleRowDetail(row: T, force?: boolean): void {
    this.setDetailOpen(row, force ?? !this.isRowExpanded(row), 'api');
  }

  openRowDetail(row: T): void {
    this.setDetailOpen(row, true, 'api');
  }

  closeRowDetail(row: T): void {
    this.setDetailOpen(row, false, 'api');
  }

  /** Alias of `isRowExpanded` */
  isRowDetailOpen(row: T): boolean {
    return this.isRowExpanded(row);
  }

  /** `id` of a row's detail region — for the `aria-controls` of a button that opens it */
  detailId(row: T): string {
    return `we-grid-detail-${encodeURIComponent(String(this.rowKey(row)))}`;
  }

  closeAllDetails(): void {
    const open = this.expandedRows();
    open.forEach((row) => this.setDetailOpen(row, false, 'api'));
  }

  /**
   * Whether the detail row carries the region wrapper — any of the newer detail options turns it
   * on; with all of them at their defaults the detail markup stays exactly as it always was.
   */
  get detailEnhanced(): boolean {
    return this.detailSticky || this.detailTrigger !== 'column' || this.detailMount !== 'once' || !!this.canExpandRow || this.detailMaxWidth != null;
  }

  get detailMaxWidthCss(): string | null {
    return this.cssLength(this.detailMaxWidth);
  }

  /** A row's readable name — its text in the tree column, else in the first visible column */
  rowLabel(row: T): string {
    const field = this.treeColumnField ?? this.renderColumns[0]?.field;
    const col = this.renderColumns.find((c) => c.field === field);
    return col ? this.formatCell(row, col) : '';
  }

  private setDetailOpen(row: T, open: boolean, source: 'user' | 'api'): void {
    if (open && !this.rowCanExpand(row)) return;
    const key = this.rowKey(row);
    if (this.expandedKeys.has(key) === open) return;
    if (open) {
      this.expandedKeys.add(key);
      this.mountedDetailKeys.add(key);
    } else {
      this.expandedKeys.delete(key);
      // 'whileOpen' rebuilds the content on the next open — its cached context goes with it
      if (this.detailMount === 'whileOpen') this.rowDetailContextCache.delete(key);
    }
    this.detailToggle.emit({ row, open, source });
    this.cdr.markForCheck();
  }

  /** The loaded rows whose detail is open */
  private expandedRows(): T[] {
    if (this.expandedKeys.size === 0) return [];
    const rows = this.treeActive ? (this.treeModel?.all.map((n) => n.row) ?? []) : this.data ?? [];
    const seen = new Set<unknown>();
    return rows.filter((row) => {
      const key = this.rowKey(row);
      if (!this.expandedKeys.has(key) || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  /** A row `canExpandRow` stopped allowing loses its open detail — reported with source 'api' */
  private closeDetailsThatCannotExpand(): void {
    if (!this.canExpandRow || this.expandedKeys.size === 0) return;
    this.expandedRows()
      .filter((row) => !this.rowCanExpand(row))
      .forEach((row) => this.setDetailOpen(row, false, 'api'));
  }

  // ─── Sticky detail: the scroll area's width as a CSS variable ─────
  private viewportObserver: ResizeObserver | null = null;
  private lastViewportWidth = -1;

  /**
   * One ResizeObserver per grid, however many details are open, and only while `detailSticky` is
   * on: it writes the scroll area's width to `--we-grid-viewport-width`, which caps the sticky
   * content. It runs outside Angular and touches the DOM only when the width really changed.
   */
  private syncViewportObserver(): void {
    const area = this.scrollAreaRef?.nativeElement;
    if (!this.detailSticky || !area || typeof ResizeObserver === 'undefined') {
      this.viewportObserver?.disconnect();
      this.viewportObserver = null;
      this.lastViewportWidth = -1;
      area?.style.removeProperty('--we-grid-viewport-width');
      return;
    }
    if (this.viewportObserver) return;
    const write = (): void => {
      const width = area.clientWidth;
      if (width === this.lastViewportWidth) return;
      this.lastViewportWidth = width;
      area.style.setProperty('--we-grid-viewport-width', `${width}px`);
    };
    this.ngZone.runOutsideAngular(() => {
      this.viewportObserver = new ResizeObserver(() => write());
      this.viewportObserver.observe(area);
    });
    write();
  }

  /**
   * If `ngTemplateOutlet` is given a brand-new context object on every CD cycle (reference
   * change), the directive tears down and rebuilds its own view — colliding with the `*ngIf`
   * wrapping this row in the SAME CD cycle meant the detail row wasn't being removed from the DOM
   * on collapse (reproduced reliably, see we-grid.component.spec.ts). We cache the context object
   * per rowKey and only refresh it when row/rowIndex actually change.
   */
  private readonly rowDetailContextCache = new Map<unknown, WeGridRowDetailContext<T>>();

  buildRowDetailContext(row: T, rowIndex: number): WeGridRowDetailContext<T> {
    const key = this.rowKey(row);
    const tree = this.treeActive ? this.treeInfoByRow.get(row) : undefined;
    const cached = this.rowDetailContextCache.get(key);
    if (cached && cached.row === row && cached.rowIndex === rowIndex && cached.tree === tree) {
      return cached;
    }
    const ctx: WeGridRowDetailContext<T> = { $implicit: row, row, rowIndex, close: () => this.setDetailOpen(row, false, 'api') };
    if (tree) ctx.tree = tree;
    this.rowDetailContextCache.set(key, ctx);
    return ctx;
  }

  isSelected(row: T): boolean {
    return this.selectedKeys.has(this.rowKey(row));
  }

  toggleRowSelection(row: T, event?: Event): void {
    event?.stopPropagation();
    if (this.selectable === 'none') return;
    const key = this.rowKey(row);
    if (this.selectable === 'single') {
      this.selectedKeys.clear();
      this.selectedKeys.add(key);
    } else if (this.selectedKeys.has(key)) {
      this.selectedKeys.delete(key);
    } else {
      this.selectedKeys.add(key);
    }
    this.emitSelectionChange();
  }

  toggleSelectAll(): void {
    if (this.allSelected) {
      this.selectableRows.forEach((row) => this.selectedKeys.delete(this.rowKey(row)));
    } else {
      this.selectableRows.forEach((row) => this.selectedKeys.add(this.rowKey(row)));
    }
    this.emitSelectionChange();
  }

  private emitSelectionChange(): void {
    this.selectionChange.emit(this.selectedRows);
    this.cdr.markForCheck();
  }

  // ─── Export ──────────────────────────────────────────────────────────
  /** The rows currently ticked, in display order — also what an export covers when non-empty */
  get selectedRows(): T[] {
    return this.selectableRows.filter((row) => this.isSelected(row));
  }

  /**
   * An export covers the selection when there is one, otherwise every loaded row. There is
   * deliberately no menu to choose between them: "export what I picked, or everything if I picked
   * nothing" is what users expect, and the button's tooltip says which one will happen.
   */
  get exportScope(): WeGridExportScope {
    return this.selectedRows.length > 0 ? 'selected' : 'all';
  }

  /** Hidden columns and columns marked `exportable: false` (action buttons, ...) stay out of the file */
  get exportColumns(): WeGridInternalColumn<T>[] {
    return this.renderColumns.filter((c) => c.exportable);
  }

  /** Whether the backend produces the file — see isServerSort for the same 'auto' reasoning */
  get isServerExport(): boolean {
    if (!this.serverSide || this.exportMode === 'client') return false;
    return this.exportMode === 'server' || this.exportRequest.observed;
  }

  exportFormatLabel(format: WeGridExportFormat): string {
    if (format === 'csv') return this.locale.exportCsv;
    if (format === 'xlsx') return this.locale.exportExcel;
    return this.locale.exportPdf;
  }

  exportFormatIcon(format: WeGridExportFormat): string {
    return format === 'pdf' ? 'fileDoc' : 'fileTable';
  }

  /** "Excel (.xlsx) · Selected rows" — makes the scope visible before the click, not after */
  exportButtonTitle(format: WeGridExportFormat): string {
    const scope = this.exportScope === 'selected' ? this.locale.exportSelectedRows : this.locale.exportAllRows;
    return `${this.exportFormatLabel(format)} · ${scope}`;
  }

  exportAs(format: WeGridExportFormat): void {
    this.recording?.extra.push({ op: 'export', format });
    const scope = this.exportScope;
    const source = this.dataSource;
    if (source && scope !== 'selected') {
      // The grid holds only the window — the whole result comes from the source
      void Promise.resolve(source.load({ ...this.dataSourceQuery(), offset: 0, limit: this.dsTotal }))
        .then((page) => this.exportRowsAs(format, scope, page.rows))
        .catch((error: unknown) => this.showNotice(this.describeError(error, this.locale.saveFailed), true));
      return;
    }
    this.exportRowsAs(format, scope, scope === 'selected' ? this.selectedRows : this.treeActive ? this.treeFilteredRows : this.displayData);
  }

  private exportRowsAs(format: WeGridExportFormat, scope: WeGridExportScope, rows: T[]): void {
    // Only an Excel file carries the cells' look — CSV and PDF are spared working it out
    const table = this.buildExportTable(rows, format === 'xlsx');
    this.exportRequest.emit({ format, scope, rows, table });
    if (this.isServerExport) return;
    void Promise.resolve(this.exporter.export(table, format)).catch((error: unknown) => {
      this.showNotice(this.describeError(error, this.locale.saveFailed), true);
    });
  }

  /**
   * Writes a file from the given rows with the grid's current look — column order, headers, hidden
   * and non-exportable columns, formatters, formula columns and (xlsx) format rules. Meant for a
   * server-side grid whose consumer fetched the full result itself after (exportRequest). Never
   * emits (exportRequest) and ignores exportMode; the summary row is worked out over `rows`.
   */
  async exportRows(rows: readonly T[], format: WeGridExportFormat, options?: { fileName?: string }): Promise<void> {
    const list = [...rows];
    const table = this.buildExportTable(list, format === 'xlsx', list);
    if (options?.fileName) table.fileName = options.fileName;
    await this.exporter.export(table, format);
  }

  /**
   * Flattens the current column/row state into the renderer-agnostic shape every exporter consumes.
   * `summaryRows` sums those rows instead of the on-screen summary (which covers the loaded page).
   */
  private buildExportTable(rows: T[], withStyles = false, summaryRows?: T[], onlyFields?: ReadonlySet<string>): WeGridExportTable {
    const columns = onlyFields ? this.exportColumns.filter((c) => onlyFields.has(c.field)) : this.exportColumns;
    // The on-screen band of each column, so the file splits a band exactly where the grid does
    const bandOf = new Map<WeGridInternalColumn<T>, unknown>();
    for (const band of this.headerBands) for (const c of band.columns) bandOf.set(c, band);
    const title = this.exportFileName || this.gridKey;
    // The look of each cell — column styles and format rules — for exporters that can carry it
    const looks = new Map<T, Record<string, WeGridCellStyle>>();
    const columnStyles = new Map<string, WeGridCellStyle>();
    for (const c of columns) if (c.style) columnStyles.set(c.field, c.style);
    if (withStyles) weGridResolveFormats(rows, this.activeFormatRules, columns.map((c) => c.field), this.readCellValue, columnStyles, this.evaluateRowFormula, looks);
    return {
      fileName: title,
      title,
      columns: columns.map((col, i) => ({
        field: col.field,
        header: weGridDisplayHeader(col),
        type: col.type,
        format: col.format,
        align: col.align,
        width: col.width,
        useDisplayText: !!col.displayValue,
        numberScale: col.type === 'currency' && col.minorUnits ? this.inputScale(col) : 1,
        group: col.headerGroup,
        groupStart: !!col.headerGroup && (i === 0 || bandOf.get(columns[i - 1]) !== bandOf.get(col))
      })),
      rows: rows.map((row) => {
        const values = columns.map((col) => {
          const value = this.cellValue(row, col);
          return value instanceof WeGridFormulaError ? value.code : value;
        });
        const text = columns.map((col) => (col.displayValue ? col.displayValue(row) : this.formatCell(row, col)));
        // Tree mode: two spaces per level in front of the first column keep the hierarchy readable
        const level = this.treeActive ? (this.treeInfoByRow.get(row)?.level ?? 0) : 0;
        if (level > 0 && text.length > 0) {
          const indent = '  '.repeat(level);
          text[0] = indent + text[0];
          if (typeof values[0] === 'string') values[0] = indent + values[0];
        }
        const look = looks.get(row);
        return look ? { values, text, styles: columns.map((col) => look[col.field] ?? null) } : { values, text };
      }),
      summary: !this.hasSummaryRow
        ? null
        : summaryRows
          ? columns.map((col) => buildWeGridSummaryText(summaryRows, col, 'client', undefined, this.locale, this.readCellValue))
          : columns.map((col) => this.summaryCellText(col)),
      cssVariables: this.readExportThemeVariables(),
      ...(withStyles ? { formatRules: this.activeFormatRules.filter((r) => r.type !== 'condition' && columns.some((c) => c.field === r.field)) } : {})
    };
  }

  private readExportThemeVariables(): Record<string, string> {
    if (typeof window === 'undefined') return {};
    const styles = window.getComputedStyle(this.elementRef.nativeElement);
    const variables: Record<string, string> = {};
    for (const name of WE_GRID_EXPORT_THEME_VARIABLES) {
      const value = styles.getPropertyValue(name).trim();
      if (value) variables[name] = value;
    }
    return variables;
  }

  // ─── Import ──────────────────────────────────────────────────────────
  /** `accept` attribute of the hidden file input, built from `importFormats` */
  get importAccept(): string {
    const parts: string[] = [];
    if (this.importFormats.includes('csv')) parts.push('.csv', 'text/csv');
    if (this.importFormats.includes('xlsx')) {
      parts.push('.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    }
    return parts.join(',');
  }

  openImportPicker(): void {
    this.importFileInputRef?.nativeElement.click();
  }

  async onImportFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    // Cleared straight away so picking the SAME file again still fires a change event.
    input.value = '';
    if (!file) return;

    const format: WeGridImportFormat = /\.xlsx$/i.test(file.name) ? 'xlsx' : 'csv';
    if (!this.importFormats.includes(format)) {
      this.showNotice(this.locale.importFailed, true);
      return;
    }

    try {
      const sheet = await this.importParser.parse(file, format);
      // Every column is offered for matching, including hidden ones — a file may legitimately
      // carry a column the user has hidden on screen.
      const mapped = weGridMapImportedRows(
        sheet,
        this.internalColumns.map((col) => this.importColumn(col))
      );
      const result: WeGridImportResult<T> = {
        format,
        fileName: file.name,
        rows: mapped.rows as Partial<T>[],
        headers: sheet.headers,
        unmappedHeaders: mapped.unmappedHeaders,
        errors: mapped.errors
      };
      const details = mapped.unmappedHeaders.length
        ? ` · ${this.locale.importUnmappedColumns} ${mapped.unmappedHeaders.join(', ')}`
        : '';
      this.showNotice(this.locale.importSucceeded(result.rows.length) + details, mapped.errors.length > 0);
      this.importData.emit(result);
    } catch (error: unknown) {
      this.showNotice(this.describeError(error, this.locale.importFailed), true);
    }
  }

  private describeError(error: unknown, fallback: string): string {
    const message = error instanceof Error ? error.message : '';
    return message ? `${fallback} — ${message}` : fallback;
  }

  private showNotice(text: string, isError: boolean): void {
    this.notice = { text, error: isError };
    this.cdr.markForCheck();
  }

  dismissNotice(): void {
    this.notice = null;
    this.cdr.markForCheck();
  }

  // ─── Inline row editing ──────────────────────────────────────────────
  /** True while the draft row of a NEW record is open */
  get isCreating(): boolean {
    return this.edit?.key === WE_GRID_NEW_ROW_KEY;
  }

  /** The draft row at the top of the table — only in row mode; the form mode edits in its dialog */
  get showDraftRow(): boolean {
    return this.isCreating && this.editMode === 'row';
  }

  /** Whether the row itself shows editors — never in form mode, where the dialog does */
  isEditingRow(row: T): boolean {
    return this.editMode === 'row' && !!this.edit && !this.isCreating && this.edit.key === this.rowKey(row);
  }

  /** The fields of the record form: every editable column in column order, hidden ones included */
  get formColumns(): WeGridInternalColumn<T>[] {
    return this.internalColumns.filter((c) => c.editable).sort((a, b) => a.order - b.order);
  }

  readonly formScaleFor = (col: WeGridInternalColumn<unknown>): number => this.inputScale(col as WeGridInternalColumn<T>);

  onFormValueChange(change: WeGridEditFormChange): void {
    const col = this.internalColumns.find((c) => c.field === change.field);
    if (col) this.setDraftValue(col, change.value);
  }

  isRowDeleting(row: T): boolean {
    return this.deletingKeys.has(this.rowKey(row));
  }

  /** Whether this cell shows an editor right now — the row is in edit mode AND the column allows it */
  isCellEditing(row: T, col: WeGridInternalColumn<T>): boolean {
    return col.editable && this.isEditingRow(row) && !this.isMappedTreeCell(row, col);
  }

  draftValue(col: WeGridInternalColumn<T>): unknown {
    return this.edit ? this.edit.draft[col.field] : null;
  }

  hasDraftError(col: WeGridInternalColumn<T>): boolean {
    return !!this.edit?.errors[col.field];
  }

  setDraftValue(col: WeGridInternalColumn<T>, value: unknown): void {
    if (!this.edit) return;
    this.edit.draft[col.field] = value;
    // Clearing the field's own error as soon as it is touched — leaving it red while the user is
    // fixing it is the classic "the form keeps shouting at me" annoyance.
    delete this.edit.errors[col.field];
    this.edit.error = null;
    this.cdr.markForCheck();
  }

  startEdit(row: T, rowIndex: number, event?: Event): void {
    event?.stopPropagation();
    if (!this.editable || this.edit?.saving) return;
    const draft: Record<string, unknown> = {};
    for (const col of this.internalColumns) {
      draft[col.field] = getNestedValue(row, col.field);
    }
    this.edit = { key: this.rowKey(row), original: row, rowIndex, draft, errors: {}, saving: false, error: null };
    this.cdr.markForCheck();
  }

  startCreate(): void {
    if (!this.allowAdd || this.edit?.saving) return;
    const template = (this.newRowTemplate ?? {}) as Record<string, unknown>;
    const draft: Record<string, unknown> = {};
    for (const col of this.internalColumns) {
      draft[col.field] = template[col.field] ?? null;
    }
    this.edit = { key: WE_GRID_NEW_ROW_KEY, original: null, rowIndex: -1, draft, errors: {}, saving: false, error: null };
    this.cdr.markForCheck();
  }

  cancelEdit(): void {
    if (this.edit?.saving) return;
    this.edit = null;
    this.cdr.markForCheck();
  }

  commitEdit(): void {
    if (!this.edit || this.edit.saving) return;

    const errors = this.validateDraft();
    if (Object.keys(errors).length > 0) {
      this.edit.errors = errors;
      this.cdr.markForCheck();
      return;
    }

    const creating = this.isCreating;
    const row = this.buildRowFromDraft();
    const changes = creating ? {} : this.collectDraftChanges();

    // Nothing actually changed — close the editor instead of sending an empty PUT.
    if (!creating && Object.keys(changes).length === 0) {
      this.edit = null;
      this.cdr.markForCheck();
      return;
    }

    const emitter = creating ? this.rowCreate : this.rowUpdate;
    if (!emitter.observed) {
      this.applyLocalCommit(row, creating);
      return;
    }

    this.edit.saving = true;
    emitter.emit({
      row,
      original: this.edit.original,
      rowIndex: this.edit.rowIndex,
      changes,
      done: (success, error) => this.finishCommit(success, error)
    });
    this.cdr.markForCheck();
  }

  private validateDraft(): Record<string, string> {
    const errors: Record<string, string> = {};
    if (!this.edit) return errors;
    for (const col of this.internalColumns) {
      if (!col.editable || !col.required) continue;
      const value = this.edit.draft[col.field];
      if (value === null || value === undefined || value === '') {
        errors[col.field] = this.locale.requiredField;
      }
    }
    return errors;
  }

  /** A shallow copy of the original (or of `newRowTemplate`) with every editable field overwritten */
  private buildRowFromDraft(): T {
    const base = this.edit?.original
      ? ({ ...(this.edit.original as object) } as T)
      : ({ ...((this.newRowTemplate ?? {}) as object) } as T);
    for (const col of this.internalColumns) {
      if (!col.editable) continue;
      setNestedValue(base, col.field, this.edit?.draft[col.field] ?? null);
    }
    return base;
  }

  private collectDraftChanges(): Record<string, unknown> {
    const changes: Record<string, unknown> = {};
    if (!this.edit?.original) return changes;
    for (const col of this.internalColumns) {
      if (!col.editable) continue;
      const before = getNestedValue(this.edit.original, col.field);
      const after = this.edit.draft[col.field];
      if (!weGridSameEditValue(before, after)) changes[col.field] = after;
    }
    return changes;
  }

  /**
   * Fallback for a grid whose (rowCreate)/(rowUpdate) output nobody bound — the edit is applied
   * to the loaded rows so playgrounds, demos and purely local grids still work. It writes through
   * to the consumer's own objects, which is exactly why binding the output is the documented way:
   * only then does the consumer control when and whether the change lands.
   */
  private applyLocalCommit(row: T, creating: boolean): void {
    if (creating) {
      this.data = [row, ...this.data];
    } else if (this.edit?.original) {
      Object.assign(this.edit.original as object, row as object);
    }
    this.edit = null;
    this.refreshDisplayData();
    this.cdr.markForCheck();
  }

  private finishCommit(success: boolean, error?: string): void {
    if (!this.edit) return;
    if (success) {
      this.edit = null;
    } else {
      this.edit.saving = false;
      this.edit.error = error ?? this.locale.saveFailed;
      this.showNotice(this.edit.error, true);
    }
    this.cdr.markForCheck();
  }

  requestDelete(row: T, rowIndex: number, event?: Event): void {
    event?.stopPropagation();
    if (!this.allowDelete || this.isRowDeleting(row)) return;
    // A blocking confirm() is deliberate: the library has no dialog system of its own and must not
    // acquire one. Turn `confirmDelete` off and run your own dialog before letting the click through.
    if (this.confirmDelete && typeof window !== 'undefined' && !window.confirm(this.locale.confirmDeleteRow)) {
      return;
    }

    if (!this.rowDelete.observed) {
      this.data = this.data.filter((candidate) => candidate !== row);
      this.refreshDisplayData();
      this.cdr.markForCheck();
      return;
    }

    const key = this.rowKey(row);
    this.deletingKeys.add(key);
    this.rowDelete.emit({
      row,
      rowIndex,
      done: (success, error) => {
        this.deletingKeys.delete(key);
        if (!success) this.showNotice(error ?? this.locale.saveFailed, true);
        this.cdr.markForCheck();
      }
    });
    this.cdr.markForCheck();
  }

  emitRefresh(): void {
    this.refresh.emit();
  }

  // ─── Saved views ─────────────────────────────────────────────────────
  private get viewsKey(): string {
    return `${this.gridKey}::views`;
  }

  private loadViews(): void {
    this.layoutStore
      .load(this.viewsKey)
      .pipe(takeUntil(this.destroy$))
      .subscribe((record) => {
        this.views = (record?.views ?? []).map((v) => weGridSanitizeView(v)).filter((v): v is WeGridSavedView => v !== null);
        this.cdr.markForCheck();
      });
  }

  private persistViews(): void {
    const record: WeGridLayout = { gridKey: this.viewsKey, version: 1, columns: [], views: this.views };
    this.layoutStore.save(this.viewsKey, record).pipe(takeUntil(this.destroy$)).subscribe();
  }

  toggleViewsPanel(): void {
    this.viewsPanelOpen = !this.viewsPanelOpen;
  }

  /** Closes the panel once focus has left it and its button — a click anywhere else does that */
  onViewsFocusOut(event: FocusEvent, container: HTMLElement): void {
    const next = event.relatedTarget as Node | null;
    if (!next || !container.contains(next)) this.viewsPanelOpen = false;
  }

  /** The grid as it looks right now, as a view called `name` */
  getCurrentView(name: string): WeGridSavedView {
    return {
      name,
      columns: toColumnLayout(this.internalColumns, this.columnDefs),
      density: this.density,
      sort: this.currentSort?.direction ? { ...this.currentSort } : null,
      ...(this.thenBy.length ? { thenBy: this.thenBy.map((t) => ({ ...t })) } : {}),
      filters: Array.from(this.filterState.values())
        .filter(isWeGridFilterActive)
        .map((f) => ({ ...f })),
      groupField: this.groupField,
      ...(this.groupFields.length > 1 ? { groupFields: [...this.groupFields] } : {}),
      filterRowVisible: this.filterRowVisible,
      ...(this.formatting ? { striped: this.stripedActive, formatRules: [...this.activeFormatRules] } : {}),
      ...(this.gridLinesMenu ? { gridLines: this.gridLinesActive, gridLineStyle: this.gridLineStyleActive, gridLineWidth: this.gridLineWidthActive } : {}),
      ...(this.userChartSettings ? { chart: { ...this.userChartSettings } } : {}),
      ...(this.userFormulaColumns.length ? { formulaColumns: [...this.userFormulaColumns] } : {})
    };
  }

  /** Saves the current state as a view — a view of the same name is replaced */
  saveCurrentView(name: string): void {
    const trimmed = name.trim();
    if (trimmed === '') return;
    const view = weGridSanitizeView(this.getCurrentView(trimmed));
    if (!view) return;
    const index = this.views.findIndex((v) => v.name === view.name);
    this.views = index === -1 ? [...this.views, view] : this.views.map((v, i) => (i === index ? view : v));
    this.activeViewName = view.name;
    this.newViewName = '';
    this.persistViews();
    this.cdr.markForCheck();
  }

  deleteView(name: string): void {
    this.views = this.views.filter((v) => v.name !== name);
    if (this.activeViewName === name) this.activeViewName = null;
    this.persistViews();
    this.cdr.markForCheck();
  }

  /**
   * Puts the grid into a view. Anything that no longer fits the current columns is dropped: a
   * column that was removed, a filter whose operator the column doesn't offer, a sort on a column
   * that can't be sorted. Server-side grids get `(sortChange)`, `(filterChange)` and
   * `(groupChange)` just as if the user had made the changes by hand.
   */
  applyView(view: WeGridSavedView): void {
    if (view.formulaColumns) {
      this.userFormulaColumns = view.formulaColumns;
      this.clearFormulaValues();
    }
    const synthetic: WeGridLayout = { gridKey: this.gridKey, version: this.layoutVersion, columns: view.columns };
    this.internalColumns = mergeGridLayout(this.columnDefs, synthetic, this.layoutVersion, this.headerFilterMode).columns;
    if (view.density) this.density = view.density;
    if (view.filterRowVisible !== undefined) this.filterRowVisible = view.filterRowVisible;
    if (view.striped !== undefined) this.userStriped = view.striped;
    if (view.gridLines !== undefined) this.userGridLines = { ...this.userGridLines, gridLines: view.gridLines };
    if (view.gridLineStyle !== undefined) this.userGridLines = { ...this.userGridLines, gridLineStyle: view.gridLineStyle };
    if (view.gridLineWidth !== undefined) this.userGridLines = { ...this.userGridLines, gridLineWidth: view.gridLineWidth };
    if (view.chart) this.userChartSettings = { ...view.chart };
    if (view.formatRules) this.userFormatRules = view.formatRules;

    const filtersBefore = this.activeFilterSignature();
    this.filterState.clear();
    for (const filter of view.filters ?? []) {
      const col = this.internalColumns.find((c) => c.field === filter.field);
      if (!col?.filterable) continue;
      const allowed = filter.operator === 'in' || weGridFilterOperatorsFor(col.type, col.filterOperators).includes(filter.operator);
      if (allowed) this.filterState.set(col.field, { ...filter });
    }

    const wanted = view.groupFields?.length ? view.groupFields : view.groupField ? [view.groupField] : [];
    const groupFields = this.grouping && !this.treeActive ? this.validGroupFields(wanted) : [];
    if (groupFields.join('\u0000') !== this.groupFields.join('\u0000')) {
      const outerBefore = this.groupField;
      this.groupFields = groupFields;
      this.groupCollapsedKeys.clear();
      if (this.groupField !== outerBefore) this.groupChange.emit(this.groupField);
      this.groupFieldsChange.emit([...this.groupFields]);
    }

    this.recomputeRenderColumns();
    this.refreshDisplayData();

    const sortCol = view.sort ? this.internalColumns.find((c) => c.field === view.sort?.field && c.sortable) : undefined;
    const target = sortCol && view.sort ? view.sort : null;
    const current = this.currentSort?.direction ? this.currentSort : null;
    const thenBy = (view.thenBy ?? []).filter((t) => this.internalColumns.some((c) => c.field === t.field && c.sortable));
    if (target && (target.field !== current?.field || target.direction !== current?.direction || JSON.stringify(thenBy) !== JSON.stringify(this.thenBy))) {
      this.applySort(target.field, target.direction, thenBy);
    } else if (!target && current) {
      this.applySort(current.field, null);
    }

    // Flushed rather than debounced: picking a view is one deliberate click, like resetting
    if (this.activeFilterSignature() !== filtersBefore) {
      this.filterEmit$.next();
      this.filterEmitFlush$.next();
    }

    this.activeViewName = view.name;
    this.viewsPanelOpen = false;
    this.scheduleLayoutSave();
    this.cdr.markForCheck();
  }

  private activeFilterSignature(): string {
    return JSON.stringify(
      Array.from(this.filterState.values())
        .filter(isWeGridFilterActive)
        .map((f) => [f.field, f.operator, f.value ?? null, f.value2 ?? null])
    );
  }

  shareView(view: WeGridSavedView): void {
    const token = weGridEncodeView(view);
    if (this.viewShare.observed) {
      this.viewShare.emit({ view, token });
      return;
    }
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.set(weGridViewParamName(this.gridKey), token);
    const link = url.toString();
    const failed = (): void => this.showNotice(`${this.locale.viewLinkCopyFailed} ${link}`, true);
    if (!navigator.clipboard) {
      failed();
      return;
    }
    navigator.clipboard.writeText(link).then(() => this.showNotice(this.locale.viewLinkCopied, false), failed);
  }

  /** Offers the view a shared link carries — applied only once the user says so, see applySharedView */
  private applyViewFromUrl(): void {
    if (!this.savedViews || typeof window === 'undefined') return;
    const token = new URLSearchParams(window.location.search).get(weGridViewParamName(this.gridKey));
    const view = token ? weGridDecodeView(token) : null;
    if (!view) return;
    this.pendingSharedView = view;
    this.pendingSharedViewDetails = this.describeSharedView(view);
    this.cdr.markForCheck();
  }

  /** Applies the view a shared link carried — offered for saving under its own name */
  applySharedView(): void {
    const view = this.pendingSharedView;
    if (!view) return;
    this.dismissSharedView();
    this.applyView(view);
    this.newViewName = view.name;
  }

  dismissSharedView(): void {
    this.pendingSharedView = null;
    this.pendingSharedViewDetails = [];
    this.cdr.markForCheck();
  }

  private describeSharedView(view: WeGridSavedView): string[] {
    const columnOf = (field: string): WeGridInternalColumn<T> | undefined => this.internalColumns.find((c) => c.field === field);
    const filters = (view.filters ?? []).flatMap((filter) => {
      const col = columnOf(filter.field);
      if (!col || !isWeGridFilterActive(filter)) return [];
      const chipColumn = { type: col.type, format: col.format, minorUnits: col.minorUnits, formatter: col.formatter, header: weGridDisplayHeader(col) };
      return [weGridFilterChipLabel(chipColumn, filter, this.locale, (value) => this.checklistValueLabel(col, value))];
    });
    const renamed = view.columns.flatMap((c) => {
      const col = columnOf(c.field);
      return col && c.headerOverride && c.headerOverride !== weGridDisplayHeader(col) ? [`${weGridDisplayHeader(col)} → ${c.headerOverride}`] : [];
    });
    const added = (view.formulaColumns ?? []).filter((f) => !columnOf(f.field)).map((f) => f.header);
    return [
      ...(filters.length ? [`${this.locale.sharedViewFilters}: ${filters.join('; ')}`] : []),
      ...(renamed.length ? [`${this.locale.sharedViewRenamed}: ${renamed.join('; ')}`] : []),
      ...(added.length ? [`${this.locale.sharedViewAdded}: ${added.join('; ')}`] : [])
    ];
  }

  // ─── Copying to Excel ────────────────────────────────────────────────
  /** Whether the last pointer press was inside this grid — Ctrl+C then copies from it */
  private copyArmed = false;
  private readonly onDocumentPointerDown = (event: PointerEvent): void => {
    this.copyArmed = this.elementRef.nativeElement.contains(event.target as Node);
  };
  private readonly onDocumentCopy = (event: ClipboardEvent): void => {
    if (!this.copyArmed || this.edit) return;
    const target = event.target as HTMLElement | null;
    // Text the user selected, or a text box, is copied by the browser as usual
    if (target?.closest?.('textarea, select, [contenteditable="true"], input:not([type="checkbox"]):not([type="radio"])')) return;
    if (typeof window !== 'undefined' && window.getSelection()?.toString()) return;
    const text = this.copyText();
    if (text === null) return;
    event.clipboardData?.setData('text/plain', text);
    event.preventDefault();
  };

  /**
   * What Ctrl+C copies, as tab-separated text Excel and Google Sheets paste as cells: the selected
   * rows with a header line, else the active cell. Null when there is nothing to copy.
   */
  copyText(): string | null {
    const columns = this.renderColumns;
    const block = this.rangeState;
    // A block of more than one cell is the latest thing the user picked; one cell yields to a row selection
    if (block && (block.cellCount > 1 || this.selectedKeys.size === 0)) return this.rangeText(false);
    if (this.selectedKeys.size > 0) {
      const rows = this.visibleRowsInOrder.filter((row) => this.selectedKeys.has(this.rowKey(row)));
      if (rows.length === 0) return null;
      return weGridToTsv(
        columns.map((c) => weGridDisplayHeader(c)),
        rows.map((row) => columns.map((c) => this.formatCell(row, c)))
      );
    }
    const active = this.activeCell;
    if (!active) return null;
    const row = this.visibleRowsInOrder.find((r) => this.rowKey(r) === active.key);
    const col = columns.find((c) => c.field === active.field);
    return row !== undefined && col ? this.formatCell(row, col) : null;
  }

  // ─── Cell range selection ────────────────────────────────────────────
  /** The block of cells picked under `cellSelection` — held by row key and field, so it survives a re-render */
  private cellRange: { anchor: WeGridCellRef; focus: WeGridCellRef } | null = null;
  private rangeCache: {
    items: unknown;
    columns: unknown;
    range: unknown;
    rows: T[];
    columnList: WeGridInternalColumn<T>[];
    keys: Set<unknown>;
    fields: Set<string>;
    cellCount: number;
  } | null = null;
  private endRangeDrag: (() => void) | null = null;

  /** The block's rows and columns in screen order; null when nothing is selected or a corner left the data */
  private get rangeState() {
    const range = this.cellRange;
    if (!range) return null;
    const cached = this.rangeCache;
    if (cached && cached.items === this.renderItems && cached.columns === this.renderColumns && cached.range === range) {
      return cached.cellCount > 0 ? cached : null;
    }
    const allRows = this.visibleRowsInOrder;
    const keys = allRows.map((row) => this.rowKey(row));
    const columns = this.renderColumns;
    const rowSpan = weGridSpan(keys.indexOf(range.anchor.key), keys.indexOf(range.focus.key));
    const colSpan = weGridSpan(
      columns.findIndex((c) => c.field === range.anchor.field),
      columns.findIndex((c) => c.field === range.focus.field)
    );
    const rows = rowSpan && colSpan ? allRows.slice(rowSpan[0], rowSpan[1] + 1) : [];
    const columnList = rowSpan && colSpan ? columns.slice(colSpan[0], colSpan[1] + 1) : [];
    this.rangeCache = {
      items: this.renderItems,
      columns,
      range,
      rows,
      columnList,
      keys: new Set(rows.map((row) => this.rowKey(row))),
      fields: new Set(columnList.map((c) => c.field)),
      cellCount: rows.length * columnList.length
    };
    return this.rangeCache.cellCount > 0 ? this.rangeCache : null;
  }

  /** The selected block as rows and fields; null when nothing is selected */
  getCellRange(): WeGridCellRange<T> | null {
    const block = this.rangeState;
    return block ? { rows: [...block.rows], fields: block.columnList.map((c) => c.field) } : null;
  }

  clearCellRange(): void {
    if (!this.cellRange) return;
    this.cellRange = null;
    this.cellRangeChange.emit(null);
    this.cdr.markForCheck();
  }

  isInRange(row: T, col: WeGridInternalColumn<T>): boolean {
    const block = this.rangeState;
    return !!block && block.fields.has(col.field) && block.keys.has(this.rowKey(row));
  }

  isRangeFocus(row: T, col: WeGridInternalColumn<T>): boolean {
    const focus = this.cellRange?.focus;
    return !!focus && focus.field === col.field && focus.key === this.rowKey(row);
  }

  /** The block as tab-separated text, optionally under its column headers */
  rangeText(withHeaders: boolean): string | null {
    const block = this.rangeState;
    if (!block) return null;
    return weGridToTsv(
      withHeaders ? block.columnList.map((c) => weGridDisplayHeader(c)) : null,
      block.rows.map((row) => block.columnList.map((c) => this.formatCell(row, c)))
    );
  }

  /** Count, sum, average, min and max of the block — null for a single cell, where they say nothing */
  get rangeStats(): WeGridRangeStats | null {
    const block = this.rangeState;
    if (!block || block.cellCount < 2) return null;
    const values: unknown[] = [];
    const numberColumns = new Set<WeGridInternalColumn<T>>();
    for (const row of block.rows) {
      for (const col of block.columnList) {
        const value = this.cellValue(row, col);
        values.push(value);
        if (typeof value === 'number') numberColumns.add(col);
      }
    }
    // Money from one currency column reads as money ($133.70), as its cells do; anything else as a plain number
    const [only] = numberColumns;
    this.rangeMoneyColumn = numberColumns.size === 1 && only.type === 'currency' && !only.formatter ? only : null;
    return weGridRangeStats(values);
  }
  private rangeMoneyColumn: WeGridInternalColumn<T> | null = null;

  rangeNumber(value: number): string {
    const money = this.rangeMoneyColumn;
    if (money) return formatWeGridColumnValue(value, money, this.valueFormatOptions());
    return value.toLocaleString(this.locale.intlLocale, { maximumFractionDigits: 2 });
  }

  onCellMouseDown(event: MouseEvent, row: T, col: WeGridInternalColumn<T>): void {
    if (!this.cellSelection || event.button !== 0 || this.isCellEditing(row, col)) return;
    const td = event.currentTarget instanceof Element ? event.currentTarget : null;
    // A button, checkbox or link inside the cell keeps its press
    if (weGridIsInteractiveTarget(event, td)) return;
    const cell = { key: this.rowKey(row), field: col.field };
    this.setCellRange(event.shiftKey && this.cellRange ? { anchor: this.cellRange.anchor, focus: cell } : { anchor: cell, focus: cell }, false);
    // No text selection while dragging across cells; the row still takes focus for the arrow keys
    event.preventDefault();
    (td?.closest('tr') as HTMLElement | null)?.focus({ preventScroll: true });
    this.startRangeDrag();
  }

  private setCellRange(range: { anchor: WeGridCellRef; focus: WeGridCellRef }, emit = true): void {
    this.cellRange = range;
    if (emit) this.cellRangeChange.emit(this.getCellRange());
    this.cdr.markForCheck();
  }

  // shortcut: mouse only — a touch drag scrolls the grid instead; Shift+tap or the keys grow the block there
  private startRangeDrag(): void {
    this.endRangeDrag?.();
    const host = this.elementRef.nativeElement as HTMLElement;
    const move = (event: PointerEvent): void => {
      const target = event.target instanceof Element ? event.target : null;
      const td = target?.closest('td[data-we-grid-field]');
      const tr = td?.closest('tr[data-we-grid-item]');
      if (!td || !tr || !host.contains(tr) || !this.cellRange) return;
      const item = this.visibleItems[Number(tr.getAttribute('data-we-grid-item'))];
      const field = td.getAttribute('data-we-grid-field');
      if (item?.kind !== 'row' || !field) return;
      const key = this.rowKey(item.row);
      const { anchor, focus } = this.cellRange;
      if (focus.key === key && focus.field === field) return;
      this.ngZone.run(() => this.setCellRange({ anchor, focus: { key, field } }, false));
    };
    const end = (): void => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', up);
      this.endRangeDrag = null;
    };
    const up = (): void => {
      end();
      this.ngZone.run(() => this.cellRangeChange.emit(this.getCellRange()));
    };
    this.ngZone.runOutsideAngular(() => {
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', up);
    });
    this.endRangeDrag = end;
  }

  /** Arrow keys move the block's focus cell (Shift grows the block); Escape clears it. True when handled. */
  private onRangeKeydown(event: KeyboardEvent): boolean {
    if (!this.cellSelection || !this.cellRange) return false;
    if (event.key === 'Escape') {
      this.clearCellRange();
      return true;
    }
    const steps: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, this.isRtl ? 1 : -1],
      ArrowRight: [0, this.isRtl ? -1 : 1]
    };
    const step = steps[event.key];
    if (!step) return false;
    const rows = this.visibleRowsInOrder;
    const columns = this.renderColumns;
    const { anchor, focus } = this.cellRange;
    const r = rows.findIndex((row) => this.rowKey(row) === focus.key);
    const c = columns.findIndex((col) => col.field === focus.field);
    if (r === -1 || c === -1) return false;
    const row = rows[Math.min(rows.length - 1, Math.max(0, r + step[0]))];
    const col = columns[Math.min(columns.length - 1, Math.max(0, c + step[1]))];
    const next = { key: this.rowKey(row), field: col.field };
    this.setCellRange(event.shiftKey ? { anchor, focus: next } : { anchor: next, focus: next });
    this.revealColumn(next.field);
    this.focusRangeRow(next.key);
    return true;
  }

  /** Moves focus to the row holding the block's focus cell, scrolling a virtual grid to it first */
  private focusRangeRow(key: unknown): void {
    this.revealVirtualItem(key);
    this.cdr.detectChanges();
    const index = this.visibleItems.findIndex((item) => item.kind === 'row' && this.rowKey(item.row) === key);
    (this.elementRef.nativeElement as HTMLElement).querySelector<HTMLElement>(`tr[data-we-grid-item="${index}"]`)?.focus();
  }

  /** The built-in items a right click on a selected block offers */
  private rangeMenuItems(): WeGridMenuItem[] {
    const copy = (withHeaders: boolean): void => {
      const text = this.rangeText(withHeaders);
      if (text === null) return;
      const failed = (): void => this.showNotice(this.locale.cellCopyFailed, true);
      if (typeof navigator === 'undefined' || !navigator.clipboard) return failed();
      navigator.clipboard.writeText(text).then(() => undefined, failed);
    };
    const exportItem = (format: WeGridExportFormat): WeGridMenuItem => ({
      id: `we-range-export-${format}`,
      label: this.exportFormatLabel(format),
      icon: this.exportFormatIcon(format),
      action: () => this.exportRange(format)
    });
    return [
      { id: 'we-range-copy', label: this.locale.cellCopy, icon: 'copy', action: () => copy(false) },
      { id: 'we-range-copy-headers', label: this.locale.cellCopyWithHeaders, icon: 'copy', action: () => copy(true) },
      { id: 'we-range-export', label: this.locale.cellExportRange, icon: 'download', children: (['csv', 'xlsx', 'pdf'] as const).map(exportItem) },
      {
        id: 'we-range-chart',
        label: this.locale.chartRange,
        icon: 'chart',
        separatorBefore: true,
        children: WE_GRID_RANGE_CHART_TYPES.map((type) => ({ id: `we-range-chart-${type}`, label: this.locale.chartTypeLabels[type], action: () => this.openRangeChart(type) }))
      }
    ];
  }

  // ─── Pinned rows ─────────────────────────────────────────────────────
  /** Where each pinned row sticks in a bounded grid — measured, so it sits flush under the header and over the summary */
  pinnedTopOffsets: number[] = [];
  pinnedBottomOffsets: number[] = [];
  private pinnedObserver: ResizeObserver | null = null;

  /** Re-measures the pinned rows' sticky offsets whenever the table changes size — observed only while there are any */
  private observePinnedRows(): void {
    const wanted = this.pinnedTopRows.length > 0 || this.pinnedBottomRows.length > 0;
    if (!wanted) {
      this.pinnedObserver?.disconnect();
      this.pinnedObserver = null;
    }
    if (!wanted || this.pinnedObserver || typeof ResizeObserver === 'undefined') return;
    const table = this.scrollAreaRef?.nativeElement.querySelector('.we-grid__table');
    if (!table) return;
    this.ngZone.runOutsideAngular(() => {
      this.pinnedObserver = new ResizeObserver(() => this.measurePinnedRows(table));
      this.pinnedObserver.observe(table);
    });
  }

  private measurePinnedRows(table: Element): void {
    if (!this.pinnedTopRows.length && !this.pinnedBottomRows.length) return;
    const heights = (selector: string) => Array.from(table.querySelectorAll<HTMLElement>(selector)).map((tr) => tr.offsetHeight);
    const head = table.querySelector<HTMLElement>(':scope > thead')?.offsetHeight ?? 0;
    const foot = table.querySelector<HTMLElement>(':scope > tfoot')?.offsetHeight ?? 0;
    const top: number[] = [];
    heights(':scope > tbody.we-grid__pinned-body--top > tr').reduce((at, h) => (top.push(at), at + h), head);
    const bottom: number[] = [];
    heights(':scope > tbody.we-grid__pinned-body--bottom > tr').reduceRight((at, h) => (bottom.unshift(at), at + h), foot);
    if (top.join() === this.pinnedTopOffsets.join() && bottom.join() === this.pinnedBottomOffsets.join()) return;
    this.ngZone.run(() => {
      this.pinnedTopOffsets = top;
      this.pinnedBottomOffsets = bottom;
      this.cdr.markForCheck();
    });
  }

  // ─── Range charts ────────────────────────────────────────────────────
  /** The open chart dialog — the rows and columns it charts, frozen when it opened */
  chartDialog: { rows: T[]; columns: WeGridChartColumn<T>[]; groupColumns: WeGridChartColumn<T>[]; type: WeGridRangeChartType | null; settings: WeGridChartSettings | undefined } | null = null;

  /**
   * Opens the chart dialog over the selected block (`cellSelection`) — or, with no block, over the
   * filtered rows and the visible columns. On a grouped grid the group columns are offered as
   * categories, and the first one is the default. Without a `type` it opens with the one the user
   * picked last, else the one the data suggests.
   */
  openRangeChart(type?: WeGridRangeChartType): void {
    const block = this.rangeState;
    const rows = block ? [...block.rows] : this.treeActive ? [...this.treeFilteredRows] : [...this.displayData];
    const columns = block ? block.columnList : this.renderColumns;
    const groupColumns = this.groupFields
      .filter((field) => !columns.some((c) => c.field === field))
      .map((field) => this.internalColumns.find((c) => c.field === field))
      .filter((c): c is WeGridInternalColumn<T> => !!c);
    this.chartDialog = {
      rows,
      columns: columns.map((c) => this.chartColumn(c, rows)),
      groupColumns: groupColumns.map((c) => this.chartColumn(c, rows)),
      type: type ?? null,
      settings: this.userChartSettings
    };
    this.cdr.markForCheck();
  }

  /** The dialog's look changed — remembered for the next opening, saved with the layout */
  onChartSettings(settings: WeGridChartSettings): void {
    this.userChartSettings = settings;
    this.scheduleLayoutSave();
  }

  closeRangeChart(): void {
    this.chartDialog = null;
    this.cdr.markForCheck();
  }

  /** A click on a chart category filters the grid by it, as "filter by this value" does */
  onChartFilter(event: { field: string; value: unknown }): void {
    this.applyQuickFilter(event.field, event.value);
    this.cdr.markForCheck();
  }

  private chartColumn(col: WeGridInternalColumn<T>, rows: readonly T[]): WeGridChartColumn<T> {
    const value = (row: T): unknown => {
      const v = this.cellValue(row, col);
      return v instanceof WeGridFormulaError ? null : v;
    };
    const kind = weGridValueKind(col.type);
    // A custom or formula column counts as numeric when its first filled value is a number
    const sample = rows.map(value).find((v) => v !== null && v !== undefined && v !== '');
    return {
      field: col.field,
      header: weGridDisplayHeader(col),
      numeric: kind === 'number' || ((!col.type || col.type === 'custom' || !!col.formula) && typeof sample === 'number'),
      filterable: col.filterable && weGridQuickFilterOperator(col) !== null,
      value,
      text: (row) => this.formatCell(row, col),
      // The same value "filter by this value" uses: raw codes on a checklist, else the label when there is one
      filterValue: (row) => (col.headerFilterMode !== 'checklist' && col.displayValue ? col.displayValue(row) : getNestedValue(row, col.field)),
      // An average of whole numbers has decimals, and a formatter is written for row values — both show plain numbers
      format: (n) =>
        col.formatter || col.type === 'integer'
          ? n.toLocaleString(this.locale.intlLocale, { maximumFractionDigits: 2 })
          : formatWeGridColumnValue(n, col, this.valueFormatOptions())
    };
  }

  /** Writes the selected block — its rows, and only its columns — through the grid's exporter */
  exportRange(format: WeGridExportFormat): void {
    const block = this.rangeState;
    if (!block) return;
    const table = this.buildExportTable(block.rows, format === 'xlsx', undefined, block.fields);
    table.summary = null;
    void Promise.resolve(this.exporter.export(table, format)).catch((error: unknown) => {
      this.showNotice(this.describeError(error, this.locale.saveFailed), true);
    });
  }

  // ─── Pasting a spreadsheet range ─────────────────────────────────────
  get pasteEnabled(): boolean {
    return this.editable && this.allowPaste;
  }

  isActiveCell(row: T, col: WeGridInternalColumn<T>): boolean {
    return this.activeCell !== null && this.activeCell.field === col.field && this.activeCell.key === this.rowKey(row);
  }

  onCellClick(event: MouseEvent, row: T, col: WeGridInternalColumn<T>, rowIndex = -1): void {
    if (this.cellClick.observed && !this.isFromInteractiveTarget(event)) this.cellClick.emit({ row, rowIndex, field: col.field, value: this.cellValue(row, col) });
    if (col.stopRowEvents.includes('click')) event.stopPropagation();
    if (this.pasteEnabled && !this.isCellEditing(row, col)) this.activeCell = { key: this.rowKey(row), field: col.field };
  }

  onPaste(event: ClipboardEvent): void {
    if (!this.pasteEnabled || !this.activeCell || this.edit) return;
    // A paste into an editor, the filter row or any other text box is that control's business
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
    const text = event.clipboardData?.getData('text/plain') ?? '';
    if (text === '') return;
    event.preventDefault();
    this.pasteTable(weGridParseClipboardTable(text));
  }

  /** The rows in the order the user sees them — grouped, a collapsed group's rows are skipped */
  private get visibleRowsInOrder(): T[] {
    return this.renderItems.flatMap((item) => (item.kind === 'row' ? [item.row] : []));
  }

  private pasteTable(table: string[][]): void {
    const anchor = this.activeCell;
    if (!anchor) return;
    const rows = this.visibleRowsInOrder;
    const startRow = rows.findIndex((row) => this.rowKey(row) === anchor.key);
    const startCol = this.renderColumns.findIndex((c) => c.field === anchor.field);
    if (startRow === -1 || startCol === -1) return;

    const updates: WeGridPastedRow<T>[] = [];
    const created: T[] = [];
    const errors: string[] = [];
    let cellCount = 0;
    let droppedRows = 0;

    table.forEach((cells, offset) => {
      const original = rows[startRow + offset] as T | undefined;
      if (!original && !this.allowAdd) {
        droppedRows++;
        return;
      }
      // Cells are laid over the columns as the user sees them; read-only columns keep their value
      const values: Record<string, unknown> = {};
      cells.forEach((raw, c) => {
        const col = this.renderColumns[startCol + c];
        if (!col || !col.editable || (original && this.isMappedTreeCell(original, col))) return;
        const { value, ok } = this.coercePastedValue(raw, col);
        const cellName = `${weGridDisplayHeader(col)} (${startRow + offset + 1})`;
        if (!ok) {
          errors.push(`${cellName}: "${raw}"`);
          return;
        }
        if (col.required && (value === null || value === '')) {
          errors.push(`${cellName}: ${this.locale.requiredField}`);
          return;
        }
        values[col.field] = value;
      });

      if (!original) {
        const row = { ...((this.newRowTemplate ?? {}) as object) } as T;
        for (const [field, value] of Object.entries(values)) setNestedValue(row, field, value);
        created.push(row);
        cellCount += Object.keys(values).length;
        return;
      }
      const changes: Record<string, unknown> = {};
      for (const [field, value] of Object.entries(values)) {
        if (!weGridSameEditValue(getNestedValue(original, field), value)) changes[field] = value;
      }
      if (Object.keys(changes).length === 0) return;
      const row = { ...(original as object) } as T;
      for (const [field, value] of Object.entries(changes)) setNestedValue(row, field, value);
      updates.push({ row, original, rowIndex: this.displayData.indexOf(original), changes });
      cellCount += Object.keys(changes).length;
    });

    const parts = [this.locale.pasteApplied(cellCount)];
    if (droppedRows > 0) parts.push(this.locale.pasteRowsDropped(droppedRows));
    if (errors.length > 0) parts.push(`${this.locale.pasteInvalidCells} ${errors.slice(0, 10).join(', ')}`);
    const summary = parts.join(' · ');
    const hasProblems = droppedRows > 0 || errors.length > 0;

    if (updates.length === 0 && created.length === 0) {
      this.showNotice(summary, hasProblems);
      return;
    }

    this.commitRowBatch(updates, created, errors, summary, hasProblems);
  }

  /**
   * Hands a batch of row changes to `(rowsPaste)`, or applies them to the rows itself when nobody
   * listens — shared by spreadsheet paste and the macro `SET` step.
   */
  private commitRowBatch(updates: WeGridPastedRow<T>[], created: T[], errors: string[], summary: string, hasProblems: boolean): void {
    if (!this.rowsPaste.observed) {
      for (const update of updates) {
        for (const [field, value] of Object.entries(update.changes)) setNestedValue(update.original, field, value);
      }
      if (created.length > 0) this.data = [...this.data, ...created];
      this.refreshDisplayData();
      this.showNotice(summary, hasProblems);
      return;
    }

    this.rowsPaste.emit({
      updates,
      created,
      errors,
      done: (success, error) => this.showNotice(success ? summary : (error ?? this.locale.saveFailed), !success || hasProblems)
    });
  }

  /** A pasted text in the column's terms — a select column also accepts an option's label */
  private coercePastedValue(raw: string, col: WeGridInternalColumn<T>): { value: unknown; ok: boolean } {
    if (col.editorOptions && raw.trim() !== '') {
      const text = weGridFoldCase(raw.trim(), this.locale.intlLocale);
      const option = col.editorOptions.find(
        (o) =>
          weGridFoldCase(o.label, this.locale.intlLocale) === text ||
          weGridFoldCase(String(o.value), this.locale.intlLocale) === text
      );
      return option ? { value: option.value, ok: true } : { value: null, ok: false };
    }
    return weGridCoerceImportValue(raw, this.importColumn(col));
  }

  /** The column as the import/paste converter sees it */
  private importColumn(col: WeGridInternalColumn<T>): WeGridImportColumn {
    return {
      field: col.field,
      header: weGridDisplayHeader(col),
      type: col.type,
      minorUnitFactor:
        col.type === 'currency' && col.minorUnits
          ? 10 ** weGridCurrencyFractionDigits(weGridResolveCurrency(col.format, this.locale.intlCurrency))
          : 1
    };
  }

  // ─── Column width dragging ───────────────────────────────────────────
  /** Double-clicking a column's right border fits it to its content, like a spreadsheet */
  onResizeHandleDblClick(event: MouseEvent, col: WeGridInternalColumn<T>): void {
    event.stopPropagation();
    this.handleMenuAction({ type: 'autofit', field: col.field });
  }

  // NOTE: this used to listen on `document` — every pixel of movement re-entered the zone and
  // triggered change detection for the WHOLE application, and if the pointer left the window and
  // pointerup never fired, the subscription stayed open until the component was destroyed. Using
  // setPointerCapture pins events to the handle element (they keep arriving even once the cursor
  // moves outside it) and pointercancel/lostpointercapture are also treated as an end condition.
  onResizeStart(event: PointerEvent, col: WeGridInternalColumn<T>, _thEl: HTMLElement): void {
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const startWidth = col.width;
    col.autoFitPending = false;
    const handleEl = event.currentTarget as HTMLElement;
    const pointerId = event.pointerId;
    const stop$ = new Subject<void>();

    try {
      handleEl.setPointerCapture(pointerId);
    } catch {
      // Not available in some environments (e.g. unit tests) — ignore silently, dragging still works
    }

    this.ngZone.runOutsideAngular(() => {
      fromEvent<PointerEvent>(handleEl, 'pointermove')
        .pipe(takeUntil(stop$), takeUntil(this.destroy$))
        .subscribe((moveEvent) => {
          const delta = moveEvent.clientX - startX;
          const next = Math.max(col.minWidth, Math.round(startWidth + delta));
          if (next === col.width) return;
          col.width = next;
          // If a pinned column's width changed, the offset of subsequent pinned columns must be recomputed too
          if (col.pinned) this.recomputeRenderColumns();
          else this.updateColumnWindow();
          // NOTE: staying outside the zone and triggering this component's own CD directly —
          // ngZone.run(...) here would trigger ApplicationRef.tick() and cancel out the benefit of
          // runOutsideAngular (clientX is an integer, so this fires on nearly every drag event).
          // OnPush + destroy$ already protect us; detectChanges() doesn't leak outside this component's tree.
          this.cdr.detectChanges();
        });

      merge(
        fromEvent<PointerEvent>(handleEl, 'pointerup'),
        fromEvent<PointerEvent>(handleEl, 'pointercancel'),
        fromEvent<PointerEvent>(handleEl, 'lostpointercapture')
      )
        .pipe(take(1), takeUntil(this.destroy$))
        .subscribe(() => {
          stop$.next();
          stop$.complete();
          try {
            handleEl.releasePointerCapture(pointerId);
          } catch {
            // may already be released
          }
          this.ngZone.run(() => {
            this.scheduleLayoutSave();
            this.cdr.markForCheck();
          });
        });
    });
  }

  // ─── Column drag-and-drop reordering ─────────────────────────────────
  onColumnDrop(event: CdkDragDrop<WeGridInternalColumn<T>[]>): void {
    const from = this.dragRenderIndex(event.previousIndex);
    const to = this.dragRenderIndex(event.currentIndex);
    const moving = this.renderColumns[from];
    const allowed = event.previousIndex !== event.currentIndex && !(moving && !this.dropSortPredicate(event.currentIndex, { data: moving }));
    this.dragColumns = null;
    if (!allowed) {
      if (this.updateColumnWindow()) this.cdr.markForCheck();
      return;
    }
    moveItemInArray(this.renderColumns, from, to);
    this.renumberColumnOrder();
    // When the order changes, pinned columns' left/right offsets must also be recomputed —
    // otherwise the DOM order changes but the old offsets remain, and pinned columns overlap on horizontal scroll.
    this.recomputeRenderColumns();
    this.scheduleLayoutSave();
    this.cdr.markForCheck();
  }

  // ─── Header / cell context menu ────────────────────────────────────────
  onHeaderContextMenu(event: MouseEvent, col: WeGridInternalColumn<T>): void {
    event.preventDefault();
    this.openHeaderMenu({ x: event.clientX, y: event.clientY }, col);
  }

  onHeaderKeydown(event: KeyboardEvent, col: WeGridInternalColumn<T>, thEl: HTMLElement): void {
    if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
      event.preventDefault();
      this.openHeaderMenu(thEl, col);
      return;
    }
    if ((event.key === 'Enter' || event.key === ' ') && event.target === thEl && col.sortable) {
      event.preventDefault();
      this.onHeaderLabelClick(col, { shiftKey: event.shiftKey } as MouseEvent);
      return;
    }
    // Alt+arrows move the focused header. Only on the header itself — Alt+arrow means back/forward
    // to the browser everywhere else, and a control inside the header owns its own keys.
    if (event.altKey && (event.key === 'ArrowLeft' || event.key === 'ArrowRight') && event.target === thEl) {
      event.preventDefault();
      const towardsEnd = (event.key === 'ArrowRight') !== this.isRtl;
      const moved = this.moveColumn(col, event.shiftKey ? (towardsEnd ? 'last' : 'first') : towardsEnd ? 1 : -1);
      if (moved) this.focusMovedHeader(col, thEl);
    }
  }

  /**
   * Keeps the keyboard on a header after its column moved. The element moves with its column — but
   * under virtualColumns a column moved out of the window loses it, so the column is scrolled into
   * view and its new header focused.
   */
  private focusMovedHeader(col: WeGridInternalColumn<T>, thEl: HTMLElement | null): void {
    setTimeout(() => {
      if (!this.virtualColumns) {
        thEl?.focus();
        return;
      }
      this.revealColumn(col.field);
      this.cdr.detectChanges();
      const headers = (this.elementRef.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.we-grid__header-row th[role="columnheader"]');
      headers[this.viewColumns.filter((c) => !this.isColPad(c)).indexOf(col)]?.focus();
    });
  }

  private get isRtl(): boolean {
    if (typeof window === 'undefined') return false;
    return window.getComputedStyle(this.elementRef.nativeElement).direction === 'rtl';
  }

  /** The keyboard twin of dragging the resize handle — see docs/api.md for the keys */
  onResizeKeydown(event: KeyboardEvent, col: WeGridInternalColumn<T>, thEl: HTMLElement): void {
    const step = event.shiftKey ? 32 : 8;
    let next: number | null = null;
    switch (event.key) {
      case 'ArrowRight':
        next = col.width + (this.isRtl ? -step : step);
        break;
      case 'ArrowLeft':
        next = col.width + (this.isRtl ? step : -step);
        break;
      case 'Home':
        next = col.minWidth;
        break;
      case 'Enter':
        event.preventDefault();
        event.stopPropagation();
        this.handleMenuAction({ type: 'autofit', field: col.field });
        return;
      case 'Escape':
        event.preventDefault();
        event.stopPropagation();
        thEl.focus();
        return;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    const width = Math.max(col.minWidth, Math.round(next));
    if (width === col.width) return;
    col.width = width;
    col.autoFitPending = false;
    this.recomputeRenderColumns();
    this.scheduleLayoutSave();
    this.cdr.markForCheck();
  }

  /**
   * Moves a visible column inside its pin group (left, unpinned, right) — by one place, or to the
   * group's first/last place. A `lockOrder` column never moves and nothing passes it; the move
   * stops at the last free place. Returns whether anything moved.
   */
  moveColumn(col: WeGridInternalColumn<T>, to: 1 | -1 | 'first' | 'last'): boolean {
    const target = this.moveTargetIndex(col, to);
    if (target === null) return false;
    const from = this.renderColumns.indexOf(col);
    moveItemInArray(this.renderColumns, from, target);
    this.renumberColumnOrder();
    this.recomputeRenderColumns();
    this.scheduleLayoutSave();
    this.announce(this.locale.columnMoved(weGridDisplayHeader(col), this.renderColumns.indexOf(col) + 1));
    this.cdr.markForCheck();
    return true;
  }

  /** Index in `renderColumns` a move would land on, or null when it can't move that way */
  private moveTargetIndex(col: WeGridInternalColumn<T>, to: 1 | -1 | 'first' | 'last'): number | null {
    if (col.lockOrder) return null;
    const list = this.renderColumns;
    const from = list.indexOf(col);
    if (from === -1) return null;
    const group = list.map((_, i) => i).filter((i) => (list[i].pinned ?? null) === (col.pinned ?? null));
    const pos = group.indexOf(from);
    const goal = to === 'first' ? 0 : to === 'last' ? group.length - 1 : Math.min(Math.max(pos + to, 0), group.length - 1);
    const step = goal > pos ? 1 : -1;
    let reached = pos;
    while (reached !== goal && !list[group[reached + step]].lockOrder) reached += step;
    return reached === pos ? null : group[reached];
  }

  /** A drop list index counts the rendered headers only; this is the same column's index in `renderColumns` */
  private dragRenderIndex(index: number): number {
    if (!this.virtualColumns) return index;
    const rendered = this.dragColumns ?? this.viewColumns.filter((c) => !this.isColPad(c));
    // Past the last rendered header (a drop at the very end): the last column of all
    return index < rendered.length ? this.renderColumns.indexOf(rendered[index]) : this.renderColumns.length - 1;
  }

  /** Writes the visible order back to `order`, hidden columns after the visible ones */
  private renumberColumnOrder(): void {
    this.renderColumns.forEach((c, i) => (c.order = i));
    this.internalColumns.filter((c) => !c.visible).forEach((c, i) => (c.order = this.renderColumns.length + i));
  }

  /**
   * Drag-and-drop guard: a locked column's place can't be taken, a drag can't cross one, and a
   * column pinned to one side can't be dropped among the other side's columns.
   */
  readonly dropSortPredicate = (dropIndex: number, drag: { data: unknown }): boolean => {
    const dragged = drag.data as WeGridInternalColumn<T>;
    if (dragged.lockOrder) return false;
    const index = this.dragRenderIndex(dropIndex);
    const target = this.renderColumns[index];
    if (!target || target === dragged) return true;
    if (target.lockOrder) return false;
    if (dragged.pinned && target.pinned && dragged.pinned !== target.pinned) return false;
    const from = this.renderColumns.indexOf(dragged);
    const [lo, hi] = from < index ? [from, index] : [index, from];
    return !this.renderColumns.slice(lo + 1, hi).some((c) => c.lockOrder);
  };

  /**
   * Opens the columns menu — the toolbar menu, without the column-specific items — anchored to
   * `anchor`, or to the toolbar's Columns button, or (with `toolbar='none'`) to the grid's top
   * corner. Focus returns to the anchor when the menu closes.
   */
  openColumnsMenu(anchor?: HTMLElement): void {
    const origin = anchor ?? this.gearButtonRef?.nativeElement;
    if (origin) {
      this.openHeaderMenu(origin, null);
      return;
    }
    const rect = (this.elementRef.nativeElement as HTMLElement).getBoundingClientRect();
    this.openHeaderMenu({ x: this.isRtl ? rect.right : rect.left, y: rect.top }, null);
  }

  openColumnsMenuFromToolbar(): void {
    this.openColumnsMenu();
  }

  /**
   * Right-click on a cell — opens the `rowContextMenu` menu, else only takes effect while `grouping=true`. While false it returns
   * early and NEVER calls `preventDefault`, so the browser's default context menu keeps working
   * exactly as it did on existing screens (the handler is bound but stays inert).
   */
  onCellContextMenu(event: MouseEvent, col: WeGridInternalColumn<T>, row: T): void {
    // A cell that keeps its right click, or a control under ignoreInteractiveTargets, gets the
    // browser's own menu — copy and paste in an input must keep working.
    if (col.stopRowEvents.includes('contextmenu')) {
      event.stopPropagation();
      return;
    }
    if (this.isFromInteractiveTarget(event)) return;
    if (this.openRowMenu({ x: event.clientX, y: event.clientY }, row, col.field)) {
      event.preventDefault();
      return;
    }
    if (!this.grouping) return;
    event.preventDefault();
    this.openCellColumnMenu({ x: event.clientX, y: event.clientY }, col, row);
  }

  /** The column menu of a cell, with "filter by this value" — what a right click opens under `grouping` */
  private openCellColumnMenu(origin: WeGridMenuOrigin, col: WeGridInternalColumn<T>, row: T): void {
    const raw = getNestedValue(row, col.field);
    if (col.headerFilterMode === 'checklist') {
      // A checklist filters on raw codes, so the raw value travels and its label is remembered for
      // the chip — the row it came from is gone by the time the chip renders.
      if (col.displayValue && raw !== null && raw !== undefined && raw !== '') {
        this.checklistLabelsFor(col.field).set(weGridFilterValueKey(raw), col.displayValue(row));
      }
      this.openHeaderMenu(origin, col, { value: raw });
      return;
    }
    // When displayValue is given, "filter by this value" uses the label the user sees instead of the raw code
    const value = col.displayValue ? col.displayValue(row) : raw;
    this.openHeaderMenu(origin, col, { value });
  }

  /** Right click on a row outside the data cells (selection and expand columns) */
  onRowContextMenu(event: MouseEvent, row: T): void {
    if (event.defaultPrevented || this.isFromInteractiveTarget(event)) return;
    if (this.openRowMenu({ x: event.clientX, y: event.clientY }, row, null)) event.preventDefault();
  }

  /** ContextMenu / Shift+F10 on the row or on a control inside it */
  onRowKeydown(event: KeyboardEvent, row: T): void {
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (target?.matches('tr') && this.onRangeKeydown(event)) {
      event.preventDefault();
      return;
    }
    if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return;
    const focus = this.cellSelection ? this.cellRange?.focus : undefined;
    const field = focus && focus.key === this.rowKey(row) ? focus.field : null;
    if (target && this.openRowMenu(target, row, field)) event.preventDefault();
  }

  /**
   * Opens the row menu — the built-in block items under `cellSelection`, then `rowContextMenu`'s;
   * false when there is nothing to show (the browser keeps its menu)
   */
  private openRowMenu(origin: WeGridMenuOrigin, row: T, field: string | null): boolean {
    const column = field === null ? undefined : this.renderColumns.find((c) => c.field === field);
    // A right click outside the block starts a new one on that cell, as in a spreadsheet
    if (this.cellSelection && column && !this.isInRange(row, column)) {
      const cell = { key: this.rowKey(row), field: column.field };
      this.setCellRange({ anchor: cell, focus: cell });
    }
    const rangeItems = this.cellSelection && this.rangeState ? this.rangeMenuItems() : [];
    // The block's items take the right click, so the cell's column menu that `grouping` opens there moves into it
    if (rangeItems.length > 0 && this.grouping && column) {
      rangeItems.push({ id: 'we-column-menu', label: this.locale.cellColumnMenu, icon: 'listSettings', separatorBefore: true, action: () => this.openCellColumnMenu(origin, column, row) });
    }
    let items: WeGridMenuItem[] = [];
    if (this.rowContextMenu) {
      if (this.selectable !== 'none' && !this.isSelected(row)) {
        this.selectedKeys.clear();
        this.selectedKeys.add(this.rowKey(row));
        this.emitSelectionChange();
      }
      const selectedRows = this.selectable === 'none' ? [row] : this.selectedRows;
      items = this.rowContextMenu(row, { field, selectedRows }) ?? [];
    }
    if (rangeItems.length > 0 && items.length > 0) items = [...rangeItems, { ...items[0], separatorBefore: true }, ...items.slice(1)];
    else if (rangeItems.length > 0) items = rangeItems;
    if (!items.length) return false;

    const returnFocusEl = origin instanceof HTMLElement ? origin : null;
    this.createMenuOverlay(origin, returnFocusEl);
    const componentRef = this.overlayRef!.attach(new ComponentPortal(WeGridRowMenuComponent));
    componentRef.setInput('items', items);
    componentRef.instance.itemClick.pipe(takeUntil(this.destroy$)).subscribe((item: WeGridMenuItem) => {
      this.closeHeaderMenu(returnFocusEl);
      item.action?.();
      this.rowMenuItemClick.emit({ item, row });
    });
    componentRef.changeDetectorRef.detectChanges();
    componentRef.instance.focusFirstItem();
    return true;
  }

  private openHeaderMenu(origin: WeGridMenuOrigin, column: WeGridInternalColumn<T> | null, cellCtx?: { value: unknown }): void {
    if (column) this.warnIfNumericCustomColumn(column);
    const returnFocusEl = origin instanceof HTMLElement ? origin : (this.gearButtonRef?.nativeElement ?? null);
    this.createMenuOverlay(origin, returnFocusEl);

    const portal = new ComponentPortal(WeGridHeaderMenuComponent);
    const componentRef = this.overlayRef!.attach(portal);
    componentRef.setInput('column', column);
    componentRef.setInput('allColumns', this.internalColumns);
    componentRef.setInput('density', this.density);
    componentRef.setInput('sort', this.currentSort);
    componentRef.setInput('enableGrouping', this.grouping && !this.treeActive);
    componentRef.setInput('treeMode', this.treeActive);
    componentRef.setInput('treeAllExpanded', this.treeActive && this.treeAllExpanded);
    componentRef.setInput('formatting', this.formatting);
    componentRef.setInput('allowFormulaColumns', this.allowFormulaColumns);
    componentRef.setInput('striped', this.stripedActive);
    componentRef.setInput('showGridLines', this.gridLinesMenu);
    componentRef.setInput('gridLines', this.gridLinesActive);
    componentRef.setInput('gridLineStyle', this.gridLineStyleActive);
    componentRef.setInput('gridLineWidth', this.gridLineWidthActive);
    componentRef.setInput('groupField', this.groupField);
    componentRef.setInput('groupFields', this.groupFields);
    componentRef.setInput('cellValue', cellCtx?.value);
    componentRef.setInput('hasCellValue', !!cellCtx);
    componentRef.setInput('canMoveLeft', !!column && this.moveTargetIndex(column, this.isRtl ? 1 : -1) !== null);
    componentRef.setInput('canMoveRight', !!column && this.moveTargetIndex(column, this.isRtl ? -1 : 1) !== null);

    componentRef.instance.action.pipe(takeUntil(this.destroy$)).subscribe((action) => {
      this.handleMenuAction(action);
      if (action.type === 'toggle-column') {
        componentRef.setInput('allColumns', this.internalColumns);
      } else {
        this.closeHeaderMenu(returnFocusEl);
      }
    });

    // NOTE: right after overlay.attach() the @ViewChildren query may not have resolved yet —
    // the queueMicrotask inside focusFirstItem() could lose the race against Angular's own CD
    // microtask (the menu opens but focus stayed on the header). Forcing a synchronous view check
    // here guarantees ViewChildren is populated before we try to focus it.
    componentRef.changeDetectorRef.detectChanges();
    componentRef.instance.focusFirstItem();
  }

  /** One grid menu on the page at a time: closes any other, then opens an empty menu overlay at `origin` */
  private createMenuOverlay(origin: WeGridMenuOrigin, returnFocusEl: HTMLElement | null): void {
    weGridOpenMenuCloser?.();
    this.closeHeaderMenu();
    this.closeFilterPopover();

    const positionStrategy = this.overlay
      .position()
      .flexibleConnectedTo(origin)
      .withPositions([
        { originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 4 },
        { originX: 'start', originY: 'top', overlayX: 'start', overlayY: 'bottom', offsetY: -4 },
        { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 4 },
        { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -4 }
      ])
      .withPush(true)
      .withViewportMargin(8);

    this.overlayRef = this.overlay.create({
      positionStrategy,
      scrollStrategy: this.overlay.scrollStrategies.reposition(),
      hasBackdrop: true,
      backdropClass: 'we-grid-menu-backdrop',
      panelClass: 'we-grid-menu-panel'
    });

    weGridOpenMenuCloser = () => this.closeHeaderMenu();

    this.overlayRef
      .backdropClick()
      .pipe(take(1), takeUntil(this.destroy$))
      .subscribe(() => this.closeHeaderMenu(returnFocusEl));

    this.overlayRef
      .keydownEvents()
      .pipe(takeUntil(this.destroy$))
      .subscribe((e) => {
        if (e.key === 'Escape') this.closeHeaderMenu(returnFocusEl);
      });
  }

  // type: 'custom' hides the fact that the data could actually be numeric — to nudge the
  // developer toward the correct column definition, we sample a few loaded rows and log a
  // one-time console warning.
  private warnIfNumericCustomColumn(col: WeGridInternalColumn<T>): void {
    if (!isDevMode() || col.type !== 'custom' || this.warnedNumericCustomFields.has(col.field)) return;

    const sample = this.displayData
      .slice(0, 20)
      .map((row) => getNestedValue(row, col.field))
      .filter((v) => v !== null && v !== undefined && v !== '');
    if (sample.length === 0) return;

    const allNumeric = sample.every((v) => !isNaN(Number(v)));
    if (!allNumeric) return;

    this.warnedNumericCustomFields.add(col.field);
    // eslint-disable-next-line no-console
    console.warn(
      `[we-grid] Column '${col.field}' contains numeric data but is declared as type: 'custom' — as a result ` +
        `the Sum/Average/Min/Max options aren't offered in the summary menu (only Count/None are). ` +
        `A cellTemplate works independently of type: declare the column as type: 'number' or 'currency', ` +
        `you can keep the weGridCell template as-is.`
    );
  }

  private closeHeaderMenu(returnFocusEl?: HTMLElement | null): void {
    if (!this.overlayRef) return;
    this.overlayRef.dispose();
    this.overlayRef = null;
    weGridOpenMenuCloser = null;
    returnFocusEl?.focus();
  }

  private handleMenuAction(action: WeGridMenuAction): void {
    switch (action.type) {
      case 'hide-column': {
        const col = this.internalColumns.find((c) => c.field === action.field);
        if (col) col.visible = false;
        break;
      }
      case 'toggle-column': {
        const col = this.internalColumns.find((c) => c.field === action.field);
        if (col) col.visible = action.visible;
        break;
      }
      case 'rename': {
        const col = this.internalColumns.find((c) => c.field === action.field);
        if (col) col.headerOverride = action.header === col.defaultHeader ? null : action.header;
        break;
      }
      case 'toggle-wrap': {
        const col = this.internalColumns.find((c) => c.field === action.field);
        if (col) col.wrap = !col.wrap;
        break;
      }
      case 'autofit': {
        const col = this.internalColumns.find((c) => c.field === action.field);
        if (col) this.autofitColumn(col);
        break;
      }
      case 'move-column': {
        const col = this.internalColumns.find((c) => c.field === action.field);
        const towardsEnd = (action.direction === 'right') !== this.isRtl;
        // moveColumn already saves and re-renders
        if (col && this.moveColumn(col, towardsEnd ? 1 : -1) && this.virtualColumns) this.focusMovedHeader(col, null);
        this.cdr.markForCheck();
        return;
      }
      case 'tree-expand-all':
        this.expandAllTree();
        return;
      case 'tree-collapse-all':
        this.collapseAllTree();
        return;
      case 'autofit-all':
        // A templated cell's content can't be measured as text — fitting it would shrink the
        // column to its header, so those columns keep their width.
        this.internalColumns.filter((c) => c.visible && !this.getCellTemplate(c)).forEach((c) => this.autofitColumn(c));
        break;
      case 'pin': {
        const col = this.internalColumns.find((c) => c.field === action.field);
        if (col && !col.lockPinned) col.pinned = action.pinned;
        break;
      }
      case 'sort':
        this.applySort(action.field, action.direction);
        break;
      case 'density':
        this.density = action.density;
        break;
      case 'toggle-striped':
        this.userStriped = !this.stripedActive;
        break;
      case 'set-grid-lines':
        this.userGridLines = { ...this.userGridLines, gridLines: action.value };
        break;
      case 'set-grid-line-style':
        this.userGridLines = { ...this.userGridLines, gridLineStyle: action.value };
        break;
      case 'set-grid-line-width':
        this.userGridLines = { ...this.userGridLines, gridLineWidth: action.value };
        break;
      case 'format':
        this.formatPanelField = action.field;
        this.cdr.markForCheck();
        return;
      case 'add-formula-column':
        this.openFormulaDialog(null);
        return;
      case 'edit-formula-column':
        this.openFormulaDialog(this.userFormulaColumns.find((c) => c.field === action.field) ?? null);
        return;
      case 'delete-formula-column':
        this.deleteFormulaColumn(action.field);
        return;
      case 'summary': {
        const col = this.internalColumns.find((c) => c.field === action.field);
        if (col) col.summary = action.summary;
        break;
      }
      case 'reset-layout':
        // Resetting already fires its own DELETE request — if it fell through to the shared
        // scheduleLayoutSave(), the default layout would be PUT back 500ms later, reviving the
        // soft-deleted record.
        this.resetLayout();
        this.recomputeRenderColumns();
        this.cdr.markForCheck();
        return;
      case 'show-all-columns':
        this.internalColumns.forEach((c) => (c.visible = true));
        break;
      case 'group-by':
        // Grouping is NOT part of the layout (WeGridLayout) — it isn't persisted, so we return
        // early and skip scheduleLayoutSave() (otherwise every group change would trigger an
        // unnecessary PUT/localStorage write). "Group by this field" replaces every level.
        this.groupField = action.field;
        this.applyGrouping();
        this.groupChange.emit(this.groupField);
        this.groupFieldsChange.emit([...this.groupFields]);
        this.cdr.markForCheck();
        return;
      case 'group-add':
        this.addGroupField(action.field);
        return;
      case 'group-remove':
        this.removeGroupField(action.field);
        return;
      case 'groups-expand-all':
        this.expandAllGroups();
        return;
      case 'groups-collapse-all':
        this.collapseAllGroups();
        return;
      case 'clear-grouping':
        this.clearGrouping();
        return;
      case 'quick-filter':
        this.applyQuickFilter(action.field, action.value);
        this.cdr.markForCheck();
        return;
    }
    this.recomputeRenderColumns();
    this.scheduleLayoutSave();
    this.cdr.markForCheck();
  }

  private resetLayout(): void {
    this.layoutStore.reset(this.gridKey).pipe(takeUntil(this.destroy$)).subscribe();
    this.userFormulaColumns = [];
    const merged = mergeGridLayout(this.columnDefs, null, this.layoutVersion, this.headerFilterMode);
    this.internalColumns = merged.columns;
    this.density = 'normal';
    this.userStriped = undefined;
    this.userGridLines = {};
    this.userChartSettings = undefined;
    this.userFormatRules = undefined;
    this.userFormulaColumns = [];
    this.clearFormulaValues();
    this.formatPanelField = null;
    this.clientSort = null;
    this.thenBy = [];
    this.filterRowVisible = false;
    const hadActiveFilter = this.hasActiveFilters;
    this.filterState.clear();
    this.checklistLabels.clear();
    this.groupField = null;
    this.groupCollapsedKeys.clear();
    this.refreshDisplayData();

    // persistLayout() is deliberately unreachable from here (it would PUT back the record the reset
    // just deleted), so the snapshot is emitted directly — a pure read, no store call.
    this.layoutChange.emit(this.buildLayoutSnapshot());
    // A server-side screen would otherwise keep querying with filters the user no longer sees. The
    // pending debounce window is flushed rather than waited out: the reset is one deliberate click,
    // and an unsent keystroke emit has to collapse into this one instead of trailing it.
    if (hadActiveFilter) {
      this.filterEmit$.next();
      this.filterEmitFlush$.next();
    }
  }

  /**
   * The width, in px, a column's header needs to show its whole label — the label in the header's
   * own font plus padding, the funnel and menu buttons and room for a sort arrow. Use it as the
   * column's `minWidth` to keep long headers from being clipped. Null for an unknown field, or
   * before the grid is attached to the page (there is no font to measure with yet).
   */
  headerFitWidth(field: string): number | null {
    const col = this.internalColumns.find((c) => c.field === field);
    const ctx = this.measureCanvas?.getContext('2d');
    if (!col || !ctx || !(this.elementRef.nativeElement as HTMLElement).isConnected) return null;
    ctx.font = `600 ${this.gridFont()}`;
    return Math.ceil(ctx.measureText(weGridDisplayHeader(col)).width + this.headerChromeWidth(col)) + 4;
  }

  /** The grid's own font — its size differs from the host's (and between densities) */
  private gridFont(): string {
    const host = this.elementRef.nativeElement as HTMLElement;
    const rootStyle = this.computedStyle(host.querySelector<HTMLElement>('.we-grid') ?? host);
    return rootStyle ? `${rootStyle.fontSize} ${rootStyle.fontFamily}` : '13px sans-serif';
  }

  private autofitColumn(col: WeGridInternalColumn<T>, maxWidth?: number): void {
    const ctx = this.measureCanvas?.getContext('2d');
    if (!ctx) return;
    const host = this.elementRef.nativeElement as HTMLElement;
    // Header and cells are measured in the font they actually render in; the header is bold.
    const font = this.gridFont();
    ctx.font = `600 ${font}`;
    const header = ctx.measureText(weGridDisplayHeader(col)).width + this.headerChromeWidth(col);
    ctx.font = font;
    let cells = 0;
    if (!this.getCellTemplate(col)) {
      for (const row of this.displayData.slice(0, 200)) {
        const width = ctx.measureText(this.formatCell(row, col)).width;
        if (width > cells) cells = width;
      }
    }
    const cellPadding = this.horizontalPadding(host.querySelector<HTMLElement>('tbody:not(.we-grid__pinned-body) .we-grid__row td:not(.we-grid__col-pad)')) ?? 16;
    // A few px of slack — canvas text metrics and the rendered text don't round the same way
    const fitted = Math.max(col.minWidth, Math.ceil(Math.max(header, cells + cellPadding)) + 4);
    const bound = col.maxWidth ?? maxWidth;
    col.width = bound ? Math.max(col.minWidth, Math.min(fitted, bound)) : fitted;
    col.autoFitPending = false;
  }

  /**
   * Width the header cell needs besides its label — padding, the funnel and menu buttons, and room
   * for a sort arrow that may appear later. Read from the column's own rendered header (or any
   * header, for a hidden column); the fallback covers a fit that runs before the first render.
   */
  private headerChromeWidth(col: WeGridInternalColumn<T>): number {
    const host = this.elementRef.nativeElement as HTMLElement;
    const headers = Array.from(host.querySelectorAll<HTMLElement>('.we-grid__header-row th[role="columnheader"]'));
    // A column virtualColumns left out of the DOM measures another header's chrome, as a hidden column does
    const th = headers[this.viewColumns.filter((c) => !this.isColPad(c)).indexOf(col)] ?? headers[0];
    const inner = th?.querySelector<HTMLElement>('.we-grid__th-inner');
    const innerStyle = inner ? this.computedStyle(inner) : null;
    if (!inner || !innerStyle) return 64;
    const gap = parseFloat(innerStyle.columnGap) || 0;
    let width = this.horizontalPadding(inner) ?? 0;
    let hasSortIcon = false;
    for (const child of Array.from(inner.children) as HTMLElement[]) {
      if (child.classList.contains('we-grid__th-label')) continue;
      if (child.classList.contains('we-grid__sort-icon')) hasSortIcon = true;
      width += child.getBoundingClientRect().width + gap;
    }
    if (col.sortable && !hasSortIcon) {
      const sortIcon = host.querySelector<HTMLElement>('.we-grid__sort-icon');
      width += (sortIcon?.getBoundingClientRect().width ?? 12) + gap;
    }
    return width;
  }

  private horizontalPadding(el: HTMLElement | null): number | null {
    const style = el ? this.computedStyle(el) : null;
    if (!style) return null;
    return (
      (parseFloat(style.paddingLeft) || 0) +
      (parseFloat(style.paddingRight) || 0) +
      (parseFloat(style.borderLeftWidth) || 0) +
      (parseFloat(style.borderRightWidth) || 0)
    );
  }

  private computedStyle(el: HTMLElement): CSSStyleDeclaration | null {
    if (typeof window === 'undefined') return null;
    const style = window.getComputedStyle(el);
    return style.fontSize ? style : null;
  }

  /**
   * The automatic half of `autoFitColumns`: fits the columns still on the default width once there
   * are rows to measure. Runs before the rows render, so the columns never visibly jump; the result
   * isn't saved as a layout change — nothing the user did changed.
   */
  private autoFitPendingColumns(): void {
    if (!this.autoFitColumns || this.displayData.length === 0) return;
    const pending = this.internalColumns.filter((c) => c.autoFitPending);
    if (pending.length === 0) return;
    // Detached, the host has no computed font and the measurement would be wrong — the next data
    // refresh after attaching tries again.
    if (!(this.elementRef.nativeElement as HTMLElement).isConnected) return;
    for (const col of pending) {
      if (this.getCellTemplate(col)) col.autoFitPending = false;
      else this.autofitColumn(col, WE_GRID_AUTO_FIT_MAX_WIDTH);
    }
    this.recomputeRenderColumns();
  }
}
