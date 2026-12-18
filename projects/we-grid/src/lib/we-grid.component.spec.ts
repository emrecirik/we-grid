import { ApplicationRef, ChangeDetectorRef, Component, ComponentRef, ViewChild } from '@angular/core';
import { Observable, Subject, of, throwError } from 'rxjs';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { CdkDragDrop } from '@angular/cdk/drag-drop';
import { WeGridComponent } from './we-grid.component';
import { WeGridRowDetailDirective } from './directives/we-grid-row-detail.directive';
import { WeGridColumnDef } from './models/we-grid-column.model';
import { WeGridInternalColumn } from './models/we-grid-internal.model';
import { WeGridSortChange } from './models/we-grid-events.model';
import {
  WeGridChecklistValue,
  WeGridChecklistValuesRequest,
  WeGridChecklistValuesResult,
  WeGridFilterChangeEvent
} from './models/we-grid-filter.model';
import { WeGridRowDeleteEvent, WeGridRowEditEvent, WeGridRowsPasteEvent } from './models/we-grid-edit.model';
import { WeGridExportFormat, WeGridExporter, WeGridExportTable, WeGridImportResult } from './models/we-grid-export.model';
import { WE_GRID_LAYOUT_STORE, WeGridLayout } from './models/we-grid-layout.model';
import { WE_GRID_LOCALE, WeGridLocale, weGridLocaleTr } from './models/we-grid-locale.model';
import { WeGridMenuAction } from './models/we-grid-menu-action.model';
import { WeGridFilterPopoverComponent } from './we-grid-filter-popover/we-grid-filter-popover.component';
import { WeGridSavedView, WeGridViewShareEvent } from './models/we-grid-view.model';
import { weGridDecodeView, weGridEncodeView, weGridViewParamName } from './services/we-grid-view.util';

interface Row {
  code: string;
  name: string;
}

