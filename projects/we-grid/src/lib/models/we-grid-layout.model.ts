import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { WeGridColumnType, WeGridDensity, WeGridLines, WeGridLineStyle, WeGridPinned, WeGridSortDirection, WeGridSummaryFunction } from './we-grid-column.model';
import { WeGridSavedView } from './we-grid-view.model';
import { WeGridCellStyle, WeGridFormatRule } from './we-grid-format.model';
import { WeGridMacro } from './we-grid-macro.model';
import { WeGridChartSettings } from '../services/we-grid-range-chart.util';
import { LocalStorageGridLayoutStore } from '../services/local-storage-grid-layout-store';

/** Customizations the user has made to a column */
export interface WeGridColumnLayout {
  field: string;
  visible: boolean;
  order: number;
  width?: number;
  wrap?: boolean;
  pinned: WeGridPinned;
  /** User-supplied custom header — falls back to the developer header when empty */
  headerOverride?: string;
  /** Summary function the user chose from the column header context menu — 'none' if omitted */
  summary?: WeGridSummaryFunction;
  /** Base cell style the user chose in the format panel — `{}` when they cleared the developer's default */
  style?: WeGridCellStyle;
  /** Number format the user chose (decimal places, `'2-2'`) — see WeGridColumnDef.format */
  format?: string;
}

/** A computed column the user added — its `field` always starts with `fx:` so it never shadows a data field */
export interface WeGridFormulaColumn {
  field: string;
  header: string;
  /** See WeGridColumnDef.formula */
  formula: string;
  type?: Extract<WeGridColumnType, 'text' | 'number' | 'integer' | 'currency' | 'percent' | 'date' | 'boolean'>;
}

/** The full grid layout persisted to localStorage/backend */
export interface WeGridLayout {
  gridKey: string;
  /** If the developer bumps the `layoutVersion` input, the saved layout is discarded */
  version: number;
  density?: WeGridDensity;
  columns: WeGridColumnLayout[];
  sort?: { field: string; direction: WeGridSortDirection } | null;
  pageSize?: number;
  /**
   * Whether the filter row is open — only meaningful on grids where the `filterRow` input is
   * true. Older saved records don't have this field (undefined); the grid treats that as `false`
   * — a backward-compatible addition that does NOT require bumping layoutVersion. Filter VALUES
   * are never persisted (treated as transient UI state like search boxes), only the row's
   * open/closed preference is remembered.
   */
  filterRowVisible?: boolean;
  /** Zebra rows switched on or off by the user — absent means the grid's `striped` input decides */
  striped?: boolean;
  /** Cell borders picked by the user from the menu — absent means the grid's inputs decide */
  gridLines?: WeGridLines;
  gridLineStyle?: WeGridLineStyle;
  gridLineWidth?: number;
  /** The chart dialog's look as the user last left it (0.66.0) */
  chart?: WeGridChartSettings;
  /** The user's conditional formatting rules — absent means the grid's `formatRules` input applies */
  formatRules?: WeGridFormatRule[];
  /** Formula columns the user added from the column menu (`allowFormulaColumns`) */
  formulaColumns?: WeGridFormulaColumn[];
  /** Macros the user wrote or recorded (`allowMacros`) */
  macros?: WeGridMacro[];
  /**
   * Saved views. Only ever set on the separate record the grid keeps them in, under the key
   * `<gridKey>::views` (columns is empty there) — so resetting the layout never deletes them.
   */
  views?: WeGridSavedView[];
}

/**
 * Dependency-inversion contract for persistence.
 * The library never makes HTTP calls itself — a consumer can supply an implementation that
 * writes to a backend; if none is provided, `LocalStorageGridLayoutStore` is used.
 */
export interface WeGridLayoutStore {
  load(gridKey: string): Observable<WeGridLayout | null>;
  save(gridKey: string, layout: WeGridLayout): Observable<void>;
  reset(gridKey: string): Observable<void>;
}

export const WE_GRID_LAYOUT_STORE = new InjectionToken<WeGridLayoutStore>('WE_GRID_LAYOUT_STORE', {
  providedIn: 'root',
  factory: () => new LocalStorageGridLayoutStore()
});
