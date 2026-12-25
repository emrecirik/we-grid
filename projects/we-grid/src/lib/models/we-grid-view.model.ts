import { WeGridDensity, WeGridLines, WeGridLineStyle, WeGridSortDirection } from './we-grid-column.model';
import { WeGridColumnFilterState } from './we-grid-filter.model';
import { WeGridColumnLayout, WeGridFormulaColumn } from './we-grid-layout.model';
import { WeGridFormatRule } from './we-grid-format.model';
import { WeGridChartSettings } from '../services/we-grid-range-chart.util';

/**
 * A named snapshot of how the user looks at the grid — the column layout plus the filters, the
 * sort and the grouping, which the persisted layout deliberately leaves out. Saved from the
 * toolbar's Views panel when the grid's `savedViews` input is on, and shareable as a link.
 */
export interface WeGridSavedView {
  name: string;
  columns: WeGridColumnLayout[];
  density?: WeGridDensity;
  sort?: { field: string; direction: WeGridSortDirection } | null;
  /** Further sort columns after `sort`, in order (Shift+click on a header) */
  thenBy?: { field: string; direction: 'asc' | 'desc' }[];
  /** Active filters only, in the same shape `(filterChange)` reports them */
  filters?: WeGridColumnFilterState[];
  groupField?: string | null;
  /** Every grouping level, outermost first — only written when more than one field is grouped */
  groupFields?: string[];
  filterRowVisible?: boolean;
  striped?: boolean;
  gridLines?: WeGridLines;
  gridLineStyle?: WeGridLineStyle;
  gridLineWidth?: number;
  chart?: WeGridChartSettings;
  formatRules?: WeGridFormatRule[];
  formulaColumns?: WeGridFormulaColumn[];
}

/** Emitted by `(viewShare)` — bind it to build the link yourself instead of the grid's default */
export interface WeGridViewShareEvent {
  view: WeGridSavedView;
  /** URL-safe encoding of `view` — `weGridDecodeView(token)` turns it back */
  token: string;
}