describe('WeGridComponent', () => {
  let component: WeGridComponent<Row>;
  let fixture: ComponentFixture<WeGridComponent<Row>>;

  const columns: WeGridColumnDef<Row>[] = [
    { field: 'code', header: 'Code' },
    { field: 'name', header: 'Name' }
  ];

  const unsortedRows: Row[] = [
    { code: 'C3', name: 'Product C' },
    { code: 'A1', name: 'Product A' },
    { code: 'B2', name: 'Product B' }
  ];

  beforeEach(async () => {
    // Test isolation: clean localStorage for every test
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [WeGridComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(WeGridComponent<Row>);
    // CDK Overlay positioning needs real layout measurements (getBoundingClientRect) — if the
    // fixture isn't attached to document.body, context-menu tests find a null/zero origin rect.
    document.body.appendChild(fixture.nativeElement);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('gridKey', 'spec-test-grid');
    fixture.componentRef.setInput('columns', columns);
    fixture.componentRef.setInput('data', [
      { code: 'A1', name: 'Product A' },
      { code: 'B1', name: 'Product B' }
    ]);
  });

  afterEach(() => {
    fixture.nativeElement.remove();
  });

  it('should be created', () => {
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('should build the internal column list from the columns definition', () => {
    fixture.detectChanges();
    expect(component.internalColumns.map((c) => c.field)).toEqual(['code', 'name']);
    expect(component.renderColumns.length).toBe(2);
  });

  it('should show the empty row with emptyMessage when there is no data', () => {
    fixture.componentRef.setInput('data', []);
    fixture.detectChanges();
    const emptyCell = fixture.nativeElement.querySelector('.we-grid__empty');
    expect(emptyCell).toBeTruthy();
  });

  it('should show skeleton rows while loading with no data yet', () => {
    fixture.componentRef.setInput('data', []);
    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();
    const skeletonRows = fixture.nativeElement.querySelectorAll('.we-grid__skeleton-row');
    expect(skeletonRows.length).toBeGreaterThan(0);
  });

  it('should not show skeletons while reloading with existing rows — existing rows should remain', () => {
    fixture.detectChanges();
    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();
    const skeletonRows = fixture.nativeElement.querySelectorAll('.we-grid__skeleton-row');
    const dataRows = fixture.nativeElement.querySelectorAll('.we-grid__row');
    expect(skeletonRows.length).toBe(0);
    expect(dataRows.length).toBe(2);
  });

  it('should emit rowClick when a row is clicked', () => {
    fixture.detectChanges();
    const emitted: Row[] = [];
    component.rowClick.subscribe((e) => emitted.push(e.row));

    const firstRow = fixture.nativeElement.querySelector('.we-grid__row') as HTMLElement;
    firstRow.click();

    expect(emitted.length).toBe(1);
    expect(emitted[0].code).toBe('A1');
  });

  it('the cursor should not be a pointer without a rowClick listener, and should become one once a listener is added', () => {
    // NOTE: on a standalone OnPush root component, fixture.detectChanges() doesn't force
    // non-@Input mutations in some Angular/TestBed versions — calling through the component's
    // own injected ChangeDetectorRef is reliable, same fix used in the "density" test below.
    const cdr = fixture.debugElement.injector.get(ChangeDetectorRef);
    cdr.detectChanges();
    const hostEl = fixture.nativeElement.querySelector('.we-grid') as HTMLElement;
    expect(hostEl.classList.contains('we-grid--clickable')).toBeFalse();

    component.rowClick.subscribe(() => {});
    cdr.detectChanges();
    expect(hostEl.classList.contains('we-grid--clickable')).toBeTrue();
  });

  it('emits cellClick with the row, index, field and raw value — rowClick still fires', () => {
    fixture.detectChanges();
    const cells: { code: string; rowIndex: number; field: string; value: unknown }[] = [];
    const rows: Row[] = [];
    component.cellClick.subscribe((e) => cells.push({ code: e.row.code, rowIndex: e.rowIndex, field: e.field, value: e.value }));
    component.rowClick.subscribe((e) => rows.push(e.row));

    const td = fixture.nativeElement.querySelectorAll('.we-grid__row')[1].querySelectorAll('td')[1] as HTMLElement;
    td.click();

    expect(cells).toEqual([{ code: 'B1', rowIndex: 1, field: 'name', value: 'Product B' }]);
    expect(rows.map((r) => r.code)).toEqual(['B1']);
  });

  it('a click on a column with stopRowClick=true should not bubble into rowClick', () => {
    fixture.componentRef.setInput('columns', [
      { field: 'code', header: 'Code' },
      { field: 'name', header: 'Name', stopRowClick: true }
    ]);
    fixture.detectChanges();

    const emitted: Row[] = [];
    component.rowClick.subscribe((e) => emitted.push(e.row));

    const cells = fixture.nativeElement.querySelectorAll('.we-grid__row td');
    // 2nd cell: the 'name' column with stopRowClick=true
    (cells[1] as HTMLElement).click();

    expect(emitted.length).toBe(0);
  });

  it('should emit selectionChange when a row is selected with selectable=multi', () => {
    fixture.componentRef.setInput('selectable', 'multi');
    fixture.componentRef.setInput('trackByField', 'code');
    fixture.detectChanges();

    let lastSelection: Row[] = [];
    component.selectionChange.subscribe((rows) => (lastSelection = rows));

    component.toggleRowSelection({ code: 'A1', name: 'Product A' });

    expect(lastSelection.length).toBe(1);
    expect(lastSelection[0].code).toBe('A1');
  });

  it('should emit pageChange clamped within page bounds', () => {
    fixture.componentRef.setInput('totalCount', 45);
    fixture.componentRef.setInput('pageSize', 20);
    fixture.componentRef.setInput('page', 1);
    fixture.detectChanges();

    const changes: { page: number; pageSize: number }[] = [];
    component.pageChange.subscribe((e) => changes.push(e));

    component.goToPage(2);
    expect(changes[0]).toEqual({ page: 2, pageSize: 20 });

    component.goToPage(99); // should be clamped to totalPages = 3
    expect(changes[1]).toEqual({ page: 3, pageSize: 20 });
  });

  // ─── Sorting ───────────────────────────────────────────────────────
  it('in client-side mode (serverSide=false), clicking the header should actually sort the data ascending/descending', () => {
    fixture.componentRef.setInput('serverSide', false);
    fixture.componentRef.setInput('data', unsortedRows);
    fixture.detectChanges();

    const codeCol = component.internalColumns.find((c) => c.field === 'code')!;

    // 1st click: ascending
    component.onHeaderLabelClick(codeCol);
    expect(component.displayData.map((r) => r.code)).toEqual(['A1', 'B2', 'C3']);

    // 2nd click: descending
    component.onHeaderLabelClick(codeCol);
    expect(component.displayData.map((r) => r.code)).toEqual(['C3', 'B2', 'A1']);

    // 3rd click: sort cleared, back to the original (data) order
    component.onHeaderLabelClick(codeCol);
    expect(component.displayData).toBe(component.data);
    expect(component.displayData.map((r) => r.code)).toEqual(['C3', 'A1', 'B2']);
  });

  it('in client-side mode, sortChange should also emit the correct payload', () => {
    fixture.componentRef.setInput('serverSide', false);
    fixture.componentRef.setInput('data', unsortedRows);
    fixture.detectChanges();

    const emitted: WeGridSortChange[] = [];
    component.sortChange.subscribe((e) => emitted.push(e));

    const codeCol = component.internalColumns.find((c) => c.field === 'code')!;
    component.onHeaderLabelClick(codeCol);
    component.onHeaderLabelClick(codeCol);

    expect(emitted).toEqual([
      { field: 'code', direction: 'asc' },
      { field: 'code', direction: 'desc' }
    ]);
  });

  it('in serverSide=true mode, clicking the header should NOT sort the data itself, only emit the sortChange payload', () => {
    fixture.componentRef.setInput('serverSide', true);
    fixture.componentRef.setInput('data', unsortedRows);
    fixture.componentRef.setInput('sortField', null);
    fixture.componentRef.setInput('sortDirection', null);
    fixture.detectChanges();

    const emitted: WeGridSortChange[] = [];
    component.sortChange.subscribe((e) => emitted.push(e));

    const codeCol = component.internalColumns.find((c) => c.field === 'code')!;
    component.onHeaderLabelClick(codeCol);

    // In server mode the grid never sorts data itself — the parent must listen to sortChange and refetch
    expect(component.displayData).toBe(component.data);
    expect(component.displayData.map((r) => r.code)).toEqual(['C3', 'A1', 'B2']);
    expect(emitted).toEqual([{ field: 'code', direction: 'asc' }]);
  });

  // ─── Density ───────────────────────────────────────────────────────
  // NOTE: the real user flow (toolbar > Columns > Density > Compact) was verified end-to-end in a
  // browser with Playwright (row height: normal 44px, compact 33.6px, comfortable 52px — see the
  // report). Here we only check at the unit level that the CSS class reacts correctly to `density`.
  it('should apply the matching CSS class to the host element when density changes', () => {
    // NOTE: fixture.detectChanges() doesn't force non-@Input field mutations on standalone OnPush
    // root components in some Angular/TestBed versions — calling through the component's own
    // injected ChangeDetectorRef gives a reliable result.
    const cdr = fixture.debugElement.injector.get(ChangeDetectorRef);
    cdr.detectChanges();
    const hostEl = fixture.nativeElement.querySelector('.we-grid') as HTMLElement;
    expect(hostEl.classList.contains('we-grid--compact')).toBeFalse();
    expect(hostEl.classList.contains('we-grid--comfortable')).toBeFalse();

    component.density = 'compact';
    cdr.detectChanges();
    expect(hostEl.classList.contains('we-grid--compact')).toBeTrue();

    component.density = 'comfortable';
    cdr.detectChanges();
    expect(hostEl.classList.contains('we-grid--compact')).toBeFalse();
    expect(hostEl.classList.contains('we-grid--comfortable')).toBeTrue();
  });

  it('draws the cell borders gridLines, gridLineStyle and gridLineWidth ask for', () => {
    fixture.detectChanges();
    const cdr = fixture.debugElement.injector.get(ChangeDetectorRef);
    cdr.detectChanges();
    const cell = () => getComputedStyle(fixture.nativeElement.querySelector('.we-grid__row td') as HTMLElement);
    const th = () => getComputedStyle(fixture.nativeElement.querySelector('.we-grid__header-row th') as HTMLElement);

    // Default: a solid 1px line under each row, none between columns
    expect(cell().borderBottomStyle).toBe('solid');
    expect(cell().borderBottomWidth).toBe('1px');
    expect(cell().borderRightStyle).toBe('none');

    component.gridLines = 'both';
    component.gridLineStyle = 'dotted';
    component.gridLineWidth = 3;
    cdr.detectChanges();
    expect(cell().borderBottomStyle).toBe('dotted');
    expect(cell().borderBottomWidth).toBe('3px');
    expect(cell().borderRightStyle).toBe('dotted');
    expect(cell().borderRightWidth).toBe('3px');
    expect(th().borderRightWidth).toBe('3px');

    component.gridLines = 'vertical';
    cdr.detectChanges();
    expect(cell().borderRightStyle).toBe('dotted');
    expect(cell().borderBottomColor).toBe('rgba(0, 0, 0, 0)');

    component.gridLines = 'none';
    cdr.detectChanges();
    expect(cell().borderRightStyle).toBe('none');
    expect(cell().borderBottomColor).toBe('rgba(0, 0, 0, 0)');
  });

  // ─── Selection ───────────────────────────────────────────────────────
  it("with selectable='single', selecting a new row should clear the previous selection", () => {
    fixture.componentRef.setInput('selectable', 'single');
    fixture.componentRef.setInput('trackByField', 'code');
    fixture.detectChanges();

    const selections: Row[][] = [];
    component.selectionChange.subscribe((rows) => selections.push(rows));

    component.toggleRowSelection({ code: 'A1', name: 'Product A' });
    component.toggleRowSelection({ code: 'B1', name: 'Product B' });

    expect(selections.length).toBe(2);
    expect(selections[0].map((r) => r.code)).toEqual(['A1']);
    expect(selections[1].map((r) => r.code)).toEqual(['B1']); // A1 was auto-deselected
    expect(component.isSelected({ code: 'A1', name: 'Product A' })).toBeFalse();
    expect(component.isSelected({ code: 'B1', name: 'Product B' })).toBeTrue();
  });

  it("with selectable='multi', toggleSelectAll should select and deselect all visible rows", () => {
    fixture.componentRef.setInput('selectable', 'multi');
    fixture.componentRef.setInput('trackByField', 'code');
    fixture.detectChanges();

    component.toggleSelectAll();
    expect(component.allSelected).toBeTrue();

    component.toggleSelectAll();
    expect(component.allSelected).toBeFalse();
  });

  // ─── Pinned column offset ────────────────────────────────────────────
  it('multiple pinned-left columns should get a cumulative offset — the selection column (42px) is factored in too', () => {
    fixture.componentRef.setInput('selectable', 'multi');
    fixture.componentRef.setInput('columns', [
      { field: 'code', header: 'Code', pinned: 'left', width: 100 },
      { field: 'name', header: 'Name', pinned: 'left', width: 150 }
    ]);
    fixture.detectChanges();

    const codeCol = component.renderColumns.find((c) => c.field === 'code')!;
    const nameCol = component.renderColumns.find((c) => c.field === 'name')!;

    expect(codeCol.pinnedOffset).toBe(42);
    expect(nameCol.pinnedOffset).toBe(142); // 42 (selection) + 100 (code's width)
  });

  it('pinned-left offset starts at 0 when there is no selection column', () => {
    fixture.componentRef.setInput('columns', [
      { field: 'code', header: 'Code', pinned: 'left', width: 100 },
      { field: 'name', header: 'Name', pinned: 'left', width: 150 }
    ]);
    fixture.detectChanges();

    const codeCol = component.renderColumns.find((c) => c.field === 'code')!;
    const nameCol = component.renderColumns.find((c) => c.field === 'name')!;

    expect(codeCol.pinnedOffset).toBe(0);
    expect(nameCol.pinnedOffset).toBe(100);
  });

  it('pinned-right columns should get a cumulative offset starting from the rightmost one (right:0) going backwards', () => {
    fixture.componentRef.setInput('columns', [
      { field: 'code', header: 'Code', pinned: 'right', width: 100 },
      { field: 'name', header: 'Name', pinned: 'right', width: 150 }
    ]);
    fixture.detectChanges();

    const codeCol = component.renderColumns.find((c) => c.field === 'code')!;
    const nameCol = component.renderColumns.find((c) => c.field === 'name')!;

    // renderColumns order: [...middle, code, name] -> in the DOM the rightmost 'name' gets right:0
    expect(nameCol.pinnedOffset).toBe(0);
    expect(codeCol.pinnedOffset).toBe(150);
  });

  it('the next pinned-left column offset should update when a column width changes (autofit)', () => {
    fixture.componentRef.setInput('columns', [
      { field: 'code', header: 'Code', pinned: 'left', width: 100, minWidth: 60 },
      { field: 'name', header: 'Name', pinned: 'left', width: 150 }
    ]);
    fixture.detectChanges();

    const codeCol = component.internalColumns.find((c) => c.field === 'code')!;
    const nameColBefore = component.renderColumns.find((c) => c.field === 'name')!;
    expect(nameColBefore.pinnedOffset).toBe(100);

    codeCol.width = 60; // simulates the shrink-after-autofit scenario
    // recomputeRenderColumns is private — accessed here to confirm the offset is really
    // recomputed after a width mutation (that the component's own autofit/resize flows call the
    // same method can be verified in we-grid.component.ts).
    type WithRecompute = { recomputeRenderColumns: () => void };
    (component as unknown as WithRecompute).recomputeRenderColumns();
    fixture.detectChanges();

    const nameColAfter = component.renderColumns.find((c) => c.field === 'name')!;
    expect(nameColAfter.pinnedOffset).toBe(60);
  });

  it('reordering via drag-and-drop should recompute pinned-left offsets (prevents overlap)', () => {
    fixture.componentRef.setInput('columns', [
      { field: 'code', header: 'Code', pinned: 'left', width: 100 },
      { field: 'name', header: 'Name', pinned: 'left', width: 150 },
      { field: 'extra', header: 'Extra' }
    ]);
    fixture.detectChanges();

    // Start: code is first (offset 0), name is second (offset 100 — code's width)
    expect(component.renderColumns.find((c) => c.field === 'code')!.pinnedOffset).toBe(0);
    expect(component.renderColumns.find((c) => c.field === 'name')!.pinnedOffset).toBe(100);

    // code and name swap places via drag-and-drop (index 0 -> index 1)
    const dropEvent = { previousIndex: 0, currentIndex: 1 } as CdkDragDrop<WeGridInternalColumn<Row>[]>;
    component.onColumnDrop(dropEvent);
    fixture.detectChanges();

    // If recomputeRenderColumns() weren't called, these offsets would stay stale and the two
    // columns would overlap — now name is first (offset 0), code is second (offset 150 — name's width)
    expect(component.renderColumns.find((c) => c.field === 'name')!.pinnedOffset).toBe(0);
    expect(component.renderColumns.find((c) => c.field === 'code')!.pinnedOffset).toBe(150);
  });

  // ─── Numbered pagination ─────────────────────────────────────────────
  it('should return every page number when the total is below maxSize (5)', () => {
    fixture.componentRef.setInput('totalCount', 30);
    fixture.componentRef.setInput('pageSize', 10);
    fixture.componentRef.setInput('page', 1);
    fixture.detectChanges();

    expect(component.pageNumbersComputed).toEqual([1, 2, 3]);
  });

  it('should keep the active page centered in the window (rotate behavior)', () => {
    fixture.componentRef.setInput('totalCount', 200);
    fixture.componentRef.setInput('pageSize', 10); // 20 pages
    fixture.componentRef.setInput('page', 10);
    fixture.detectChanges();

    expect(component.pageNumbersComputed).toEqual([8, 9, 10, 11, 12]);
  });

  it('the window should not overflow left on early pages, nor right on late pages', () => {
    fixture.componentRef.setInput('totalCount', 200);
    fixture.componentRef.setInput('pageSize', 10); // 20 pages
    fixture.componentRef.setInput('page', 1);
    fixture.detectChanges();
    expect(component.pageNumbersComputed).toEqual([1, 2, 3, 4, 5]);

    fixture.componentRef.setInput('page', 20);
    fixture.detectChanges();
    expect(component.pageNumbersComputed).toEqual([16, 17, 18, 19, 20]);
  });

  it('clicking a page number should trigger goToPage (numbered pagination works through the DOM)', () => {
    fixture.componentRef.setInput('totalCount', 45);
    fixture.componentRef.setInput('pageSize', 20);
    fixture.componentRef.setInput('page', 1);
    fixture.detectChanges();

    const changes: { page: number; pageSize: number }[] = [];
    component.pageChange.subscribe((e) => changes.push(e));

    const pagerButtons = fixture.nativeElement.querySelectorAll('.we-grid__pager-btn') as NodeListOf<HTMLButtonElement>;
    const pageThreeBtn = Array.from(pagerButtons).find((b) => b.textContent?.trim() === '3');
    expect(pageThreeBtn).toBeTruthy();
    pageThreeBtn!.click();

    expect(changes).toEqual([{ page: 3, pageSize: 20 }]);
  });

  // ─── Row-level style (rowClass) ──────────────────────────────────────
  it('rowClass should be called with (row, index) for every row and the returned string applied as a <tr> class', () => {
    const calls: Array<{ row: Row; index: number }> = [];
    fixture.componentRef.setInput('rowClass', (row: Row, index: number) => {
      calls.push({ row, index });
      return row.code === 'A1' ? 'table-light' : '';
    });
    fixture.detectChanges();

    expect(calls).toEqual([
      { row: { code: 'A1', name: 'Product A' }, index: 0 },
      { row: { code: 'B1', name: 'Product B' }, index: 1 }
    ]);

    const rows = fixture.nativeElement.querySelectorAll('.we-grid__row') as NodeListOf<HTMLElement>;
    expect(rows[0].classList.contains('table-light')).toBeTrue();
    expect(rows[1].classList.contains('table-light')).toBeFalse();
  });

  it('rowClass may return a string[] — all classes are applied to the <tr>', () => {
    fixture.componentRef.setInput('rowClass', () => ['table-light', 'fw-bold']);
    fixture.detectChanges();

    const firstRow = fixture.nativeElement.querySelector('.we-grid__row') as HTMLElement;
    expect(firstRow.classList.contains('table-light')).toBeTrue();
    expect(firstRow.classList.contains('fw-bold')).toBeTrue();
  });

  it('rowClass may return Record<string, boolean> — only keys with a true value are applied as classes', () => {
    fixture.componentRef.setInput('rowClass', (row: Row) => ({
      'table-light': row.code === 'A1',
      'fw-bold': row.code === 'A1'
    }));
    fixture.detectChanges();

    const rows = fixture.nativeElement.querySelectorAll('.we-grid__row') as NodeListOf<HTMLElement>;
    expect(rows[0].classList.contains('table-light')).toBeTrue();
    expect(rows[1].classList.contains('table-light')).toBeFalse();
  });

  it('the existing we-grid__row / we-grid__row--selected classes should be unaffected when rowClass is not given', () => {
    fixture.componentRef.setInput('selectable', 'multi');
    fixture.componentRef.setInput('trackByField', 'code');
    fixture.detectChanges();

    component.toggleRowSelection({ code: 'A1', name: 'Product A' });
    fixture.detectChanges();

    const firstRow = fixture.nativeElement.querySelector('.we-grid__row') as HTMLElement;
    expect(firstRow.classList.contains('we-grid__row--selected')).toBeTrue();
  });

  // ─── Autofit maxWidth bound ──────────────────────────────────────────
  it('autofit should not exceed maxWidth on a column that has it set', () => {
    const longText = 'x'.repeat(2000); // simulates the unbounded length a STRING_AGG-style value could accumulate
    fixture.componentRef.setInput('columns', [
      { field: 'code', header: 'Code' },
      { field: 'name', header: 'Name', maxWidth: 300 }
    ]);
    fixture.componentRef.setInput('data', [{ code: 'A1', name: longText }]);
    fixture.detectChanges();

    const nameCol = component.internalColumns.find((c) => c.field === 'name')!;
    type WithAutofit = { autofitColumn: (col: WeGridInternalColumn<Row>) => void };
    (component as unknown as WithAutofit).autofitColumn(nameCol);

    expect(nameCol.width).toBe(300);
  });

  it('without maxWidth, autofit should apply the unbounded measured width as-is (old behavior)', () => {
    const longText = 'x'.repeat(2000);
    fixture.componentRef.setInput('columns', [
      { field: 'code', header: 'Code' },
      { field: 'name', header: 'Name' } // no maxWidth
    ]);
    fixture.componentRef.setInput('data', [{ code: 'A1', name: longText }]);
    fixture.detectChanges();

    const nameCol = component.internalColumns.find((c) => c.field === 'name')!;
    type WithAutofit = { autofitColumn: (col: WeGridInternalColumn<Row>) => void };
    (component as unknown as WithAutofit).autofitColumn(nameCol);

    // The equivalent test above with maxWidth=300 for the same content clamps at 300 — here,
    // without clamping, the measured width should be well above that.
    expect(nameCol.width).toBeGreaterThan(300);
  });

  // ─── Automatic column fit ────────────────────────────────────────────
  type WithAutofitAll = { handleMenuAction: (action: WeGridMenuAction) => void };

  it('fits columns without an explicit width to their content when the first rows arrive', () => {
    fixture.componentRef.setInput('columns', [
      { field: 'code', header: 'Code', width: 222 },
      { field: 'name', header: 'Name' }
    ]);
    fixture.componentRef.setInput('data', [{ code: 'A1', name: 'A product name that is clearly wider than the default' }]);
    fixture.detectChanges();

    const byField = (f: string) => component.internalColumns.find((c) => c.field === f)!;
    expect(byField('code').width).toBe(222);
    expect(byField('name').width).toBeGreaterThan(150);
    expect(byField('name').autoFitPending).toBeFalse();
  });

  it('does not refit when the next page arrives', () => {
    fixture.detectChanges();
    const nameCol = component.internalColumns.find((c) => c.field === 'name')!;
    const fitted = nameCol.width;

    fixture.componentRef.setInput('data', [{ code: 'A1', name: 'x'.repeat(80) }]);
    fixture.detectChanges();

    expect(nameCol.width).toBe(fitted);
  });

  it('waits for rows before fitting, so an empty first load keeps the column pending', () => {
    fixture.componentRef.setInput('data', []);
    fixture.detectChanges();
    const nameCol = component.internalColumns.find((c) => c.field === 'name')!;
    expect(nameCol.autoFitPending).toBeTrue();

    fixture.componentRef.setInput('data', [{ code: 'A1', name: 'A product name that is clearly wider than the default' }]);
    fixture.detectChanges();

    expect(nameCol.autoFitPending).toBeFalse();
    expect(nameCol.width).toBeGreaterThan(150);
  });

  it('caps the automatic fit at 400px unless the column declares its own maxWidth', () => {
    fixture.componentRef.setInput('columns', [
      { field: 'code', header: 'Code', maxWidth: 600 },
      { field: 'name', header: 'Name' }
    ]);
    fixture.componentRef.setInput('data', [{ code: 'y'.repeat(2000), name: 'x'.repeat(2000) }]);
    fixture.detectChanges();

    expect(component.internalColumns.find((c) => c.field === 'name')!.width).toBe(400);
    expect(component.internalColumns.find((c) => c.field === 'code')!.width).toBe(600);
  });

  it('leaves every column on its default width when autoFitColumns is off', () => {
    fixture.componentRef.setInput('autoFitColumns', false);
    fixture.componentRef.setInput('data', [{ code: 'A1', name: 'x'.repeat(200) }]);
    fixture.detectChanges();

    expect(component.internalColumns.every((c) => c.width === 150)).toBeTrue();
  });

  it('the automatic fit is not saved as a layout change', fakeAsync(() => {
    const emitted: WeGridLayout[] = [];
    component.layoutChange.subscribe((l) => emitted.push(l));
    fixture.detectChanges();
    tick(600);

    expect(emitted.length).toBe(0);
  }));

  it('"fit all columns" fits every visible column, including ones with an explicit width', fakeAsync(() => {
    fixture.componentRef.setInput('columns', [
      { field: 'code', header: 'Code', width: 500 },
      { field: 'name', header: 'Name', width: 60 }
    ]);
    fixture.componentRef.setInput('data', [{ code: 'A1', name: 'A product name that is clearly wider than sixty' }]);
    fixture.detectChanges();

    (component as unknown as WithAutofitAll).handleMenuAction({ type: 'autofit-all' });
    tick(600);

    const byField = (f: string) => component.internalColumns.find((c) => c.field === f)!;
    expect(byField('code').width).toBeLessThan(500);
    expect(byField('name').width).toBeGreaterThan(60);
  }));

  it('double-clicking a resize handle fits that column', () => {
    fixture.componentRef.setInput('columns', [
      { field: 'code', header: 'Code', width: 400 },
      { field: 'name', header: 'Name', width: 400 }
    ]);
    fixture.detectChanges();

    const handle = fixture.nativeElement.querySelector('.we-grid__resize-handle') as HTMLElement;
    handle.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));

    expect(component.internalColumns.find((c) => c.field === 'code')!.width).toBeLessThan(400);
    expect(component.internalColumns.find((c) => c.field === 'name')!.width).toBe(400);
  });

  // ─── Keyboard accessibility ────────────────────────────────────────────
  it('Shift+F10 on a header should open the context menu from the keyboard', () => {
    fixture.detectChanges();
    const codeCol = component.internalColumns.find((c) => c.field === 'code')!;
    const thEl = fixture.nativeElement.querySelector('we-grid th[role="columnheader"]') as HTMLElement;

    expect(document.querySelector('we-grid-header-menu')).toBeNull();

    const event = new KeyboardEvent('keydown', { key: 'F10', shiftKey: true });
    component.onHeaderKeydown(event, codeCol, thEl);
    fixture.detectChanges();

    expect(document.querySelector('we-grid-header-menu')).not.toBeNull();
  });
});

// ─── Subtotal (summary row) ──────────────────────────────────────────
describe('WeGridComponent — summary row', () => {
  interface QtyRow {
    code: string;
    qty: number | null;
  }

  let fixture: ComponentFixture<WeGridComponent<QtyRow>>;
  let component: WeGridComponent<QtyRow>;

  const qtyColumns: WeGridColumnDef<QtyRow>[] = [
    { field: 'code', header: 'Code' },
    { field: 'qty', header: 'Quantity', type: 'number' }
  ];
  const qtyData: QtyRow[] = [
    { code: 'A', qty: 10 },
    { code: 'B', qty: 20 },
    { code: 'C', qty: null }
  ];

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [WeGridComponent] }).compileComponents();
    fixture = TestBed.createComponent(WeGridComponent<QtyRow>);
    document.body.appendChild(fixture.nativeElement);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('gridKey', 'spec-summary-grid');
    fixture.componentRef.setInput('columns', qtyColumns);
    fixture.componentRef.setInput('data', qtyData);
  });

  afterEach(() => fixture.nativeElement.remove());

  function setSummary(field: string, fn: 'sum' | 'count' | 'avg' | 'min' | 'max' | 'none'): void {
    component.internalColumns.find((c) => c.field === field)!.summary = fn;
    fixture.debugElement.injector.get(ChangeDetectorRef).detectChanges();
  }

  it('the tfoot row is never rendered when no column has a summary function selected', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.we-grid__summary-row')).toBeNull();
  });

  it('the summary row appears once a column has sum selected, and uses the scope-free "Sum:" label in client mode', () => {
    fixture.detectChanges();
    setSummary('qty', 'sum');

    const row = fixture.nativeElement.querySelector('.we-grid__summary-row');
    expect(row).toBeTruthy();
    expect(row.textContent).toContain('Sum: 30');
  });

  it('says "Page sum:" when serverSide=true and there is no override — should not be mistaken for the grand total', () => {
    fixture.componentRef.setInput('serverSide', true);
    fixture.componentRef.setInput('totalCount', 500);
    fixture.detectChanges();
    setSummary('qty', 'sum');

    const row = fixture.nativeElement.querySelector('.we-grid__summary-row');
    expect(row.textContent).toContain('Page sum: 30');
    expect(row.textContent).not.toContain('Grand');
  });

  it('ignores the loaded page and shows "Grand sum:" with the server value when a summaryValues override is given', () => {
    fixture.componentRef.setInput('serverSide', true);
    fixture.componentRef.setInput('summaryValues', { qty: 999 });
    fixture.detectChanges();
    setSummary('qty', 'sum');

    const row = fixture.nativeElement.querySelector('.we-grid__summary-row');
    expect(row.textContent).toContain('Grand sum: 999');
    expect(row.textContent).not.toContain('30'); // the page total must not leak through
  });

  it('count produces a meaningful result on a non-numeric column (no NaN leaks through)', () => {
    fixture.detectChanges();
    setSummary('code', 'count');

    const row = fixture.nativeElement.querySelector('.we-grid__summary-row');
    expect(row.textContent).toContain('Count: 3');
    expect(row.textContent).not.toContain('NaN');
  });

  it('also shows the total record count once the summary row is visible (even if count isn\'t selected)', () => {
    fixture.detectChanges();
    setSummary('qty', 'sum'); // count isn't selected on the code column, but the record count should still show

    expect(component.totalRecordCountForSummary).toBe(3);
    const row = fixture.nativeElement.querySelector('.we-grid__summary-row');
    expect(row.textContent).toContain('3 records');
  });

  it('while serverSide=true, the total record count is computed from totalCount (not the loaded page)', () => {
    fixture.componentRef.setInput('serverSide', true);
    fixture.componentRef.setInput('totalCount', 250);
    fixture.detectChanges();

    expect(component.totalRecordCountForSummary).toBe(250);
  });

  it('reloading the page (reloading the layout) preserves the chosen summary function via localStorage', () => {
    fixture.detectChanges();
    setSummary('qty', 'avg');
    // saved after debounce — we trigger the component's own persistLayout() directly
    type WithPersist = { persistLayout: () => void };
    (component as unknown as WithPersist).persistLayout();

    // A new grid instance with the same gridKey should restore the saved summary function
    const fixture2 = TestBed.createComponent(WeGridComponent<QtyRow>);
    document.body.appendChild(fixture2.nativeElement);
    fixture2.componentRef.setInput('gridKey', 'spec-summary-grid');
    fixture2.componentRef.setInput('columns', qtyColumns);
    fixture2.componentRef.setInput('data', qtyData);
    fixture2.detectChanges();

    expect(fixture2.componentInstance.internalColumns.find((c) => c.field === 'qty')?.summary).toBe('avg');
    fixture2.nativeElement.remove();
  });
});

// ─── Row expansion (master-detail) ───────────────────────────────────
@Component({
  standalone: true,
  imports: [WeGridComponent, WeGridRowDetailDirective],
  template: `
    <we-grid gridKey="spec-detail-grid" [columns]="columns" [data]="data" [expandable]="true" [trackByField]="'code'">
      <ng-template weGridRowDetail [weGridRowDetailRowsOf]="data" let-row let-i="rowIndex">
        <div class="detail-content">{{ row.code }}-{{ i }}</div>
      </ng-template>
    </we-grid>
  `
})
class RowDetailHostComponent {
  columns: WeGridColumnDef<Row>[] = [
    { field: 'code', header: 'Code' },
    { field: 'name', header: 'Name' }
  ];
  data: Row[] = [
    { code: 'A1', name: 'Product A' },
    { code: 'B1', name: 'Product B' }
  ];

  @ViewChild(WeGridComponent) gridRef!: WeGridComponent<Row>;
}

describe('WeGridComponent — row expansion (master-detail)', () => {
  let hostFixture: ComponentFixture<RowDetailHostComponent>;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [RowDetailHostComponent] }).compileComponents();
    hostFixture = TestBed.createComponent(RowDetailHostComponent);
    document.body.appendChild(hostFixture.nativeElement);
    hostFixture.detectChanges();
  });

  afterEach(() => hostFixture.nativeElement.remove());

  it('projecting a weGridRowDetail template should make canExpandRows true and render expand arrows', () => {
    const grid = hostFixture.componentInstance.gridRef;
    expect(grid.canExpandRows).toBeTrue();
    const btns = hostFixture.nativeElement.querySelectorAll('.we-grid__expand-btn');
    expect(btns.length).toBe(2);
  });

  it('clicking the expand arrow should open (show) the detail row, and close (hide) it on a second click', () => {
    // NOTE: the detail row is never removed from the DOM, it's toggled with [hidden] (see the note
    // in we-grid.component.ts near mountedDetailKeys) — so we check the .hidden property here
    // instead of querySelector(...).toBeNull().
    expect(hostFixture.nativeElement.querySelector('.we-grid__detail-row')).toBeNull(); // not even mounted if never opened

    // NOTE: we re-query the button reference before every click — a safe habit.
    (hostFixture.nativeElement.querySelector('.we-grid__expand-btn') as HTMLButtonElement).click();
    hostFixture.detectChanges();
    const detailRow = hostFixture.nativeElement.querySelector('.we-grid__detail-row') as HTMLElement;
    expect(detailRow).toBeTruthy();
    expect(detailRow.hidden).toBeFalse();
    expect(detailRow.textContent).toContain('A1-0');
    expect(hostFixture.nativeElement.querySelector('.we-grid__expand-btn').getAttribute('aria-expanded')).toBe('true');

    (hostFixture.nativeElement.querySelector('.we-grid__expand-btn') as HTMLButtonElement).click();
    hostFixture.detectChanges();
    expect((hostFixture.nativeElement.querySelector('.we-grid__detail-row') as HTMLElement).hidden).toBeTrue();
    expect(hostFixture.nativeElement.querySelector('.we-grid__expand-btn').getAttribute('aria-expanded')).toBe('false');

    // reopening should also work correctly (after mount-once, only [hidden] changes)
    (hostFixture.nativeElement.querySelector('.we-grid__expand-btn') as HTMLButtonElement).click();
    hostFixture.detectChanges();
    expect((hostFixture.nativeElement.querySelector('.we-grid__detail-row') as HTMLElement).hidden).toBeFalse();
  });

  it('grid.isRowExpanded and isRowDetailMounted should stay consistent with button clicks', () => {
    const grid = hostFixture.componentInstance.gridRef;
    const row = hostFixture.componentInstance.data[0];
    expect(grid.isRowExpanded(row)).toBeFalse();
    expect(grid.isRowDetailMounted(row)).toBeFalse();

    (hostFixture.nativeElement.querySelector('.we-grid__expand-btn') as HTMLButtonElement).click();
    hostFixture.detectChanges();
    expect(grid.isRowExpanded(row)).toBeTrue();
    expect(grid.isRowDetailMounted(row)).toBeTrue();

    (hostFixture.nativeElement.querySelector('.we-grid__expand-btn') as HTMLButtonElement).click();
    hostFixture.detectChanges();
    expect(grid.isRowExpanded(row)).toBeFalse();
    expect(grid.isRowDetailMounted(row)).toBeTrue(); // stays "mounted" once it's been mounted once, only hidden
  });

  it('clicking the expand arrow should not bubble into the row\'s rowClick event', () => {
    const grid = hostFixture.componentInstance.gridRef;
    const emitted: unknown[] = [];
    grid.rowClick.subscribe((e) => emitted.push(e));

    const firstBtn = hostFixture.nativeElement.querySelector('.we-grid__expand-btn') as HTMLButtonElement;
    firstBtn.click();
    hostFixture.detectChanges();

    expect(emitted.length).toBe(0);
  });

  it('the expand arrow is a native <button> — naturally accessible from the keyboard (Enter/Space)', () => {
    const firstBtn = hostFixture.nativeElement.querySelector('.we-grid__expand-btn') as HTMLButtonElement;
    expect(firstBtn.tagName).toBe('BUTTON');
    expect(firstBtn.type).toBe('button');
  });
});

describe('WeGridComponent — row expansion state (expandedKeys)', () => {
  let fixture: ComponentFixture<WeGridComponent<Row>>;
  let component: WeGridComponent<Row>;

  const columns: WeGridColumnDef<Row>[] = [
    { field: 'code', header: 'Code' },
    { field: 'name', header: 'Name' }
  ];

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [WeGridComponent] }).compileComponents();
    fixture = TestBed.createComponent(WeGridComponent<Row>);
    document.body.appendChild(fixture.nativeElement);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('gridKey', 'spec-expand-state-grid');
    fixture.componentRef.setInput('columns', columns);
    fixture.componentRef.setInput('data', [{ code: 'A1', name: 'Product A' }]);
    fixture.componentRef.setInput('trackByField', 'code');
    fixture.componentRef.setInput('page', 1);
  });

  afterEach(() => fixture.nativeElement.remove());

  it('the DOM element that would otherwise show the expand column is not rendered while expandable=false', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.we-grid__expand-col')).toBeNull();
  });

  it('canExpandRows stays false when expandable=true without a weGridRowDetail template (the button can\'t be pressed)', () => {
    fixture.componentRef.setInput('expandable', true);
    fixture.detectChanges();
    expect(component.canExpandRows).toBeFalse();
    expect(fixture.nativeElement.querySelector('.we-grid__expand-btn')).toBeNull();
  });

  it('expanded rows reset when the page changes — prevents the wrong row from appearing open', () => {
    fixture.detectChanges();
    component.expandedKeys.add('A1');
    expect(component.expandedKeys.has('A1')).toBeTrue();

    fixture.componentRef.setInput('page', 2);
    fixture.detectChanges();

    expect(component.expandedKeys.size).toBe(0);
  });

  it('an input change other than page does not reset expanded rows', () => {
    fixture.detectChanges();
    component.expandedKeys.add('A1');

    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();

    expect(component.expandedKeys.has('A1')).toBeTrue();
  });
});

// ─── Export / import / inline row editing ──────────────────────────────────────────────
describe('WeGridComponent — export, import and row editing', () => {
  interface EditRow {
    code: string;
    name: string;
    qty: number;
  }

  let component: WeGridComponent<EditRow>;
  let fixture: ComponentFixture<WeGridComponent<EditRow>>;

  const columns: WeGridColumnDef<EditRow>[] = [
    { field: 'code', header: 'Code', required: true },
    { field: 'name', header: 'Name' },
    { field: 'qty', header: 'Qty', type: 'number' }
  ];

  const rows: EditRow[] = [
    { code: 'A1', name: 'Product A', qty: 2 },
    { code: 'B2', name: 'Product B', qty: 5 }
  ];

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [WeGridComponent] }).compileComponents();
    fixture = TestBed.createComponent(WeGridComponent<EditRow>);
    document.body.appendChild(fixture.nativeElement);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('gridKey', 'spec-edit-grid');
    fixture.componentRef.setInput('columns', columns);
    fixture.componentRef.setInput(
      'data',
      rows.map((r) => ({ ...r }))
    );
    fixture.componentRef.setInput('trackByField', 'code');
  });

  afterEach(() => fixture.nativeElement.remove());

  it('renders no export or import controls by default', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.we-grid__export-group')).toBeNull();
    expect(fixture.nativeElement.querySelector('.we-grid__file-input')).toBeNull();
  });

  it('renders one export button per requested format', () => {
    fixture.componentRef.setInput('exportFormats', ['csv', 'xlsx', 'pdf']);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.we-grid__export-btn').length).toBe(3);
  });

  it('exports every loaded row when nothing is selected, and only the selection otherwise', () => {
    fixture.componentRef.setInput('exportFormats', ['csv']);
    fixture.componentRef.setInput('selectable', 'multi');
    fixture.componentRef.setInput('exportMode', 'server');
    fixture.detectChanges();

    const requests: number[] = [];
    component.exportRequest.subscribe((e) => requests.push(e.rows.length));

    component.exportAs('csv');
    expect(component.exportScope).toBe('all');

    component.toggleRowSelection(component.displayData[0]);
    fixture.detectChanges();
    component.exportAs('csv');

    expect(component.exportScope).toBe('selected');
    expect(requests).toEqual([2, 1]);
  });

  it('leaves a column marked exportable:false out of the exported table', () => {
    fixture.componentRef.setInput('columns', [
      { field: 'code', header: 'Code' },
      { field: 'name', header: 'Name', exportable: false }
    ]);
    fixture.componentRef.setInput('exportFormats', ['csv']);
    fixture.detectChanges();
    expect(component.exportColumns.map((c) => c.field)).toEqual(['code']);
  });

  it('does not generate a file itself when a serverSide grid handles (exportRequest)', () => {
    fixture.componentRef.setInput('exportFormats', ['csv']);
    fixture.componentRef.setInput('serverSide', true);
    fixture.detectChanges();
    expect(component.isServerExport).toBeFalse();

    component.exportRequest.subscribe(() => {});
    expect(component.isServerExport).toBeTrue();
  });

  it('exportRows writes the given rows with the on-screen columns, styles and summary, and emits no exportRequest', async () => {
    fixture.componentRef.setInput('serverSide', true);
    fixture.componentRef.setInput('columns', [...columns, { field: 'fx:dbl', header: 'Double', formula: '=[qty] * 2', type: 'number' }]);
    fixture.componentRef.setInput('formatRules', [{ id: 'r1', field: 'qty', type: 'condition', operator: 'gt', value: 4, style: { bold: true } }]);
    fixture.detectChanges();
    const menu = component as unknown as { handleMenuAction: (action: WeGridMenuAction) => void };
    menu.handleMenuAction({ type: 'move-column', field: 'qty', direction: 'left' });
    menu.handleMenuAction({ type: 'rename', field: 'name', header: 'Title' });
    menu.handleMenuAction({ type: 'hide-column', field: 'code' });
    menu.handleMenuAction({ type: 'summary', field: 'qty', summary: 'sum' });

    const tables: { table: WeGridExportTable; format: WeGridExportFormat }[] = [];
    spyOn((component as unknown as { exporter: WeGridExporter }).exporter, 'export').and.callFake((table, format) => {
      tables.push({ table, format });
    });
    let requests = 0;
    component.exportRequest.subscribe(() => requests++);

    // A third row that is not on the loaded page — the consumer fetched it itself
    await component.exportRows([...rows, { code: 'C3', name: 'Product C', qty: 10 }], 'xlsx', { fileName: 'all-orders' });

    expect(requests).toBe(0);
    expect(tables.length).toBe(1);
    const { table, format } = tables[0];
    expect(format).toBe('xlsx');
    expect(table.fileName).toBe('all-orders');
    expect(table.columns.map((c) => c.header)).toEqual(['Qty', 'Title', 'Double']);
    expect(table.rows.map((r) => r.values)).toEqual([
      [2, 'Product A', 4],
      [5, 'Product B', 10],
      [10, 'Product C', 20]
    ]);
    expect(table.rows.map((r) => r.styles?.[0]?.bold ?? false)).toEqual([false, true, true]);
    expect(table.summary?.[0]).toContain('17');
  });

  it('adds the action column only when editing or deleting is enabled', () => {
    fixture.detectChanges();
    expect(component.hasRowActions).toBeFalse();
    expect(fixture.nativeElement.querySelector('.we-grid__action-col')).toBeNull();

    fixture.componentRef.setInput('editable', true);
    fixture.detectChanges();
    expect(component.hasRowActions).toBeTrue();
    expect(fixture.nativeElement.querySelector('.we-grid__action-col')).toBeTruthy();
  });

  it('shifts right-pinned columns inward by the action column width', () => {
    fixture.componentRef.setInput('columns', [
      { field: 'code', header: 'Code' },
      { field: 'name', header: 'Name', pinned: 'right' }
    ]);
    fixture.componentRef.setInput('editable', true);
    fixture.detectChanges();
    const pinned = component.renderColumns.find((c) => c.field === 'name');
    expect(pinned?.pinnedOffset).toBe(component.actionColWidthPx);
  });

  it('renders editors in the edited row only, and only for editable columns', () => {
    fixture.componentRef.setInput('columns', [
      { field: 'code', header: 'Code' },
      { field: 'name', header: 'Name', editable: false }
    ]);
    fixture.componentRef.setInput('editable', true);
    fixture.detectChanges();

    component.startEdit(component.displayData[0], 0);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelectorAll('we-grid-cell-editor').length).toBe(1);
  });

  it('emits rowUpdate with only the changed fields and stays in edit mode until done() succeeds', () => {
    fixture.componentRef.setInput('editable', true);
    fixture.detectChanges();

    const events: WeGridRowEditEvent<EditRow>[] = [];
    component.rowUpdate.subscribe((e) => events.push(e));

    const row = component.displayData[0];
    component.startEdit(row, 0);
    component.setDraftValue(component.internalColumns[1], 'Renamed');
    component.commitEdit();

    expect(events.length).toBe(1);
    expect(events[0].changes).toEqual({ name: 'Renamed' });
    expect(events[0].row.code).toBe('A1');
    // The row the grid renders is untouched until the consumer confirms the write.
    expect(row.name).toBe('Product A');
    expect(component.edit?.saving).toBeTrue();

    events[0].done(true);
    expect(component.edit).toBeNull();
  });

  it('keeps the editor open and reports the reason when done() rejects the commit', () => {
    fixture.componentRef.setInput('editable', true);
    fixture.detectChanges();
    component.rowUpdate.subscribe((e) => e.done(false, 'Conflict'));

    component.startEdit(component.displayData[0], 0);
    component.setDraftValue(component.internalColumns[1], 'Renamed');
    component.commitEdit();

    expect(component.edit).not.toBeNull();
    expect(component.edit?.saving).toBeFalse();
    expect(component.notice).toEqual({ text: 'Conflict', error: true });
  });

  it('closes the editor without emitting when nothing was actually changed', () => {
    fixture.componentRef.setInput('editable', true);
    fixture.detectChanges();
    let emitted = 0;
    component.rowUpdate.subscribe(() => emitted++);

    component.startEdit(component.displayData[0], 0);
    component.commitEdit();

    expect(emitted).toBe(0);
    expect(component.edit).toBeNull();
  });

  it('blocks the commit and marks the cell while a required field is empty', () => {
    fixture.componentRef.setInput('editable', true);
    fixture.detectChanges();
    let emitted = 0;
    component.rowUpdate.subscribe(() => emitted++);

    component.startEdit(component.displayData[0], 0);
    component.setDraftValue(component.internalColumns[0], '');
    component.commitEdit();

    expect(emitted).toBe(0);
    expect(component.hasDraftError(component.internalColumns[0])).toBeTrue();

    component.setDraftValue(component.internalColumns[0], 'A9');
    expect(component.hasDraftError(component.internalColumns[0])).toBeFalse();
  });

  it('writes the edit onto the row itself when nobody listens to rowUpdate', () => {
    fixture.componentRef.setInput('editable', true);
    fixture.detectChanges();

    const row = component.displayData[0];
    component.startEdit(row, 0);
    component.setDraftValue(component.internalColumns[1], 'Local edit');
    component.commitEdit();

    expect(row.name).toBe('Local edit');
    expect(component.edit).toBeNull();
  });

  it('opens a draft row for a new record and emits it through rowCreate', () => {
    fixture.componentRef.setInput('allowAdd', true);
    fixture.componentRef.setInput('editable', true);
    fixture.componentRef.setInput('newRowTemplate', { qty: 1 });
    fixture.detectChanges();

    const events: WeGridRowEditEvent<EditRow>[] = [];
    component.rowCreate.subscribe((e) => events.push(e));

    component.startCreate();
    fixture.detectChanges();
    expect(component.isCreating).toBeTrue();
    expect(fixture.nativeElement.querySelector('.we-grid__row--editing')).toBeTruthy();

    component.setDraftValue(component.internalColumns[0], 'C3');
    component.commitEdit();

    expect(events.length).toBe(1);
    expect(events[0].original).toBeNull();
    expect(events[0].row).toEqual(jasmine.objectContaining({ code: 'C3', qty: 1 }));
  });

  it('emits rowDelete and disables the button until done() answers', () => {
    fixture.componentRef.setInput('allowDelete', true);
    fixture.componentRef.setInput('confirmDelete', false);
    fixture.detectChanges();

    const events: WeGridRowDeleteEvent<EditRow>[] = [];
    component.rowDelete.subscribe((e) => events.push(e));

    const row = component.displayData[0];
    component.requestDelete(row, 0);
    expect(component.isRowDeleting(row)).toBeTrue();

    events[0].done(true);
    expect(component.isRowDeleting(row)).toBeFalse();
  });

  it('does not delete when the confirmation is declined', () => {
    fixture.componentRef.setInput('allowDelete', true);
    fixture.detectChanges();
    spyOn(window, 'confirm').and.returnValue(false);
    let emitted = 0;
    component.rowDelete.subscribe(() => emitted++);

    component.requestDelete(component.displayData[0], 0);

    expect(emitted).toBe(0);
  });

  it('cancels an open editor when the page changes', () => {
    fixture.componentRef.setInput('editable', true);
    fixture.componentRef.setInput('page', 1);
    fixture.detectChanges();

    component.startEdit(component.displayData[0], 0);
    expect(component.edit).not.toBeNull();

    fixture.componentRef.setInput('page', 2);
    fixture.detectChanges();

    expect(component.edit).toBeNull();
  });

  it('maps a picked file onto the columns and emits it without touching the data', async () => {
    fixture.componentRef.setInput('importFormats', ['csv']);
    fixture.detectChanges();

    const results: WeGridImportResult<EditRow>[] = [];
    component.importData.subscribe((r) => results.push(r));

    const file = new File(['Code;Name;Qty\nC3;Product C;7\n'], 'rows.csv', { type: 'text/csv' });
    await component.onImportFileSelected({ target: { files: [file], value: '' } } as unknown as Event);

    expect(results.length).toBe(1);
    expect(results[0].rows).toEqual([{ code: 'C3', name: 'Product C', qty: 7 }]);
    expect(component.data.length).toBe(2);
    expect(component.notice?.error).toBeFalse();
  });

  // ─── editMode: 'form' ────────────────────────────────────────────────
  it("editMode 'form' opens a dialog with every editable column and leaves the row itself alone", () => {
    fixture.componentRef.setInput('columns', [
      { field: 'code', header: 'Code', required: true },
      { field: 'name', header: 'Name', editable: false },
      { field: 'qty', header: 'Qty', type: 'number', visible: false }
    ]);
    fixture.componentRef.setInput('editable', true);
    fixture.componentRef.setInput('editMode', 'form');
    fixture.detectChanges();

    component.startEdit(component.displayData[0], 0);
    fixture.detectChanges();

    const dialog = fixture.nativeElement.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog).toBeTruthy();
    // The hidden qty column is still part of the record; the read-only name column is not a field.
    const labels = Array.from(dialog.querySelectorAll('.we-grid-form__label')).map((l) => l.textContent?.replace('*', '').trim());
    expect(labels).toEqual(['Code', 'Qty']);
    expect(fixture.nativeElement.querySelector('.we-grid__row--editing')).toBeNull();
  });

  it("the form's save emits rowUpdate with the changed fields, and done(true) closes it", () => {
    fixture.componentRef.setInput('editable', true);
    fixture.componentRef.setInput('editMode', 'form');
    fixture.detectChanges();
    const events: WeGridRowEditEvent<EditRow>[] = [];
    component.rowUpdate.subscribe((e) => events.push(e));

    component.startEdit(component.displayData[0], 0);
    fixture.detectChanges();
    const nameInput = fixture.nativeElement.querySelectorAll('.we-grid-form we-grid-cell-editor input')[1] as HTMLInputElement;
    nameInput.value = 'Renamed';
    nameInput.dispatchEvent(new Event('input'));
    (fixture.nativeElement.querySelector('.we-grid-form__btn--primary') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(events.length).toBe(1);
    expect(events[0].changes).toEqual({ name: 'Renamed' });
    expect(fixture.nativeElement.querySelector('.we-grid-form__btn--primary').disabled).toBeTrue();

    events[0].done(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
  });

  it('the form shows a required error and the rejection message from done(false)', () => {
    fixture.componentRef.setInput('editable', true);
    fixture.componentRef.setInput('editMode', 'form');
    fixture.detectChanges();
    component.rowUpdate.subscribe((e) => e.done(false, 'Conflict'));

    component.startEdit(component.displayData[0], 0);
    component.setDraftValue(component.internalColumns[0], '');
    component.commitEdit();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.we-grid-form__field-error')?.textContent).toContain(component.locale.requiredField);

    component.setDraftValue(component.internalColumns[0], 'A9');
    component.commitEdit();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.we-grid-form__error')?.textContent).toContain('Conflict');
  });

  it("'Add row' in form mode opens the dialog instead of a draft row", () => {
    fixture.componentRef.setInput('allowAdd', true);
    fixture.componentRef.setInput('editable', true);
    fixture.componentRef.setInput('editMode', 'form');
    fixture.detectChanges();

    component.startCreate();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.we-grid-form__title')?.textContent).toContain(component.locale.formCreateTitle);
    expect(fixture.nativeElement.querySelector('.we-grid__row--editing')).toBeNull();
  });

  it('Escape closes the form without emitting', () => {
    fixture.componentRef.setInput('editable', true);
    fixture.componentRef.setInput('editMode', 'form');
    fixture.detectChanges();
    let emitted = 0;
    component.rowUpdate.subscribe(() => emitted++);

    component.startEdit(component.displayData[0], 0);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('[role="dialog"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();

    expect(component.edit).toBeNull();
    expect(emitted).toBe(0);
  });

  // ─── Pasting a spreadsheet range ─────────────────────────────────────
  function pasteText(text: string): void {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', text);
    const scroll = fixture.nativeElement.querySelector('.we-grid__scroll') as HTMLElement;
    scroll.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
  }

  function clickCell(rowIndex: number, field: string): void {
    const colIndex = component.renderColumns.findIndex((c) => c.field === field);
    const row = fixture.nativeElement.querySelectorAll('tbody tr.we-grid__row')[rowIndex] as HTMLElement;
    (row.querySelectorAll('td')[colIndex] as HTMLElement).click();
    fixture.detectChanges();
  }

  it('pastes a range from the clicked cell down and right, converting each cell to its column type', () => {
    fixture.componentRef.setInput('editable', true);
    fixture.detectChanges();
    const events: WeGridRowsPasteEvent<EditRow>[] = [];
    component.rowsPaste.subscribe((e) => events.push(e));

    clickCell(0, 'name');
    expect(fixture.nativeElement.querySelector('.we-grid__td--active')).toBeTruthy();
    pasteText('Pasted A\t1.234\r\nProduct B\t9\r\n');

    expect(events.length).toBe(1);
    expect(events[0].updates.map((u) => u.changes)).toEqual([{ name: 'Pasted A', qty: 1234 }, { qty: 9 }]);
    expect(events[0].updates[0].original.name).toBe('Product A');
    expect(events[0].created).toEqual([]);
  });

  it('skips cells that do not fit the column type or leave a required column empty, and reports them', () => {
    fixture.componentRef.setInput('editable', true);
    fixture.detectChanges();
    const events: WeGridRowsPasteEvent<EditRow>[] = [];
    component.rowsPaste.subscribe((e) => events.push(e));

    clickCell(0, 'code');
    pasteText('\tNew name\tabc');

    expect(events[0].updates[0].changes).toEqual({ name: 'New name' });
    expect(events[0].errors.length).toBe(2);
    events[0].done(true);
    expect(component.notice?.error).toBeTrue();
  });

  it('writes onto the loaded rows when nobody listens, and drops rows past the end without allowAdd', () => {
    fixture.componentRef.setInput('editable', true);
    fixture.detectChanges();

    clickCell(1, 'qty');
    pasteText('7\n8\n9');

    expect(component.data[1].qty).toBe(7);
    expect(component.data.length).toBe(2);
    expect(component.notice?.text).toContain(component.locale.pasteRowsDropped(2));
  });

  it('turns rows past the end into new rows when allowAdd is on', () => {
    fixture.componentRef.setInput('editable', true);
    fixture.componentRef.setInput('allowAdd', true);
    fixture.componentRef.setInput('newRowTemplate', { qty: 1 });
    fixture.detectChanges();
    const events: WeGridRowsPasteEvent<EditRow>[] = [];
    component.rowsPaste.subscribe((e) => events.push(e));

    clickCell(1, 'code');
    pasteText('B2\tProduct B\nC3\tProduct C');

    expect(events[0].updates).toEqual([]);
    expect(events[0].created).toEqual([{ qty: 1, code: 'C3', name: 'Product C' } as EditRow]);
  });

  it('leaves a paste alone on a read-only grid, without a clicked cell, or inside a text box', () => {
    fixture.detectChanges();
    let emitted = 0;
    component.rowsPaste.subscribe(() => emitted++);
    clickCell(0, 'name');
    pasteText('x');
    expect(emitted).toBe(0);

    fixture.componentRef.setInput('editable', true);
    fixture.detectChanges();
    pasteText('x');
    expect(emitted).toBe(0);

    clickCell(0, 'name');
    component.startEdit(component.displayData[1], 1);
    fixture.detectChanges();
    pasteText('x');
    expect(emitted).toBe(0);
  });
});

describe('WeGridComponent — checklist header filter and server-side filtering', () => {
  interface OrderRow {
    code: string;
    status: number | null;
  }

  let component: WeGridComponent<OrderRow>;
  let fixture: ComponentFixture<WeGridComponent<OrderRow>>;

  const statusLabels: Record<string, string> = { '1': 'Draft', '2': 'Approved' };

  const columns: WeGridColumnDef<OrderRow>[] = [
    { field: 'code', header: 'Code' },
    {
      field: 'status',
      header: 'Status',
      type: 'number',
      headerFilterMode: 'checklist',
      displayValue: (row) => (row.status === null ? '' : statusLabels[String(row.status)])
    }
  ];

  const firstPage: OrderRow[] = [
    { code: 'A1', status: 1 },
    { code: 'B2', status: 2 },
    { code: 'C3', status: null },
    { code: 'D4', status: 1 }
  ];

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [WeGridComponent] }).compileComponents();
    fixture = TestBed.createComponent(WeGridComponent<OrderRow>);
    document.body.appendChild(fixture.nativeElement);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('gridKey', 'spec-checklist-grid');
    // Only 'status' opts into the checklist here; the grid-wide default would turn 'code' into one too
    fixture.componentRef.setInput('headerFilterMode', 'operator');
    fixture.componentRef.setInput('columns', columns);
    fixture.componentRef.setInput('data', firstPage);
    fixture.componentRef.setInput('trackByField', 'code');
  });

  afterEach(() => fixture.nativeElement.remove());

  function statusColumn(): WeGridInternalColumn<OrderRow> {
    return component.internalColumns.find((c) => c.field === 'status')!;
  }

  it('gives a checklist column a funnel icon without turning the filter row on, and leaves operator columns alone', () => {
    fixture.detectChanges();
    expect(component.showFilterIcon(statusColumn())).toBeTrue();
    expect(component.showFilterIcon(component.internalColumns[0])).toBeFalse();
    expect(fixture.nativeElement.querySelectorAll('.we-grid__th-filter-btn').length).toBe(1);
  });

  it('builds the distinct values of the loaded rows, labelled through displayValue, "(Empty)" first', () => {
    fixture.detectChanges();
    const options = component.checklistOptionsFor(statusColumn());
    expect(options.map((o) => o.label)).toEqual([component.locale.emptyGroupValue, 'Approved', 'Draft']);
    expect(options.map((o) => o.value)).toEqual([null, 2, 1]);
    expect(options[0].blank).toBeTrue();
  });

  it('filters the loaded rows on the picked values in client mode', () => {
    fixture.detectChanges();
    component.setChecklistFilter(statusColumn(), [1]);
    fixture.detectChanges();

    expect(component.displayData.map((r) => r.code)).toEqual(['A1', 'D4']);
    expect(component.filterState.get('status')).toEqual({ field: 'status', operator: 'in', value: [1] });
    expect(component.isColumnFilterActive(statusColumn())).toBeTrue();
  });

  it('shows the picked labels on the chip and shortens a long selection', () => {
    fixture.detectChanges();
    component.checklistOptionsFor(statusColumn());
    component.setChecklistFilter(statusColumn(), [1, 2, null]);
    fixture.detectChanges();

    // The chip lists the values in the order they were picked, not in list order
    expect(component.activeFilterChips[0].label).toBe('Status: Draft, Approved (+1)');
    expect(component.checklistButtonLabel(statusColumn())).toContain('Draft');
  });

  it('clears the column filter when the selection is emptied', () => {
    fixture.detectChanges();
    component.setChecklistFilter(statusColumn(), [1]);
    component.setChecklistFilter(statusColumn(), []);
    expect(component.filterState.has('status')).toBeFalse();
    expect(component.hasActiveFilters).toBeFalse();
  });

  it('keeps a picked value in the list after a page change that no longer contains it', () => {
    fixture.detectChanges();
    component.checklistOptionsFor(statusColumn());
    component.setChecklistFilter(statusColumn(), [1]);

    // The next page holds no status=1 row at all
    fixture.componentRef.setInput('data', [{ code: 'E5', status: 2 }]);
    fixture.detectChanges();

    const options = component.checklistOptionsFor(statusColumn());
    expect(options.map((o) => o.label)).toContain('Draft');
    expect(component.filterState.get('status')?.value).toEqual([1]);
  });

  it('emits the selection as an "in" filter with resetPage, and never pages by itself', fakeAsync(() => {
    fixture.componentRef.setInput('serverSide', true);
    fixture.componentRef.setInput('filterMode', 'server');
    fixture.componentRef.setInput('totalCount', 120);
    fixture.detectChanges();

    const emitted: WeGridFilterChangeEvent[] = [];
    const pages: number[] = [];
    component.filterChange.subscribe((e) => emitted.push(e));
    component.pageChange.subscribe((e) => pages.push(e.page));

    component.setChecklistFilter(statusColumn(), [1, 2]);
    tick(400);

    expect(emitted.length).toBe(1);
    // The payload still IS the plain array of active filters a pre-0.3 consumer expects
    expect([...emitted[0]]).toEqual([{ field: 'status', operator: 'in', value: [1, 2] }]);
    expect(emitted[0].filters[0].operator).toBe('in');
    expect(emitted[0].resetPage).toBeTrue();
    expect(pages).toEqual([]);
    // The backend already returned filtered rows — the grid must not filter them a second time
    expect(component.displayData.length).toBe(4);
  }));

  it('collapses a burst of edits into one emit and honours filterDebounceMs', fakeAsync(() => {
    fixture.componentRef.setInput('filterRow', true);
    fixture.componentRef.setInput('filterDebounceMs', 1000);
    fixture.detectChanges();

    const emitted: WeGridFilterChangeEvent[] = [];
    component.filterChange.subscribe((e) => emitted.push(e));

    component.setFilterValue(component.internalColumns[0], 'A');
    tick(400);
    expect(emitted.length).toBe(0);

    component.setFilterValue(component.internalColumns[0], 'A1');
    tick(1000);

    expect(emitted.length).toBe(1);
    expect(emitted[0][0].value).toBe('A1');
    expect(emitted[0].resetPage).toBeTrue();
  }));

  it('reports resetPage:false when the debounce window ends on the filters that were already sent', fakeAsync(() => {
    fixture.componentRef.setInput('filterRow', true);
    fixture.detectChanges();

    const emitted: WeGridFilterChangeEvent[] = [];
    component.filterChange.subscribe((e) => emitted.push(e));

    component.setFilterValue(component.internalColumns[0], 'A1');
    tick(400);
    component.setFilterValue(component.internalColumns[0], 'A1');
    tick(400);

    expect(emitted.length).toBe(2);
    expect(emitted[0].resetPage).toBeTrue();
    expect(emitted[1].resetPage).toBeFalse();
  }));
});

/** Private members reached the way the rest of this file does — through a narrow cast */
type WithMenuAction = { handleMenuAction: (action: WeGridMenuAction) => void };
type WithFilterPopover = { filterPopoverComponentRef: ComponentRef<WeGridFilterPopoverComponent> | null };

// ─── Reset layout ──────────────────────────────────────────────────────
describe('WeGridComponent — reset layout', () => {
  let component: WeGridComponent<Row>;
  let fixture: ComponentFixture<WeGridComponent<Row>>;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [WeGridComponent] }).compileComponents();
    fixture = TestBed.createComponent(WeGridComponent<Row>);
    document.body.appendChild(fixture.nativeElement);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('gridKey', 'spec-reset-grid');
    fixture.componentRef.setInput('headerFilterMode', 'operator');
    fixture.componentRef.setInput('columns', [
      { field: 'code', header: 'Code' },
      { field: 'name', header: 'Name', headerFilterMode: 'checklist' }
    ] as WeGridColumnDef<Row>[]);
    fixture.componentRef.setInput('filterRow', true);
    fixture.componentRef.setInput('data', [
      { code: 'A1', name: 'Product A' },
      { code: 'B1', name: 'Product B' }
    ]);
  });

  afterEach(() => fixture.nativeElement.remove());

  function column(field: string): WeGridInternalColumn<Row> {
    return component.internalColumns.find((c) => c.field === field)!;
  }

  /** The header menu's action output lands in handleMenuAction — the same path a real click takes */
  function resetLayout(): void {
    (component as unknown as WithMenuAction).handleMenuAction({ type: 'reset-layout' });
  }

  it('emits one empty (filterChange) with resetPage after clearing an operator filter', fakeAsync(() => {
    fixture.detectChanges();
    const emitted: WeGridFilterChangeEvent[] = [];
    component.filterChange.subscribe((e) => emitted.push(e));
    component.setFilterValue(column('code'), 'A1');
    tick(400);
    expect(emitted.length).toBe(1);

    resetLayout();
    tick(1000);

    expect(emitted.length).toBe(2);
    expect([...emitted[1]]).toEqual([]);
    expect(emitted[1].resetPage).toBeTrue();
  }));

  it('does the same for a checklist selection, which no longer shows as picked afterwards', fakeAsync(() => {
    fixture.detectChanges();
    const emitted: WeGridFilterChangeEvent[] = [];
    component.filterChange.subscribe((e) => emitted.push(e));
    component.setChecklistFilter(column('name'), ['Product A']);
    tick(400);

    resetLayout();
    tick(1000);

    expect(emitted.length).toBe(2);
    expect([...emitted[1]]).toEqual([]);
    expect(emitted[1].resetPage).toBeTrue();
    expect(component.filterState.has('name')).toBeFalse();
    expect(component.getFilterState(column('name')).value).toEqual([]);
  }));

  it('emits no (filterChange) when no filter was active', fakeAsync(() => {
    fixture.detectChanges();
    const emitted: WeGridFilterChangeEvent[] = [];
    component.filterChange.subscribe((e) => emitted.push(e));

    resetLayout();
    tick(1000);

    expect(emitted.length).toBe(0);
  }));

  it('emits (layoutChange) exactly once per reset, with or without an active filter', fakeAsync(() => {
    fixture.detectChanges();
    const layouts: WeGridLayout[] = [];
    component.layoutChange.subscribe((layout) => layouts.push(layout));

    resetLayout();
    tick(1000);
    expect(layouts.length).toBe(1);
    expect(layouts[0].density).toBe('normal');
    expect(layouts[0].filterRowVisible).toBeFalse();

    component.setFilterValue(column('code'), 'A1');
    resetLayout();
    tick(1000);
    expect(layouts.length).toBe(2);
  }));

  it('deletes the saved layout without writing it back', fakeAsync(() => {
    const store = TestBed.inject(WE_GRID_LAYOUT_STORE);
    const save = spyOn(store, 'save').and.callThrough();
    const reset = spyOn(store, 'reset').and.callThrough();
    fixture.detectChanges();

    component.setFilterValue(column('code'), 'A1');
    resetLayout();
    tick(1000);

    expect(reset).toHaveBeenCalledTimes(1);
    expect(save).not.toHaveBeenCalled();
  }));

  it('emits straight away instead of waiting out filterDebounceMs', fakeAsync(() => {
    fixture.componentRef.setInput('filterDebounceMs', 5000);
    fixture.detectChanges();
    const emitted: WeGridFilterChangeEvent[] = [];
    component.filterChange.subscribe((e) => emitted.push(e));

    component.setFilterValue(column('code'), 'A1');
    resetLayout();

    // No tick: the reset's emit is already out, and the keystroke's pending one collapsed into it
    expect(emitted.length).toBe(1);
    expect([...emitted[0]]).toEqual([]);
    expect(emitted[0].resetPage).toBeTrue();
    tick(6000);
    expect(emitted.length).toBe(1);
  }));
});

// ─── "Filter by this value" on non-filterable, checklist and restricted columns ─────────
describe('WeGridComponent — quick filter on a non-filterable column', () => {
  interface StatusRow {
    code: string;
    name: string;
    status: number | null;
    qty: number;
  }

  let component: WeGridComponent<StatusRow>;
  let fixture: ComponentFixture<WeGridComponent<StatusRow>>;

  const statusLabels: Record<string, string> = { '1': 'Draft', '2': 'Approved' };
  const columns: WeGridColumnDef<StatusRow>[] = [
    { field: 'code', header: 'Code', filterable: false },
    { field: 'name', header: 'Name' },
    {
      field: 'status',
      header: 'Status',
      type: 'number',
      headerFilterMode: 'checklist',
      displayValue: (row) => (row.status === null ? '' : statusLabels[String(row.status)])
    },
    { field: 'qty', header: 'Qty', type: 'number', filterOperators: ['gt', 'lt'] }
  ];

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [WeGridComponent] }).compileComponents();
    fixture = TestBed.createComponent(WeGridComponent<StatusRow>);
    document.body.appendChild(fixture.nativeElement);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('gridKey', 'spec-quick-filter-grid');
    fixture.componentRef.setInput('headerFilterMode', 'operator');
    fixture.componentRef.setInput('columns', columns);
    fixture.componentRef.setInput('grouping', true);
    fixture.componentRef.setInput('filterRow', true);
    fixture.componentRef.setInput('data', [
      { code: 'A1', name: 'Product A', status: 1, qty: 5 },
      { code: 'B2', name: 'Product B', status: 2, qty: 9 }
    ]);
    fixture.detectChanges();
  });

  afterEach(() => fixture.nativeElement.remove());

  function column(field: string): WeGridInternalColumn<StatusRow> {
    return component.internalColumns.find((c) => c.field === field)!;
  }

  function quickFilter(field: string, value: unknown): void {
    (component as unknown as WithMenuAction).handleMenuAction({ type: 'quick-filter', field, value });
  }

  /** Right-clicks the first row's cell and returns the menu's "Filter by this value" item, if any */
  function quickFilterItemFor(field: string): HTMLButtonElement | undefined {
    component.onCellContextMenu(new MouseEvent('contextmenu', { clientX: 10, clientY: 10 }), column(field), component.displayData[0]);
    const items = Array.from(document.querySelectorAll<HTMLButtonElement>('we-grid-header-menu .we-grid-menu__item'));
    return items.find((item) => item.textContent?.includes(component.locale.filterByThisValue));
  }

  it('ignores the action on a filterable:false column — no filter, no emit, no chip', fakeAsync(() => {
    const emitted: WeGridFilterChangeEvent[] = [];
    component.filterChange.subscribe((e) => emitted.push(e));

    quickFilter('code', 'A1');
    tick(400);

    expect(component.filterState.has('code')).toBeFalse();
    expect(emitted.length).toBe(0);
    expect(component.activeFilterChips.length).toBe(0);
  }));

  it('does not offer the menu item on a filterable:false column', () => {
    expect(quickFilterItemFor('code')).toBeUndefined();
  });

  it('keeps filtering a default column exactly as before', fakeAsync(() => {
    const emitted: WeGridFilterChangeEvent[] = [];
    component.filterChange.subscribe((e) => emitted.push(e));

    quickFilter('name', 'Product A');
    // Past both the filter debounce and the layout save the quick filter schedules
    tick(600);

    expect(component.filterState.get('name')).toEqual({ field: 'name', operator: 'equals', value: 'Product A' });
    expect(emitted.length).toBe(1);
    expect(component.displayData.map((r) => r.code)).toEqual(['A1']);
  }));

  it("writes an 'in' filter over the raw value on a checklist column, which the popover shows as ticked", () => {
    quickFilter('status', 1);
    expect(component.filterState.get('status')).toEqual({ field: 'status', operator: 'in', value: [1] });

    const anchor = document.createElement('button');
    fixture.nativeElement.appendChild(anchor);
    component.onFilterIconClick(new MouseEvent('click'), column('status'), anchor);
    const popover = (component as unknown as WithFilterPopover).filterPopoverComponentRef!.instance;
    expect(popover.options.filter((option) => popover.isOptionSelected(option)).map((option) => option.label)).toEqual(['Draft']);
  });

  it('sends the raw code, not the displayValue label, when a checklist cell is right-clicked', () => {
    quickFilterItemFor('status')!.click();

    expect(component.filterState.get('status')).toEqual({ field: 'status', operator: 'in', value: [1] });
    expect(component.activeFilterChips[0].label).toBe('Status: Draft');
  });

  it('neither offers nor applies an exact match that filterOperators rule out', () => {
    expect(quickFilterItemFor('qty')).toBeUndefined();
    quickFilter('qty', 5);
    expect(component.filterState.has('qty')).toBeFalse();
  });
});

// ─── Per-column operator restriction ──────────────────────────────────
describe('WeGridComponent — restricted filter operators (filterOperators)', () => {
  interface QtyRow {
    code: string;
    qty: number;
  }

  let component: WeGridComponent<QtyRow>;
  let fixture: ComponentFixture<WeGridComponent<QtyRow>>;
  let warn: jasmine.Spy;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [WeGridComponent] }).compileComponents();
    fixture = TestBed.createComponent(WeGridComponent<QtyRow>);
    document.body.appendChild(fixture.nativeElement);
    component = fixture.componentInstance;
    warn = spyOn(console, 'warn');
    fixture.componentRef.setInput('gridKey', 'spec-operators-grid');
    fixture.componentRef.setInput('headerFilterMode', 'operator');
    fixture.componentRef.setInput('columns', [
      { field: 'code', header: 'Code', filterOperators: ['gt'] },
      { field: 'qty', header: 'Qty', type: 'number', filterOperators: ['lt', 'gt'] }
    ] as WeGridColumnDef<QtyRow>[]);
    fixture.componentRef.setInput('filterRow', true);
    fixture.componentRef.setInput('data', [
      { code: 'A1', qty: 5 },
      { code: 'B2', qty: 9 }
    ]);
    fixture.detectChanges();
  });

  afterEach(() => fixture.nativeElement.remove());

  function column(field: string): WeGridInternalColumn<QtyRow> {
    return component.internalColumns.find((c) => c.field === field)!;
  }

  it('offers only the listed operators in the filter row, in their order, and defaults to the first', () => {
    expect(component.filterOperatorsFor(column('qty'))).toEqual(['lt', 'gt']);
    expect(component.getFilterState(column('qty')).operator).toBe('lt');

    component.toggleFilterRowVisible();
    fixture.debugElement.injector.get(ChangeDetectorRef).detectChanges();

    const selects = fixture.nativeElement.querySelectorAll('.we-grid__filter-op') as NodeListOf<HTMLSelectElement>;
    const qtySelect = selects[1];
    expect(Array.from(qtySelect.options).map((o) => o.value)).toEqual(['lt', 'gt']);
    expect(Array.from(qtySelect.options).map((o) => o.textContent?.trim())).toEqual(['<', '>']);
  });

  it('falls back to the full list with a single dev-mode warning when nothing in the list fits the type', () => {
    expect(component.filterOperatorsFor(column('code'))).toEqual(['contains', 'allWords', 'startsWith', 'equals']);
    component.filterOperatorsFor(column('code'));

    const codeWarnings = warn.calls.allArgs().filter((args) => String(args[0]).includes("'code'"));
    expect(codeWarnings.length).toBe(1);
  });

  it('refuses an operator outside the list', () => {
    component.setFilterOperator(column('qty'), 'eq');
    expect(component.filterState.has('qty')).toBeFalse();

    component.setFilterOperator(column('qty'), 'gt');
    expect(component.filterState.get('qty')?.operator).toBe('gt');
  });

  it('keeps the full list and the old default on a column without filterOperators', () => {
    fixture.componentRef.setInput('columns', [{ field: 'qty', header: 'Qty', type: 'number' }] as WeGridColumnDef<QtyRow>[]);
    fixture.detectChanges();

    expect(component.filterOperatorsFor(column('qty'))).toEqual(['eq', 'gt', 'lt', 'between']);
    expect(component.getFilterState(column('qty')).operator).toBe('eq');
  });
});

// ─── Locale-aware formatting, comparison and sorting ──────────────────
describe('WeGridComponent — Turkish formatting, comparison and sorting', () => {
  interface CityRow {
    code: string;
    city: string;
    amount: number;
  }

  let component: WeGridComponent<CityRow>;
  let fixture: ComponentFixture<WeGridComponent<CityRow>>;

  // Corum/Çanakkale and İSTANBUL are where Turkish and English collation disagree
  const rows: CityRow[] = [
    { code: 'R1', city: 'Şanlıurfa', amount: 1234.5 },
    { code: 'R2', city: 'Çanakkale', amount: 10 },
    { code: 'R3', city: 'Corum', amount: 20 },
    { code: 'R4', city: 'Sakarya', amount: 30 },
    { code: 'R5', city: 'Ankara', amount: 40 },
    { code: 'R6', city: 'İSTANBUL', amount: 50 }
  ];

  async function createGrid(locale?: WeGridLocale): Promise<void> {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [WeGridComponent],
      providers: locale ? [{ provide: WE_GRID_LOCALE, useValue: locale }] : []
    }).compileComponents();
    fixture = TestBed.createComponent(WeGridComponent<CityRow>);
    document.body.appendChild(fixture.nativeElement);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('gridKey', 'spec-turkish-grid');
    fixture.componentRef.setInput('headerFilterMode', 'operator');
    fixture.componentRef.setInput('columns', [
      { field: 'code', header: 'Kod' },
      { field: 'city', header: 'Şehir' },
      { field: 'amount', header: 'Tutar', type: 'currency' }
    ] as WeGridColumnDef<CityRow>[]);
    fixture.componentRef.setInput('filterRow', true);
    fixture.componentRef.setInput('grouping', true);
    fixture.componentRef.setInput('data', rows);
    fixture.detectChanges();
  }

  afterEach(() => fixture.nativeElement.remove());

  function column(field: string): WeGridInternalColumn<CityRow> {
    return component.internalColumns.find((c) => c.field === field)!;
  }

  function groupBy(field: string): void {
    (component as unknown as WithMenuAction).handleMenuAction({ type: 'group-by', field });
  }

  it('sorts group headers in Turkish alphabetical order', async () => {
    await createGrid(weGridLocaleTr);
    groupBy('city');
    expect(component.groupedSections!.map((s) => s.label)).toEqual(['Ankara', 'Corum', 'Çanakkale', 'İSTANBUL', 'Sakarya', 'Şanlıurfa']);
  });

  it('keeps the English default ordering unchanged', async () => {
    await createGrid();
    groupBy('city');
    expect(component.groupedSections!.map((s) => s.label)).toEqual(['Ankara', 'Çanakkale', 'Corum', 'İSTANBUL', 'Sakarya', 'Şanlıurfa']);
  });

  it('orders checklist values in Turkish alphabetical order', async () => {
    await createGrid(weGridLocaleTr);
    expect(component.checklistOptionsFor(column('city')).map((o) => o.label)).toEqual([
      'Ankara',
      'Corum',
      'Çanakkale',
      'İSTANBUL',
      'Sakarya',
      'Şanlıurfa'
    ]);
  });

  it('matches "İSTANBUL" when the text filter says "istanbul"', async () => {
    await createGrid(weGridLocaleTr);
    component.setFilterValue(column('city'), 'istanbul');
    expect(component.displayData.map((r) => r.code)).toEqual(['R6']);
  });

  it('formats currency cells with Turkish separators, in lira when the column names no currency', async () => {
    await createGrid(weGridLocaleTr);
    const text = component.formatCell(rows[0], column('amount'));
    expect(text).toContain('1.234,50');
    expect(text).toContain('₺');
  });

  it('still formats in en-US dollars without a locale provider', async () => {
    await createGrid();
    expect(component.formatCell(rows[0], column('amount'))).toBe('$1,234.50');
  });
});

// ─── Checklist values from a provider ─────────────────────────────────
// The 0.3.0 behaviour this builds on — distinct loaded values, the "(Empty)" bucket, ticks surviving
// a page change, the debounced 'in' emit — stays locked by the "checklist header filter" suite above.
describe('WeGridComponent — checklist values from a provider (checklistValuesProvider)', () => {
  interface OrderRow {
    code: string;
    status: number | null;
    amount: number;
  }

  let component: WeGridComponent<OrderRow>;
  let fixture: ComponentFixture<WeGridComponent<OrderRow>>;
  let warn: jasmine.Spy;

  const columns: WeGridColumnDef<OrderRow>[] = [
    { field: 'code', header: 'Code', headerFilterMode: 'checklist', headerFilterSource: 'loaded' },
    { field: 'status', header: 'Status', type: 'number', headerFilterMode: 'checklist', checklistValueLabel: (value) => `Status ${value}` },
    { field: 'amount', header: 'Amount', type: 'number', headerFilterMode: 'checklist', checklistValuesLimit: 5 }
  ];

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [WeGridComponent] }).compileComponents();
    fixture = TestBed.createComponent(WeGridComponent<OrderRow>);
    document.body.appendChild(fixture.nativeElement);
    component = fixture.componentInstance;
    warn = spyOn(console, 'warn');
    fixture.componentRef.setInput('gridKey', 'spec-checklist-provider-grid');
    fixture.componentRef.setInput('columns', columns);
    fixture.componentRef.setInput('data', [{ code: 'A1', status: 1, amount: 10 }]);
    fixture.componentRef.setInput('serverSide', true);
    fixture.componentRef.setInput('filterMode', 'server');
  });

  afterEach(() => fixture.nativeElement.remove());

  function column(field: string): WeGridInternalColumn<OrderRow> {
    return component.internalColumns.find((c) => c.field === field)!;
  }

  function result(values: WeGridChecklistValue[], hasMore = false): WeGridChecklistValuesResult {
    return { values, hasMore };
  }

  /** Clicks the column's funnel — a second call for the same column closes the popover again */
  function open(field: string, provider?: (request: WeGridChecklistValuesRequest) => Observable<WeGridChecklistValuesResult>): WeGridFilterPopoverComponent {
    if (provider) fixture.componentRef.setInput('checklistValuesProvider', provider);
    fixture.detectChanges();
    const anchor = document.createElement('button');
    fixture.nativeElement.appendChild(anchor);
    component.onFilterIconClick(new MouseEvent('click'), column(field), anchor);
    return popoverRef().instance;
  }

  function popoverRef(): ComponentRef<WeGridFilterPopoverComponent> {
    return (component as unknown as WithFilterPopover).filterPopoverComponentRef!;
  }

  function popoverText(): string {
    popoverRef().changeDetectorRef.detectChanges();
    return (popoverRef().location.nativeElement as HTMLElement).textContent ?? '';
  }

  /** A second click on the funnel of the column whose popover is open — closes it */
  function clickFunnelAgain(field: string): void {
    component.onFilterIconClick(new MouseEvent('click'), column(field), document.createElement('button'));
  }

  it('asks for the unsearched list with every other active filter — never the column\'s own — and the limit', () => {
    const provider = jasmine.createSpy('provider').and.returnValue(of(result([{ value: 1 }])));
    fixture.detectChanges();
    component.setChecklistFilter(column('code'), ['A1']);
    component.setChecklistFilter(column('status'), [1]);

    open('status', provider);

    expect(provider).toHaveBeenCalledTimes(1);
    expect(provider.calls.mostRecent().args[0]).toEqual({
      field: 'status',
      search: null,
      filters: [{ field: 'code', operator: 'in', value: ['A1'] }],
      limit: 200
    });
  });

  it('switches a column the provider declines (null) to the operator filter, for good', () => {
    const provider = jasmine.createSpy('provider').and.returnValue(of(null));
    open('amount', provider);

    expect(column('amount').headerFilterMode).toBe('operator');
    expect(popoverRef().instance.column?.headerFilterMode).toBe('operator');
    expect(component.showFilterIcon(column('amount'))).toBeTrue();

    // A layout re-merge keeps the fallback, and the provider is not asked again
    (component as unknown as { handleMenuAction: (action: WeGridMenuAction) => void }).handleMenuAction({ type: 'reset-layout' });
    expect(column('amount').headerFilterMode).toBe('operator');
    (component as unknown as { closeFilterPopover: () => void }).closeFilterPopover();
    open('amount');
    expect(provider).toHaveBeenCalledTimes(1);
  });

  it('labels values by the provider label, then checklistValueLabel, then plain formatting', () => {
    const provider = jasmine
      .createSpy('provider')
      .and.callFake((request: WeGridChecklistValuesRequest) =>
        of(request.field === 'status' ? result([{ value: 2 }, { value: 1, label: 'From the server' }, { value: null }]) : result([{ value: 1234.5 }]))
      );

    let popover = open('status', provider);
    expect(popover.options.map((o) => o.label)).toEqual([component.locale.emptyGroupValue, 'From the server', 'Status 2']);
    expect(popover.options[0].blank).toBeTrue();
    expect(popover.remoteSearch).toBeTrue();

    popover = open('amount');
    expect(provider.calls.mostRecent().args[0].limit).toBe(5);
    expect(popover.options.map((o) => o.label)).toEqual(['1,234.5']);
  });

  it('shows the loading state until the provider answers', () => {
    const response = new Subject<WeGridChecklistValuesResult>();
    const popover = open('status', () => response);

    expect(popover.loading).toBeTrue();
    expect(popover.options).toEqual([]);
    expect(popoverText()).toContain(component.locale.checklistValuesLoading);

    response.next(result([{ value: 1 }]));

    expect(popover.loading).toBeFalse();
    expect(popover.options.map((o) => o.label)).toEqual(['Status 1']);
  });

  it('debounces the search box into one request and cancels the requests it replaced', fakeAsync(() => {
    let cancelled = 0;
    const provider = jasmine
      .createSpy('provider')
      .and.callFake(() => new Observable<WeGridChecklistValuesResult>(() => () => cancelled++));
    const popover = open('status', provider);
    expect(provider).toHaveBeenCalledTimes(1);

    popover.onSearchChange('i');
    tick(100);
    popover.onSearchChange('is');
    tick(100);
    popover.onSearchChange(' ist ');
    tick(299);
    expect(provider).toHaveBeenCalledTimes(1);
    tick(1);

    expect(provider).toHaveBeenCalledTimes(2);
    expect(provider.calls.mostRecent().args[0].search).toBe('ist');
    // The unsearched request was still in flight when typing began — dropped, not left to land late
    expect(cancelled).toBe(1);
  }));

  it('notes a truncated list only when the provider reports more values', () => {
    open('status', () => of(result([{ value: 1 }], true)));
    expect(popoverText()).toContain(component.locale.checklistValuesTruncated(200));

    clickFunnelAgain('status');
    open('status', () => of(result([{ value: 1 }], false)));
    expect(popoverText()).not.toContain(component.locale.checklistValuesTruncated(200));
  });

  it('reports a failed request with a retry button that repeats it', () => {
    let calls = 0;
    const provider = jasmine
      .createSpy('provider')
      .and.callFake(() => (++calls === 1 ? throwError(() => new Error('backend down')) : of(result([{ value: 1 }]))));
    const popover = open('status', provider);

    expect(popover.loadError).toBeTrue();
    expect(popoverText()).toContain(component.locale.checklistValuesError);

    (popoverRef().location.nativeElement.querySelector('.we-grid-filter-popover__retry') as HTMLButtonElement).click();

    expect(provider).toHaveBeenCalledTimes(2);
    expect(provider.calls.mostRecent().args[0].search).toBeNull();
    expect(popover.loadError).toBeFalse();
    expect(popover.options.map((o) => o.label)).toEqual(['Status 1']);
  });

  it('keeps a ticked value the provider no longer returns, listed and ticked', () => {
    fixture.detectChanges();
    component.setChecklistFilter(column('status'), [9]);

    const popover = open('status', () => of(result([{ value: 1 }])));

    expect(popover.options.map((o) => o.label)).toEqual(['Status 1', 'Status 9']);
    expect(popover.options.filter((o) => popover.isOptionSelected(o)).map((o) => o.label)).toEqual(['Status 9']);
  });

  it('does not pad a search result with ticked values that don\'t match it', fakeAsync(() => {
    fixture.detectChanges();
    component.setChecklistFilter(column('status'), [9]);
    const popover = open('status', (request) => of(result(request.search ? [{ value: 1 }] : [])));

    popover.onSearchChange('1');
    tick(300);

    expect(popover.options.map((o) => o.label)).toEqual(['Status 1']);
    tick(100); // the checklist's own filter emit
  }));

  it('turns the "(Empty)" entry into null in the applied filter', () => {
    const popover = open('status', () => of(result([{ value: null }, { value: 1 }])));
    popover.toggleOption(popover.options[0]);
    popover.applyChecklist();
    expect(component.filterState.get('status')).toEqual({ field: 'status', operator: 'in', value: [null] });
  });

  it('keeps radio behaviour — one value at a time — with a provider', () => {
    fixture.componentRef.setInput(
      'columns',
      columns.map((c) => (c.field === 'status' ? { ...c, headerFilterSelection: 'single' as const } : c))
    );
    const popover = open('status', () => of(result([{ value: 1 }, { value: 2 }])));

    popover.toggleOption(popover.options[0]);
    popover.toggleOption(popover.options[1]);
    popover.applyChecklist();

    expect(component.filterState.get('status')?.value).toEqual([2]);
  });

  it('never calls the provider on a client-filtered grid, and says why once in dev mode', () => {
    fixture.componentRef.setInput('filterMode', 'client');
    const provider = jasmine.createSpy('provider').and.returnValue(of(result([{ value: 7 }])));

    const popover = open('status', provider);

    expect(provider).not.toHaveBeenCalled();
    expect(popover.remoteSearch).toBeFalse();
    expect(popover.options.map((o) => o.label)).toEqual(['1']);
    expect(warn.calls.allArgs().filter((args) => String(args[0]).includes('ignores checklistValuesProvider')).length).toBe(1);
  });

  it("leaves a column declared headerFilterSource: 'loaded' on the loaded rows while the others use the provider", () => {
    const provider = jasmine.createSpy('provider').and.returnValue(of(result([{ value: 1 }])));

    let popover = open('code', provider);
    expect(provider).not.toHaveBeenCalled();
    expect(popover.options.map((o) => o.label)).toEqual(['A1']);

    popover = open('status');
    expect(provider).toHaveBeenCalledTimes(1);
    expect(popover.remoteSearch).toBeTrue();
  });

  it('without a provider on a server-filtered grid, warns once and says the list is the loaded page only', () => {
    const popover = open('status');

    expect(popover.remoteSearch).toBeFalse();
    expect(popover.pageOnlyHint).toBeTrue();
    expect(popoverText()).toContain(component.locale.onlyThisPageSearched);

    clickFunnelAgain('status');
    open('status');
    expect(warn.calls.allArgs().filter((args) => String(args[0]).includes("'status'")).length).toBe(1);
  });

  it('keeps a client-side checklist without a provider as it was — same options, no hint, no warning, no extra markup', () => {
    fixture.componentRef.setInput('serverSide', false);
    fixture.componentRef.setInput('filterMode', 'auto');

    const popover = open('status');

    expect(popover.options).toEqual(component.checklistOptionsFor(column('status')));
    expect(popover.remoteSearch).toBeFalse();
    expect(popover.pageOnlyHint).toBeFalse();
    expect(warn).not.toHaveBeenCalled();
    popoverRef().changeDetectorRef.detectChanges();
    expect(popoverRef().location.nativeElement.querySelector('.we-grid-filter-popover__status')).toBeNull();
  });

  it('leaves a provider-backed list alone when the page changes', () => {
    const popover = open('status', () => of(result([{ value: 7 }])));

    fixture.componentRef.setInput('data', [{ code: 'Z9', status: 3, amount: 1 }]);
    fixture.detectChanges();

    expect(popover.options.map((o) => o.label)).toEqual(['Status 7']);
  });

  it('drops a pending request when the popover closes', () => {
    const response = new Subject<WeGridChecklistValuesResult>();
    open('status', () => response);
    expect(response.observed).toBeTrue();

    clickFunnelAgain('status');

    expect(response.observed).toBeFalse();
  });
});

describe('WeGridComponent — column types, formatter and the default checklist', () => {
  interface ProductRow {
    sku: string;
    email: string;
    site: string;
    priceKurus: number;
    discount: number;
    actions?: string;
  }

  let component: WeGridComponent<ProductRow>;
  let fixture: ComponentFixture<WeGridComponent<ProductRow>>;

  const columns: WeGridColumnDef<ProductRow>[] = [
    { field: 'sku', header: 'SKU', formatter: (v, row) => `#${v}${row ? '' : ' (no row)'}` },
    { field: 'email', header: 'E-mail', type: 'email' },
    { field: 'site', header: 'Site', type: 'url' },
    { field: 'priceKurus', header: 'Price', type: 'currency', minorUnits: true, summary: 'sum' },
    { field: 'discount', header: 'Discount', type: 'percent' },
    { field: 'actions', header: '', type: 'custom' }
  ];

  const rows: ProductRow[] = [
    { sku: 'A1', email: 'ada@example.com', site: 'example.com', priceKurus: 12345, discount: 0.1 },
    { sku: 'B2', email: 'bob@example.org', site: 'https://example.org', priceKurus: 500, discount: 0.25 }
  ];

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [WeGridComponent],
      providers: [{ provide: WE_GRID_LOCALE, useValue: weGridLocaleTr }]
    }).compileComponents();
    fixture = TestBed.createComponent(WeGridComponent<ProductRow>);
    document.body.appendChild(fixture.nativeElement);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('gridKey', 'spec-types-grid');
    fixture.componentRef.setInput('columns', columns);
    fixture.componentRef.setInput('data', rows);
    fixture.componentRef.setInput('trackByField', 'sku');
  });

  afterEach(() => fixture.nativeElement.remove());

  function col(field: string): WeGridInternalColumn<ProductRow> {
    return component.internalColumns.find((c) => c.field === field)!;
  }

  it('gives every filterable non-custom column a checklist funnel by default, filter row off', () => {
    fixture.detectChanges();
    expect(component.internalColumns.map((c) => c.headerFilterMode)).toEqual([
      'checklist',
      'checklist',
      'checklist',
      'checklist',
      'checklist',
      'operator'
    ]);
    expect(fixture.nativeElement.querySelectorAll('.we-grid__th-filter-btn').length).toBe(5);
  });

  it('goes back to the operator popover and no funnel with headerFilterMode="operator"', () => {
    fixture.componentRef.setInput('headerFilterMode', 'operator');
    fixture.detectChanges();
    expect(component.internalColumns.every((c) => c.headerFilterMode === 'operator')).toBeTrue();
    expect(fixture.nativeElement.querySelectorAll('.we-grid__th-filter-btn').length).toBe(0);
  });

  it('switches the columns over when headerFilterMode changes at runtime', () => {
    fixture.detectChanges();
    fixture.componentRef.setInput('headerFilterMode', 'operator');
    fixture.detectChanges();
    expect(col('email').headerFilterMode).toBe('operator');
  });

  it('renders minor-unit money, percentages and formatter output', () => {
    fixture.detectChanges();
    expect(component.formatCell(rows[0], col('priceKurus'))).toBe('₺123,45');
    expect(component.formatCell(rows[1], col('discount'))).toBe('%25');
    expect(component.formatCell(rows[0], col('sku'))).toBe('#A1');
    expect(component.summaryCellText(col('priceKurus'))).toContain('₺128,45');
  });

  it('labels checklist values through the formatter, without a row', () => {
    fixture.detectChanges();
    expect(component.checklistOptionsFor(col('priceKurus')).map((o) => o.label)).toContain('₺5,00');
  });

  it('renders email and url cells as safe links', () => {
    fixture.detectChanges();
    const links = Array.from(fixture.nativeElement.querySelectorAll('a.we-grid__cell-link')) as HTMLAnchorElement[];
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      'mailto:ada@example.com',
      'https://example.com',
      'mailto:bob@example.org',
      'https://example.org'
    ]);
    const site = links[1];
    expect(site.getAttribute('target')).toBe('_blank');
    expect(site.getAttribute('rel')).toBe('noopener noreferrer');
    expect(links[0].getAttribute('target')).toBeNull();
  });

  it('takes a typed filter value in major units and keeps and emits it in minor units', fakeAsync(() => {
    fixture.componentRef.setInput('headerFilterMode', 'operator');
    fixture.componentRef.setInput('filterRow', true);
    fixture.componentRef.setInput('filterMode', 'server');
    fixture.componentRef.setInput('filterDebounceMs', 0);
    fixture.detectChanges();
    const emitted: WeGridFilterChangeEvent[] = [];
    component.filterChange.subscribe((e) => emitted.push(e));

    component.setFilterOperator(col('priceKurus'), 'gt');
    component.setFilterValue(col('priceKurus'), 100.5);
    tick(0);

    expect(component.filterState.get('priceKurus')?.value).toBe(10050);
    expect(component.filterInputNumber(col('priceKurus'), 'value')).toBe(100.5);
    expect(emitted[emitted.length - 1][0]).toEqual({ field: 'priceKurus', operator: 'gt', value: 10050, value2: undefined });
  }));

  it('filters a percent column on the percentage the user typed', () => {
    fixture.componentRef.setInput('headerFilterMode', 'operator');
    fixture.componentRef.setInput('filterRow', true);
    fixture.detectChanges();
    component.setFilterOperator(col('discount'), 'gt');
    component.setFilterValue(col('discount'), 20);
    expect(component.filterState.get('discount')?.value).toBe(0.2);
    expect(component.displayData.map((r) => r.sku)).toEqual(['B2']);
  });
});

describe('WeGridComponent — saved views', () => {
  interface ViewRow {
    code: string;
    city: string;
    total: number;
  }

  let component: WeGridComponent<ViewRow>;
  let fixture: ComponentFixture<WeGridComponent<ViewRow>>;

  const columns: WeGridColumnDef<ViewRow>[] = [
    { field: 'code', header: 'Code' },
    { field: 'city', header: 'City', headerFilterMode: 'operator' },
    { field: 'total', header: 'Total', type: 'number' }
  ];

  const rows: ViewRow[] = [
    { code: 'A1', city: 'Ankara', total: 10 },
    { code: 'B2', city: 'Izmir', total: 30 },
    { code: 'C3', city: 'Ankara', total: 20 }
  ];

  function create(): void {
    fixture = TestBed.createComponent(WeGridComponent<ViewRow>);
    document.body.appendChild(fixture.nativeElement);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('gridKey', 'spec-views-grid');
    fixture.componentRef.setInput('columns', columns);
    fixture.componentRef.setInput('data', rows);
    fixture.componentRef.setInput('savedViews', true);
    fixture.componentRef.setInput('grouping', true);
  }

  const col = (field: string) => component.internalColumns.find((c) => c.field === field)!;
  type WithMenuAction = { handleMenuAction: (action: WeGridMenuAction) => void };

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [WeGridComponent] }).compileComponents();
    create();
  });

  afterEach(() => fixture.nativeElement.remove());

  it('saves the filters, sort, grouping and hidden columns, and applying the view brings them back', () => {
    fixture.detectChanges();
    component.setFilterValue(col('city'), 'ank');
    component.onHeaderLabelClick(col('total'));
    (component as unknown as WithMenuAction).handleMenuAction({ type: 'hide-column', field: 'code' });
    (component as unknown as WithMenuAction).handleMenuAction({ type: 'group-by', field: 'city' });
    component.saveCurrentView('Ankara by total');

    component.clearAllFilters();
    component.onHeaderLabelClick(col('total'));
    component.onHeaderLabelClick(col('total'));
    component.clearGrouping();
    (component as unknown as WithMenuAction).handleMenuAction({ type: 'show-all-columns' });
    expect(component.displayData.length).toBe(3);

    component.applyView(component.views[0]);

    expect(component.displayData.map((r) => r.code)).toEqual(['A1', 'C3']);
    expect(component.currentSort).toEqual({ field: 'total', direction: 'asc' });
    expect(component.groupField).toBe('city');
    expect(col('code').visible).toBeFalse();
    expect(component.activeViewName).toBe('Ankara by total');
  });

  it('keeps views in their own store record, so they survive a page reload and a layout reset', () => {
    fixture.detectChanges();
    component.saveCurrentView('First');
    expect(JSON.parse(localStorage.getItem('we-grid-layout:spec-views-grid::views')!).views[0].name).toBe('First');

    (component as unknown as WithMenuAction).handleMenuAction({ type: 'reset-layout' });
    fixture.nativeElement.remove();
    create();
    fixture.detectChanges();

    expect(component.views.map((v) => v.name)).toEqual(['First']);
  });

  it('replaces a view saved again under the same name, and deletes one', () => {
    fixture.detectChanges();
    component.saveCurrentView('Mine');
    component.setFilterValue(col('city'), 'izm');
    component.saveCurrentView('Mine');
    expect(component.views.length).toBe(1);
    expect(component.views[0].filters?.[0].value).toBe('izm');

    component.deleteView('Mine');
    expect(component.views).toEqual([]);
    expect(component.activeViewName).toBeNull();
  });

  it('drops what no longer fits the columns when a view is applied', () => {
    fixture.detectChanges();
    component.applyView({
      name: 'Old',
      columns: [{ field: 'gone', visible: true, order: 0, pinned: null }],
      sort: { field: 'gone', direction: 'asc' },
      filters: [
        { field: 'gone', operator: 'contains', value: 'x' },
        { field: 'total', operator: 'contains', value: '1' },
        { field: 'city', operator: 'contains', value: 'izm' }
      ],
      groupField: 'gone'
    });

    expect(Array.from(component.filterState.keys())).toEqual(['city']);
    expect(component.currentSort).toBeNull();
    expect(component.groupField).toBeNull();
    expect(component.internalColumns.map((c) => c.field)).toEqual(['code', 'city', 'total']);
  });

  it('tells a server-side screen about the new sort and filters at once', () => {
    fixture.componentRef.setInput('serverSide', true);
    fixture.detectChanges();
    const sorts: unknown[] = [];
    const filters: WeGridFilterChangeEvent[] = [];
    component.sortChange.subscribe((e) => sorts.push(e));
    component.filterChange.subscribe((e) => filters.push(e));

    component.applyView({
      name: 'Server',
      columns: [],
      sort: { field: 'total', direction: 'desc' },
      filters: [{ field: 'city', operator: 'contains', value: 'ank' }]
    });

    expect(sorts).toEqual([{ field: 'total', direction: 'desc' }]);
    expect(filters.length).toBe(1);
    expect(filters[0].resetPage).toBeTrue();
  });

  it('emits the view and a token that decodes back to it when viewShare is bound', () => {
    fixture.detectChanges();
    const shared: WeGridViewShareEvent[] = [];
    component.viewShare.subscribe((e) => shared.push(e));
    component.saveCurrentView('Shared');

    component.shareView(component.views[0]);

    expect(weGridDecodeView(shared[0].token)).toEqual(component.views[0]);
  });

  it('offers the view a shared link carries and applies it only on Apply', async () => {
    const view: WeGridSavedView = {
      name: 'From a link',
      columns: [{ field: 'city', visible: true, order: 1, pinned: null, headerOverride: 'Town' }],
      filters: [{ field: 'city', operator: 'equals', value: 'Izmir' }]
    };
    const original = window.location.href;
    const url = new URL(original);
    url.searchParams.set(weGridViewParamName('spec-views-grid'), weGridEncodeView(view));
    window.history.replaceState(null, '', url.toString());
    try {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(component.displayData.length).toBe(3);
      expect(component.activeViewName).toBeNull();
      const banner = fixture.nativeElement.querySelector('.we-grid__shared-view') as HTMLElement;
      expect(banner.textContent).toContain('From a link');
      expect(component.pendingSharedViewDetails).toEqual(['Filters: City: Izmir', 'Renamed headers: City → Town']);

      component.applySharedView();
      fixture.detectChanges();
      expect(component.displayData.map((r) => r.code)).toEqual(['B2']);
      expect(component.activeViewName).toBe('From a link');
      expect(component.newViewName).toBe('From a link');
      expect(fixture.nativeElement.querySelector('.we-grid__shared-view')).toBeNull();
    } finally {
      window.history.replaceState(null, '', original);
    }
  });

  it('measures the width a header needs to show its whole label', () => {
    fixture.detectChanges();
    const short = component.headerFitWidth('city')!;
    component.applyView({ name: 'Long', columns: [{ field: 'city', visible: true, order: 1, pinned: null, headerOverride: 'A much longer city header' }] });
    fixture.detectChanges();
    expect(short).toBeGreaterThan(40);
    expect(component.headerFitWidth('city')!).toBeGreaterThan(short + 60);
    expect(component.headerFitWidth('nope')).toBeNull();
  });

  it('leaves the grid as it was when a shared view is ignored', async () => {
    const view: WeGridSavedView = { name: 'Ignored', columns: [], filters: [{ field: 'city', operator: 'equals', value: 'Izmir' }] };
    const original = window.location.href;
    const url = new URL(original);
    url.searchParams.set(weGridViewParamName('spec-views-grid'), weGridEncodeView(view));
    window.history.replaceState(null, '', url.toString());
    try {
      fixture.detectChanges();
      await fixture.whenStable();
      component.dismissSharedView();
      expect(component.pendingSharedView).toBeNull();
      expect(component.displayData.length).toBe(3);
      expect(component.filterState.size).toBe(0);
    } finally {
      window.history.replaceState(null, '', original);
    }
  });

  it('renders the Views panel with the saved views', () => {
    fixture.detectChanges();
    component.saveCurrentView('Panel view');
    component.toggleViewsPanel();
    fixture.detectChanges();

    const panel = fixture.nativeElement.querySelector('.we-grid__views-panel') as HTMLElement;
    expect(panel.textContent).toContain('Panel view');
    (panel.querySelector('.we-grid__views-apply') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.we-grid__views-panel')).toBeNull();
  });
});


describe('WeGridComponent rowContextMenu', () => {
  let component: WeGridComponent<Row>;
  let fixture: ComponentFixture<WeGridComponent<Row>>;
  const rows: Row[] = [
    { code: 'A1', name: 'Product A' },
    { code: 'B2', name: 'Product B' },
    { code: 'C3', name: 'Product C' }
  ];

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [WeGridComponent] }).compileComponents();
    fixture = TestBed.createComponent(WeGridComponent<Row>);
    document.body.appendChild(fixture.nativeElement);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('gridKey', 'spec-row-menu-grid');
    fixture.componentRef.setInput('columns', [
      { field: 'code', header: 'Code' },
      { field: 'name', header: 'Name' }
    ]);
    fixture.componentRef.setInput('data', rows);
  });

  afterEach(() => {
    fixture.destroy();
    fixture.nativeElement.remove();
  });

  function cell(rowIndex: number, colIndex: number): HTMLElement {
    const tr = fixture.nativeElement.querySelectorAll('tbody tr.we-grid__row')[rowIndex] as HTMLElement;
    return tr.querySelectorAll('td')[colIndex] as HTMLElement;
  }

  function rightClick(target: HTMLElement): MouseEvent {
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 20, clientY: 20 });
    target.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  }

  function menuItems(): HTMLButtonElement[] {
    return Array.from(document.querySelectorAll<HTMLButtonElement>('we-grid-row-menu .we-grid-menu__item'));
  }

  it('leaves the browser menu alone without rowContextMenu', () => {
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('tbody tr.we-grid__row').hasAttribute('tabindex')).toBeFalse();
    const event = rightClick(cell(0, 0));
    expect(event.defaultPrevented).toBeFalse();
    expect(document.querySelector('we-grid-row-menu')).toBeNull();
  });

  it('leaves the browser menu alone when the callback returns nothing', () => {
    fixture.componentRef.setInput('rowContextMenu', () => []);
    fixture.detectChanges();
    expect(rightClick(cell(0, 0)).defaultPrevented).toBeFalse();
    expect(document.querySelector('we-grid-row-menu')).toBeNull();
  });

  it('selects an unselected row first and passes the row, column and selection', () => {
    const calls: { row: Row; field: string | null; selected: Row[] }[] = [];
    fixture.componentRef.setInput('selectable', 'multi');
    fixture.componentRef.setInput('rowContextMenu', (row: Row, ctx: { field: string | null; selectedRows: Row[] }) => {
      calls.push({ row, field: ctx.field, selected: ctx.selectedRows });
      return [{ id: 'print', label: 'Print' }];
    });
    fixture.detectChanges();
    component.toggleRowSelection(rows[0]);

    const event = rightClick(cell(1, 2));
    expect(event.defaultPrevented).toBeTrue();
    expect(calls[0]).toEqual({ row: rows[1], field: 'name', selected: [rows[1]] });
    expect(component.selectedRows).toEqual([rows[1]]);
    expect(menuItems().map((b) => b.textContent?.trim())).toEqual(['Print']);
  });

  it('keeps a multi selection that already holds the row', () => {
    let selected: Row[] = [];
    fixture.componentRef.setInput('selectable', 'multi');
    fixture.componentRef.setInput('rowContextMenu', (_row: Row, ctx: { selectedRows: Row[] }) => {
      selected = ctx.selectedRows;
      return [{ id: 'x', label: 'X' }];
    });
    fixture.detectChanges();
    component.toggleRowSelection(rows[0]);
    component.toggleRowSelection(rows[2]);

    rightClick(cell(2, 1));
    expect(selected).toEqual([rows[0], rows[2]]);
  });

  it('runs the action, emits rowMenuItemClick and closes on a leaf click', () => {
    const action = jasmine.createSpy('action');
    const clicks: string[] = [];
    component.rowMenuItemClick.subscribe((e) => clicks.push(`${e.item.id}:${e.row.code}`));
    fixture.componentRef.setInput('rowContextMenu', () => [
      { id: 'view', label: 'View', action },
      { id: 'delete', label: 'Delete', danger: true, separatorBefore: true },
      { id: 'off', label: 'Off', disabled: true }
    ]);
    fixture.detectChanges();

    rightClick(cell(0, 0));
    expect(document.querySelectorAll('we-grid-row-menu .we-grid-menu__divider').length).toBe(1);
    expect(menuItems()[1].classList).toContain('we-grid-menu__item--danger');
    expect(menuItems()[2].disabled).toBeTrue();

    menuItems()[0].click();
    expect(action).toHaveBeenCalledTimes(1);
    expect(clicks).toEqual(['view:A1']);
    expect(document.querySelector('we-grid-row-menu')).toBeNull();
  });

  it('opens children in place and emits the child', () => {
    const clicks: string[] = [];
    component.rowMenuItemClick.subscribe((e) => clicks.push(e.item.id));
    fixture.componentRef.setInput('rowContextMenu', () => [
      { id: 'print', label: 'Print', children: [{ id: 'invoice', label: 'Invoice' }] }
    ]);
    fixture.detectChanges();

    rightClick(cell(0, 0));
    const parent = menuItems()[0];
    parent.focus();
    parent.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(parent.getAttribute('aria-expanded')).toBe('true');
    const child = menuItems()[1];
    expect(document.activeElement).toBe(child);

    child.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(menuItems().length).toBe(1);
    expect(document.activeElement).toBe(parent);

    parent.click();
    TestBed.inject(ApplicationRef).tick();
    menuItems()[1].click();
    expect(clicks).toEqual(['invoice']);
  });

  it('opens from Shift+F10 on the focused row with no column', () => {
    let field: string | null | undefined;
    fixture.componentRef.setInput('rowContextMenu', (_row: Row, ctx: { field: string | null }) => {
      field = ctx.field;
      return [{ id: 'x', label: 'X' }];
    });
    fixture.detectChanges();
    const tr = fixture.nativeElement.querySelector('tbody tr.we-grid__row') as HTMLElement;
    expect(tr.getAttribute('tabindex')).toBe('-1');
    const event = new KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true, cancelable: true });
    tr.dispatchEvent(event);

    expect(event.defaultPrevented).toBeTrue();
    expect(field).toBeNull();
    expect(document.querySelector('we-grid-row-menu')).not.toBeNull();
  });

  it('falls back to the grouping column menu when the callback returns null', () => {
    fixture.componentRef.setInput('grouping', true);
    fixture.componentRef.setInput('rowContextMenu', () => null);
    fixture.detectChanges();
    rightClick(cell(0, 0));
    expect(document.querySelector('we-grid-row-menu')).toBeNull();
    expect(document.querySelector('we-grid-header-menu')).not.toBeNull();
  });
});
