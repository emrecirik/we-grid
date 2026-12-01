import { Component, ViewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, of } from 'rxjs';
import { WeSheetComponent } from './we-sheet.component';
import { WE_SHEET_STORE, WeSheetData, WeSheetStore } from './we-sheet.model';

class MemorySheetStore implements WeSheetStore {
  saved = new Map<string, WeSheetData>();
  load(key: string): Observable<WeSheetData | null> {
    return of(this.saved.get(key) ?? null);
  }
  save(key: string, data: WeSheetData): Observable<void> {
    this.saved.set(key, data);
    return of(undefined);
  }
}

@Component({
  standalone: true,
  imports: [WeSheetComponent],
  template: `<we-sheet [sheetKey]="key" [rows]="6" [cols]="4" (dataChange)="changes = changes + 1" />`
})
class SheetHostComponent {
  key = 'spec-sheet';
  changes = 0;
  @ViewChild(WeSheetComponent) sheet!: WeSheetComponent;
}

describe('WeSheetComponent', () => {
  let fixture: ComponentFixture<SheetHostComponent>;
  let host: SheetHostComponent;
  let store: MemorySheetStore;
  const sheet = () => host.sheet;
  const el = (): HTMLElement => fixture.nativeElement.querySelector('we-sheet');
  const cellEl = (address: string): HTMLElement => el().querySelector(`[data-cell="${address}"]`)!;
  const text = (address: string) => cellEl(address).textContent!.trim();
  const key = (k: string, init: KeyboardEventInit = {}) => {
    const target = (document.activeElement as HTMLElement) ?? el();
    target.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }));
    fixture.detectChanges();
  };
  const click = (address: string, shiftKey = false) => {
    cellEl(address).dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0, shiftKey }));
    document.dispatchEvent(new MouseEvent('mouseup'));
    fixture.detectChanges();
  };

  beforeEach(() => {
    store = new MemorySheetStore();
    TestBed.configureTestingModule({ imports: [SheetHostComponent], providers: [{ provide: WE_SHEET_STORE, useValue: store }] });
    fixture = TestBed.createComponent(SheetHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders an empty sheet of the requested size', () => {
    expect(el().querySelectorAll('td').length).toBe(24);
    expect(el().querySelector('.we-sheet__name')!.getAttribute('value') ?? (el().querySelector('.we-sheet__name') as HTMLInputElement).value).toBe('A1');
  });

  it('names the active cell to assistive technology', () => {
    const grid = el().querySelector<HTMLElement>('[role="grid"]')!;
    expect(grid.classList).toContain('we-sheet__scroll');
    sheet().select('B3');
    fixture.detectChanges();
    expect(document.getElementById(grid.getAttribute('aria-activedescendant')!)?.getAttribute('data-cell')).toBe('B3');
  });

  it('evaluates formulas and recalculates when an input changes', () => {
    sheet().setCell('A1', '2');
    sheet().setCell('A2', '3');
    sheet().setCell('A3', '=SUM(A1:A2)*10');
    fixture.detectChanges();
    expect(text('A3')).toBe('50');
    sheet().setCell('A1', '7');
    fixture.detectChanges();
    expect(text('A3')).toBe('100');
    sheet().setCell('B1', '=1/0');
    fixture.detectChanges();
    expect(text('B1')).toBe('#DIV/0!');
  });

  it('types into the active cell, commits with Enter and moves down', () => {
    click('B2');
    el().querySelector<HTMLElement>('.we-sheet__scroll')!.focus();
    key('4');
    const editor = el().querySelector<HTMLInputElement>('.we-sheet__editor')!;
    expect(editor.value).toBe('4');
    editor.value = '42';
    editor.dispatchEvent(new Event('input'));
    editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();
    expect(sheet().getValue('B2')).toBe(42);
    expect(sheet().selectionLabel).toBe('B3');
  });

  it('undoes and redoes edits', () => {
    sheet().setCell('A1', 'one');
    sheet().setCell('A1', 'two');
    sheet().undo();
    expect(sheet().getValue('A1')).toBe('one');
    sheet().redo();
    expect(sheet().getValue('A1')).toBe('two');
  });

  it('selects a range with Shift and shows its statistics', () => {
    sheet().setCell('A1', '1');
    sheet().setCell('A2', '2');
    sheet().setCell('A3', '3');
    fixture.detectChanges();
    click('A1');
    click('A3', true);
    expect(sheet().selectionLabel).toBe('A1:A3');
    expect(el().querySelector('.we-sheet__status')!.textContent).toContain('6');
  });

  it('fills down with relative references shifted', () => {
    sheet().setCell('A1', '5');
    sheet().setCell('A2', '6');
    sheet().setCell('B1', '=A1*2');
    sheet().select('B1:B2');
    sheet().fillDown();
    expect(sheet().getData().cells['B2'].v).toBe('=A2*2');
    expect(sheet().getValue('B2')).toBe(12);
  });

  it('keeps text-formatted input as text', () => {
    sheet().select('A1');
    sheet().setFormat('text');
    sheet().setCell('A1', '0012');
    expect(sheet().getValue('A1')).toBe('0012');
    sheet().setCell('A2', "'007");
    expect(sheet().getValue('A2')).toBe('007');
  });

  it('pastes a cut without shifting its references, and only once', () => {
    sheet().setCell('A1', 4);
    sheet().setCell('C1', '=A1');
    sheet().select('C1');
    const scroll = el().querySelector('.we-sheet__scroll')!;
    const data = new DataTransfer();
    scroll.dispatchEvent(new ClipboardEvent('cut', { clipboardData: data, bubbles: true, cancelable: true }));
    sheet().select('C3');
    scroll.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    expect(sheet().getData().cells['C3'].v).toBe('=A1');
    expect(sheet().getData().cells['C1']).toBeUndefined();
  });

  it('merges and centres a range, moves past it and splits it again', () => {
    sheet().setCell('A1', 'Title');
    sheet().setCell('B1', 'gone');
    sheet().select('A1:C1');
    sheet().toggleMerge();
    fixture.detectChanges();
    expect(sheet().getData().merges).toEqual(['A1:C1']);
    expect(sheet().getData().cells['B1']).toBeUndefined();
    expect(cellEl('A1').getAttribute('colspan')).toBe('3');
    expect(cellEl('A1').style.textAlign).toBe('center');
    expect(cellEl('B1')).toBeNull();
    // A click in it selects all of it; → moves past it
    sheet().select('B1');
    expect(sheet().selectionLabel).toBe('A1:C1');
    const scroll = el().querySelector('.we-sheet__scroll')!;
    scroll.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    expect(sheet().selectionLabel).toBe('D1');
    scroll.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }));
    expect(sheet().selectionLabel).toBe('A1:C1');
    // A selection that touches it grows to hold it; sorting it is refused
    sheet().select('B2');
    el().querySelector('.we-sheet__scroll')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', shiftKey: true, bubbles: true, cancelable: true }));
    expect(sheet().selectionLabel).toBe('A1:C2');
    // Pasting over it writes the top-left cell only
    sheet().setCell('A2', 'x');
    sheet().setCell('B2', 'y');
    sheet().select('A2:B2');
    const data = new DataTransfer();
    scroll.dispatchEvent(new ClipboardEvent('copy', { clipboardData: data, bubbles: true, cancelable: true }));
    sheet().select('A1');
    scroll.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    expect(sheet().getValue('A1')).toBe('x');
    expect(sheet().getData().cells['B1']).toBeUndefined();
    sheet().select('A1:C1');
    sheet().toggleMerge();
    fixture.detectChanges();
    expect(sheet().getData().merges).toBeUndefined();
    expect(cellEl('B1')).toBeTruthy();
  });

  it('shows or hides a merge whole when filters hide rows', () => {
    sheet().setData({
      version: 1, rows: 8, cols: 3, headerRow: true, autoFilter: true, filters: { A: ['b'] }, merges: ['B2:B3'],
      cells: { A1: { v: 'K' }, A2: { v: 'a' }, A3: { v: 'b' }, A4: { v: 'b' }, B2: { v: 'M' } }
    });
    fixture.detectChanges();
    expect(cellEl('A3')).toBeTruthy();
    expect(cellEl('A4')).toBeNull();
    expect(cellEl('B2').getAttribute('rowspan')).toBe('2');
    sheet().setData({
      version: 1, rows: 8, cols: 3, headerRow: true, autoFilter: true, filters: { A: ['a'] }, merges: ['B2:B3'],
      cells: { A1: { v: 'K' }, A2: { v: 'a' }, A3: { v: 'b' }, B2: { v: 'M' } }
    });
    fixture.detectChanges();
    expect(cellEl('A2')).toBeNull();
    expect(cellEl('A3')).toBeNull();
  });

  it('freezes panes at the active cell and unfreezes them', () => {
    sheet().setData({ version: 1, rows: 10, cols: 5, widths: { A: 80 }, cells: {} });
    sheet().select('C3');
    sheet().toggleFreezePanes();
    fixture.detectChanges();
    expect(sheet().getData().freeze).toEqual({ rows: 2, cols: 2 });
    expect(cellEl('B5').classList).toContain('we-sheet__cell--frozen-col');
    expect(cellEl('B5').style.left).toBe('calc(80px + 3rem)');
    expect(cellEl('D2').classList).toContain('we-sheet__cell--frozen-row');
    expect(cellEl('D2').style.top).toBe('calc(3.35rem)');
    expect(cellEl('C5').classList).not.toContain('we-sheet__cell--frozen-col');
    // A merge across the frozen edge scrolls; a hidden frozen row leaves no gap
    sheet().setData({ version: 1, rows: 10, cols: 5, cells: {}, freeze: { rows: 2, cols: 2 }, merges: ['B4:C4'] });
    fixture.detectChanges();
    expect(cellEl('B4').classList).not.toContain('we-sheet__cell--frozen-col');
    expect(cellEl('A4').classList).toContain('we-sheet__cell--frozen-col');
    sheet().setData({
      version: 1, rows: 10, cols: 5, headerRow: true, autoFilter: true, filters: { A: ['x'] }, freeze: { rows: 3, cols: 0 },
      cells: { A1: { v: 'K' }, A2: { v: 'x' }, A3: { v: 'y' } }
    });
    fixture.detectChanges();
    expect(cellEl('A3').style.top).toBe('calc(3.35rem)');
    sheet().toggleFreezePanes();
    fixture.detectChanges();
    expect(sheet().getData().freeze).toBeUndefined();
    sheet().toggleFreezeColumn();
    expect(sheet().frozenCols).toBe(1);
  });

  it('wraps long text in the selection and back', () => {
    sheet().setCell('A1', 'a long piece of text that does not fit');
    sheet().select('A1');
    sheet().toggleWrap();
    fixture.detectChanges();
    expect(sheet().getData().cells['A1'].w).toBeTrue();
    expect(cellEl('A1').style.whiteSpace).toBe('normal');
    sheet().toggleWrap();
    expect(sheet().getData().cells['A1'].w).toBeUndefined();
  });

  it('draws borders on the selection and writes them to Excel', () => {
    sheet().select('B2:C3');
    sheet().setBorders('outside');
    fixture.detectChanges();
    const cells = sheet().getData().cells;
    expect([cells['B2'].b, cells['C2'].b, cells['B3'].b, cells['C3'].b]).toEqual(['tl', 'tr', 'bl', 'rb']);
    expect(cellEl('C2').style.borderRightColor).toContain('--we-grid-font-color');
    expect(cellEl('B1').style.borderBottomColor).toContain('--we-grid-font-color');
    expect(cellEl('A2').style.borderRightColor).toContain('--we-grid-font-color');
    sheet().setBorders('none');
    expect(sheet().getData().cells['B2']).toBeUndefined();
    sheet().setBorders('all');
    expect(sheet().getData().cells['C3'].b).toBe('trbl');
  });

  it('keeps merges whole for fill, AutoSum and borders, and edits dates as dates', () => {
    sheet().setData({ version: 1, rows: 6, cols: 4, cells: { A1: { v: 'a' }, B1: { v: 'b' } }, merges: ['A2:B3'] });
    sheet().select('A1:B1');
    sheet().fill({ c1: 0, r1: 0, c2: 1, r2: 3 });
    expect(sheet().getData().cells['B2']).toBeUndefined();
    expect(sheet().getData().cells['A3']).toBeUndefined();
    sheet().setData({ version: 1, rows: 6, cols: 4, cells: { A1: { v: 1 }, A2: { v: 2 } }, merges: ['A3:B3'] });
    sheet().select('A3');
    sheet().autoSum();
    expect(sheet().getData().cells['A3'].v).toBe('=SUM(A1:A2)');
    sheet().setData({ version: 1, rows: 6, cols: 4, cells: {}, merges: ['A1:C1'] });
    sheet().select('A1');
    sheet().setBorders('outside');
    expect(sheet().getData().cells['A1'].b).toBe('trbl');
    sheet().select('D4');
    sheet().setCell('D4', '1/15/2026');
    sheet().select('D4');
    fixture.detectChanges();
    expect(el().querySelector<HTMLInputElement>('.we-sheet__formula')!.value).toBe('01/15/2026');
    sheet().setFormat('number');
    sheet().setCell('D4', '2/1/2026');
    expect(sheet().getData().cells['D4'].f).toBe('date');
  });

  it('pastes values only after Ctrl+Shift+V', () => {
    sheet().setCell('A1', 4);
    sheet().setCell('B1', '=A1*2');
    sheet().select('B1');
    const scroll = el().querySelector('.we-sheet__scroll')!;
    const data = new DataTransfer();
    scroll.dispatchEvent(new ClipboardEvent('copy', { clipboardData: data, bubbles: true, cancelable: true }));
    sheet().select('C2');
    scroll.dispatchEvent(new KeyboardEvent('keydown', { key: 'V', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true }));
    scroll.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    expect(sheet().getData().cells['C2'].v).toBe(8);
    sheet().select('C3');
    scroll.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    expect(sheet().getData().cells['C3'].v).toBe('=B3*2');
  });

  it('refuses to insert rows that would push content off a full sheet', () => {
    sheet().setData({ version: 1, rows: 5000, cols: 2, cells: { A1: { v: 1 }, A5000: { v: 'last' } } });
    sheet().select('A1');
    sheet().insertRows('before');
    expect(sheet().getValue('A5000')).toBe('last');
    expect(sheet().getValue('A1')).toBe(1);
  });

  it('fills by dragging the handle at the selection corner, and down by double-clicking it', () => {
    sheet().setCell('A1', 1);
    sheet().setCell('A2', 2);
    sheet().select('A1:A2');
    fixture.detectChanges();
    const handle = () => el().querySelector<HTMLElement>('.we-sheet__fill')!;
    expect(handle().parentElement!.getAttribute('data-cell')).toBe('A2');
    handle().dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true }));
    cellEl('A4').dispatchEvent(new MouseEvent('mouseenter'));
    fixture.detectChanges();
    expect(cellEl('A3').classList).toContain('we-sheet__cell--fill');
    document.dispatchEvent(new MouseEvent('mouseup'));
    fixture.detectChanges();
    expect(['A3', 'A4'].map((a) => sheet().getValue(a))).toEqual([3, 4]);
    expect(sheet().selectionLabel).toBe('A1:A4');

    sheet().setCell('B1', '=A1*2');
    sheet().select('B1');
    fixture.detectChanges();
    handle().dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(['B2', 'B3', 'B4', 'B5'].map((a) => sheet().getValue(a))).toEqual([4, 6, 8, null]);
  });

  it('filters rows from a header cell and skips the hidden rows with the arrow keys', () => {
    sheet().setData({
      version: 1, rows: 8, cols: 3, headerRow: true, autoFilter: true,
      cells: { A1: { v: 'City' }, A2: { v: 'Izmir' }, A3: { v: 'Ankara' }, A4: { v: 'Izmir' }, A5: { v: 'Bursa' }, B1: { v: 'Qty' }, B2: { v: 1 } }
    });
    fixture.detectChanges();
    const btn = cellEl('A1').querySelector<HTMLElement>('.we-sheet__filter-btn')!;
    expect(btn.getAttribute('aria-label')).toBe('Filter “City”');
    btn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(sheet().filterMenu!.values.map((v) => v.label)).toEqual(['Ankara', 'Bursa', 'Izmir']);
    sheet().filterMenu!.values[1].shown = false;
    sheet().filterMenu!.values[2].shown = false;
    sheet().applyFilter();
    fixture.detectChanges();
    expect(sheet().getData().filters).toEqual({ A: ['Bursa', 'Izmir'] });
    expect(['A2', 'A3', 'A4', 'A5', 'A6'].map((a) => !!cellEl(a))).toEqual([false, true, false, false, true]);
    expect(cellEl('A1').querySelector('.we-sheet__filter-btn--on')).toBeTruthy();
    sheet().select('A1');
    el().querySelector('.we-sheet__scroll')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    el().querySelector('.we-sheet__scroll')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    expect(sheet().selectionLabel).toBe('A6');
    sheet().select('A1:B4');
    expect(el().querySelector('.we-sheet__status')!.textContent).not.toContain('Sum');
    const data = new DataTransfer();
    el().querySelector('.we-sheet__scroll')!.dispatchEvent(new ClipboardEvent('copy', { clipboardData: data, bubbles: true, cancelable: true }));
    expect(data.getData('text/plain')).toBe(['City\tQty', 'Ankara\t'].join('\n'));
    sheet().select('A1');
    el().querySelector('.we-sheet__scroll')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true, cancelable: true }));
    expect(sheet().filterMenu?.col).toBe(0);
    sheet().closeFilter();
    sheet().toggleAutoFilter();
    fixture.detectChanges();
    expect(sheet().getData().filters).toBeUndefined();
    expect(cellEl('A2')).toBeTruthy();
  });

  it('keeps every filter value a full row tall when the list scrolls', () => {
    const cells: Record<string, { v: string }> = { A1: { v: 'Code' } };
    for (let r = 2; r <= 201; r++) cells['A' + r] = { v: 'YS' + r };
    sheet().setData({ version: 1, rows: 201, cols: 1, headerRow: true, autoFilter: true, cells });
    fixture.detectChanges();
    cellEl('A1').querySelector<HTMLElement>('.we-sheet__filter-btn')!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
    const list = el().querySelector<HTMLElement>('.we-sheet__filter-values')!;
    const labels = Array.from(list.querySelectorAll<HTMLElement>('label'));
    expect(labels.length).toBe(200);
    expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
    expect(Math.min(...labels.map((l) => l.offsetHeight))).toBeGreaterThanOrEqual(labels[0].scrollHeight);
  });

  it('keeps hidden rows out of edits, moves and pastes, and moves filters with their column', () => {
    sheet().setData({
      version: 1, rows: 8, cols: 3, headerRow: true, autoFilter: true, filters: { A: ['x'] },
      cells: { A1: { v: 'K' }, A2: { v: 'a' }, A3: { v: 'x' }, A4: { v: 'b' }, B2: { v: '=C2' }, B3: { v: 7 }, B4: { v: '=C4' }, C2: { v: 1 }, C4: { v: 0 } }
    });
    fixture.detectChanges();
    expect(cellEl('A3')).toBeNull();
    // Enter from the editor skips the hidden row
    sheet().select('A2');
    sheet().startEdit('z');
    el().querySelector<HTMLInputElement>('.we-sheet__editor')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(sheet().selectionLabel).toBe('A4');
    // Delete over the range clears the shown rows only; Ctrl+D fills them only
    sheet().select('B2:B4');
    sheet().clearContents();
    expect(sheet().getValue('B3')).toBe(7);
    sheet().setCell('B2', '=C2*2');
    sheet().select('B2:B4');
    sheet().fillDown();
    expect([sheet().getData().cells['B3'].v, sheet().getData().cells['B4'].v]).toEqual([7, '=C4*2']);
    // A filtered copy shifts each row from its own source row
    sheet().select('B2:B4');
    const scroll = el().querySelector('.we-sheet__scroll')!;
    const data = new DataTransfer();
    scroll.dispatchEvent(new ClipboardEvent('copy', { clipboardData: data, bubbles: true, cancelable: true }));
    sheet().toggleAutoFilter();
    sheet().select('C5');
    scroll.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    expect([sheet().getData().cells['C5'].v, sheet().getData().cells['C6'].v]).toEqual(['=D5*2', '=D6*2']);
    // Clear formatting keeps lists and notes
    sheet().setData({ version: 1, rows: 4, cols: 2, cells: { A1: { v: 'a', l: ['a', 'b'], n: 'note', s: { bold: true } } } });
    sheet().select('A1');
    sheet().clearFormatting();
    expect(sheet().getData().cells['A1']).toEqual({ v: 'a', l: ['a', 'b'], n: 'note' });
  });

  it('formats a column range conditionally through the Format panel', () => {
    sheet().setData({ version: 1, rows: 6, cols: 3, headerRow: true, cells: { A1: { v: 'Qty' }, A2: { v: 5 }, A3: { v: 50 }, A4: { v: '=A2*20' } } });
    sheet().select('A2');
    sheet().openFormatPanel();
    fixture.detectChanges();
    expect(sheet().formatPanel?.range).toBe('A2:A4');
    expect(el().querySelector('.we-grid-form__title')!.textContent).toContain('A2:A4');
    expect(el().querySelector('we-grid-format-panel .we-grid-format__flags')).toBeNull();
    sheet().onFormatRulesChange([{ id: 'r1', field: 'A', type: 'condition', operator: 'gt', value: 20, style: { fill: 'green' } }]);
    sheet().closeFormatPanel();
    fixture.detectChanges();
    expect(cellEl('A2').style.background).toBe('');
    expect(cellEl('A3').style.background).toContain('--we-grid-format-green-bg');
    expect(cellEl('A4').style.background).toContain('--we-grid-format-green-bg');
    sheet().setCell('A2', 99);
    fixture.detectChanges();
    expect(cellEl('A2').style.background).toContain('--we-grid-format-green-bg');
    expect(sheet().getData().formats).toEqual([jasmine.objectContaining({ range: 'A2:A4', field: 'A', operator: 'gt' })]);
  });

  it('adds a note to a cell, marks it and shows it on hover', () => {
    sheet().select('B2');
    sheet().openListEditor('note');
    fixture.detectChanges();
    const editor = el().querySelector<HTMLElement>('.we-sheet__list-editor')!;
    expect(editor.getAttribute('aria-label')).toBe('Note…');
    editor.querySelector('textarea')!.value = '  Checked with finance  ';
    editor.querySelector<HTMLButtonElement>('.we-sheet__list-save')!.click();
    fixture.detectChanges();
    expect(sheet().getData().cells['B2'].n).toBe('Checked with finance');
    expect(cellEl('B2').querySelector('.we-sheet__note-mark')).toBeTruthy();
    expect(cellEl('B2').getAttribute('title')).toBe('Checked with finance');
    sheet().saveNote('');
    fixture.detectChanges();
    expect(sheet().getData().cells['B2']).toBeUndefined();
    expect(cellEl('B2').hasAttribute('title')).toBeFalse();
  });

  it('fills a series down from the context menu, for keyboard users', () => {
    sheet().setCell('A1', 5);
    sheet().setCell('A2', 10);
    sheet().select('A1:A4');
    sheet().fillSeries();
    expect(['A3', 'A4'].map((a) => sheet().getValue(a))).toEqual([15, 20]);
  });

  it('gives cells a dropdown list, takes only its choices and picks them from the keyboard', () => {
    sheet().select('A1:A2');
    sheet().openMenu(10, 10);
    fixture.detectChanges();
    sheet().openListEditor();
    fixture.detectChanges();
    const editor = el().querySelector<HTMLElement>('.we-sheet__list-editor')!;
    editor.querySelector('textarea')!.value = ['Open', 'Closed', '', 'open'].join('\n');
    editor.querySelector<HTMLButtonElement>('.we-sheet__list-save')!.click();
    fixture.detectChanges();
    expect(sheet().getData().cells['A2'].l).toEqual(['Open', 'Closed']);

    sheet().select('A1');
    sheet().startEdit('maybe');
    sheet().commitEdit();
    expect(sheet().getValue('A1')).toBeNull();
    sheet().startEdit('closed');
    sheet().commitEdit();
    expect(sheet().getValue('A1')).toBe('Closed');

    fixture.detectChanges();
    expect(cellEl('A1').querySelector('.we-sheet__pick-btn')).toBeTruthy();
    const gridKey = (k: string, init: KeyboardEventInit = {}) => {
      el().querySelector('.we-sheet__scroll')!.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...init }));
      fixture.detectChanges();
    };
    gridKey('ArrowDown', { altKey: true });
    expect(el().querySelectorAll('.we-sheet__picker [role="option"]').length).toBe(2);
    gridKey('ArrowUp');
    gridKey('Enter');
    expect(sheet().getValue('A1')).toBe('Open');
    expect(el().querySelector('.we-sheet__picker')).toBeNull();
  });

  it('sorts the used rows below the header row', () => {
    sheet().setData({ version: 1, rows: 6, cols: 4, headerRow: true, cells: { A1: { v: 'Name' }, A2: { v: 'b' }, A3: { v: 'c' }, A4: { v: 'a' } } });
    sheet().select('A2');
    sheet().sort('asc');
    expect(['A1', 'A2', 'A3', 'A4'].map((a) => sheet().getValue(a))).toEqual(['Name', 'a', 'b', 'c']);
  });

  it('pastes a table copied from another program as typed values', () => {
    sheet().select('B2');
    const data = new DataTransfer();
    data.setData('text/plain', 'x\t1.5\n=B3\t');
    el().querySelector('.we-sheet__scroll')!.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    expect(sheet().getValue('B2')).toBe('x');
    expect(sheet().getValue('C2')).toBe(1.5);
    expect(sheet().getData().cells['B3'].v).toBe('=B3');
    expect(sheet().getValue('B3')).toEqual(jasmine.objectContaining({ code: '#CIRC!' }));
  });

  it('styles the selection from the toolbar and keeps the style in the data', () => {
    sheet().setCell('A1', 'x');
    sheet().select('A1');
    el().querySelector<HTMLButtonElement>('.we-sheet__btn--bold')!.click();
    fixture.detectChanges();
    expect(sheet().getData().cells['A1'].s).toEqual({ bold: true });
    expect(cellEl('A1').style.fontWeight).toBe('600');
  });

  it('saves through the store and restores from it', async () => {
    sheet().setCell('A1', 'kept');
    await new Promise((r) => setTimeout(r, 1000));
    expect(store.saved.get('spec-sheet')?.cells['A1'].v).toBe('kept');
    expect(host.changes).toBeGreaterThan(0);

    const again = TestBed.createComponent(SheetHostComponent);
    again.detectChanges();
    expect(again.componentInstance.sheet.getValue('A1')).toBe('kept');
  });

  it('exports the used range with row 1 as the header', () => {
    sheet().setData({ version: 1, rows: 6, cols: 4, headerRow: true, cells: { A1: { v: 'Qty' }, B1: { v: 'Name' }, A2: { v: 2 }, B2: { v: 'x' }, A3: { v: '=A2*2' } } });
    const table = sheet().buildExportTable();
    expect(table.columns.map((c) => [c.header, c.type])).toEqual([
      ['Qty', 'number'],
      ['Name', 'text']
    ]);
    expect(table.rows.map((r) => r.values)).toEqual([
      [2, 'x'],
      [4, null]
    ]);
  });

  it('hides rows by hand, skips them, and unhides them from a selection around them', () => {
    sheet().setData({ version: 1, rows: 6, cols: 2, merges: ['B3:B4'], cells: { A1: { v: 1 }, A2: { v: 2 }, A3: { v: 3 }, A4: { v: 4 }, B3: { v: 'M' } } });
    fixture.detectChanges();
    sheet().select('A2:A3');
    sheet().hideRows();
    fixture.detectChanges();
    expect(sheet().getData().hidden).toEqual([1, 2]);
    // The merge goes with its top-left row
    expect(['A1', 'A2', 'A3', 'A4', 'A5'].map((a) => !!cellEl(a))).toEqual([true, false, false, false, true]);
    expect(el().querySelectorAll('.we-sheet__rowhead--after-hidden').length).toBe(1);
    sheet().select('A1');
    el().querySelector('.we-sheet__scroll')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    expect(sheet().selectionLabel).toBe('A5');
    sheet().select('A1:A5');
    expect(sheet().selectionHasHiddenRows).toBeTrue();
    sheet().unhideRows();
    fixture.detectChanges();
    expect(sheet().getData().hidden).toBeUndefined();
    expect(!!cellEl('A2')).toBeTrue();
  });

  it('never hides the last rows in view, and hidden rows follow inserted rows', () => {
    sheet().setData({ version: 1, rows: 3, cols: 1, cells: {} });
    fixture.detectChanges();
    sheet().select('A1:A3');
    expect(sheet().canHideRows).toBeFalse();
    sheet().hideRows();
    expect(sheet().getData().hidden).toBeUndefined();
    sheet().select('A3');
    sheet().hideRows();
    sheet().select('A1');
    sheet().insertRows('before');
    expect(sheet().getData().hidden).toEqual([3]);
  });

  it('hides columns by hand, skips them with the arrow keys, and unhides them', () => {
    sheet().setData({ version: 1, rows: 3, cols: 5, merges: ['A3:C3'], cells: { A1: { v: 1 }, B1: { v: 2 }, C1: { v: 3 }, D1: { v: 4 }, A3: { v: 'wide' } } });
    fixture.detectChanges();
    sheet().select('B1:C1');
    sheet().hideColumns();
    fixture.detectChanges();
    expect(sheet().getData().hiddenColumns).toEqual(['B', 'C']);
    expect(['A1', 'B1', 'C1', 'D1'].map((a) => !!cellEl(a))).toEqual([true, false, false, true]);
    expect(cellEl('A3').getAttribute('colspan')).toBe('1');
    expect(el().querySelectorAll('.we-sheet__colhead--after-hidden').length).toBe(1);
    sheet().select('A1');
    el().querySelector('.we-sheet__scroll')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    expect(sheet().selectionLabel).toBe('D1');
    sheet().select('A1');
    sheet().insertColumns('after');
    expect(sheet().getData().hiddenColumns).toEqual(['C', 'D']);
    sheet().select('A1:E1');
    expect(sheet().selectionHasHiddenColumns).toBeTrue();
    sheet().unhideColumns();
    expect(sheet().getData().hiddenColumns).toBeUndefined();
    // Hiding a merge's first column leaves its other columns drawn
    sheet().select('A1');
    sheet().hideColumns();
    fixture.detectChanges();
    expect(cellEl('A3')).toBeNull();
    expect(!!cellEl('B3') && !!cellEl('C3')).toBeTrue();
  });

  it('copies a cell\'s look onto the next mouse selection with the format painter', () => {
    sheet().setData({ version: 1, rows: 3, cols: 3, cells: { A1: { v: 1, s: { bold: true, fill: 'yellow' }, f: 'percent', d: 1, b: 'tb' }, B1: { v: 2, a: 'center', n: 'keep' }, B2: { v: 3 } } });
    fixture.detectChanges();
    sheet().select('A1');
    sheet().toggleFormatPainter();
    fixture.detectChanges();
    expect(el().querySelector('[aria-label^="Format painter"]')!.getAttribute('aria-pressed')).toBe('true');
    cellEl('B1').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
    cellEl('B2').dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    document.dispatchEvent(new MouseEvent('mouseup'));
    fixture.detectChanges();
    const cells = sheet().getData().cells;
    expect(cells['B1']).toEqual({ v: 2, n: 'keep', s: { bold: true, fill: 'yellow' }, f: 'percent', d: 1, b: 'tb' });
    expect(cells['B2']).toEqual({ v: 3, s: { bold: true, fill: 'yellow' }, f: 'percent', d: 1, b: 'tb' });
    expect(sheet().painter).toBeNull();
    // A row picked by its number gets it too
    sheet().toggleFormatPainter();
    sheet().onRowHeaderClick(new MouseEvent('click'), 2);
    expect(sheet().getData().cells['C3']?.b).toBe('tb');
    sheet().toggleFormatPainter();
    el().querySelector('.we-sheet__scroll')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    expect(sheet().painter).toBeNull();
  });

  it('puts today\'s date in the active cell with Ctrl+;', () => {
    sheet().select('B2');
    el().querySelector('.we-sheet__scroll')!.dispatchEvent(new KeyboardEvent('keydown', { key: ';', ctrlKey: true, bubbles: true, cancelable: true }));
    const cell = sheet().getData().cells['B2'];
    const now = new Date();
    expect(cell.f).toBe('date');
    expect(cell.v).toBe(Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(1899, 11, 30)) / 86400000));
    // A dropdown-list cell refuses it
    sheet().setData({ version: 1, rows: 2, cols: 2, cells: { A1: { l: ['Yes', 'No'] } } });
    sheet().select('A1');
    sheet().insertToday();
    expect(sheet().getData().cells['A1']).toEqual({ l: ['Yes', 'No'] });
    expect(sheet().notice).toBe(sheet().locale.sheetListInvalid);
  });

  it('removes duplicate rows under the header, ignoring case, and says how many', () => {
    sheet().setData({ version: 1, rows: 6, cols: 2, headerRow: true, cells: { A1: { v: 'City' }, A2: { v: 'Izmir' }, A3: { v: 'izmir' }, A4: { v: 'Bursa' }, A5: { v: 'Izmir' } } });
    fixture.detectChanges();
    sheet().select('A1');
    sheet().removeDuplicates();
    fixture.detectChanges();
    const cells = sheet().getData().cells;
    expect(['A1', 'A2', 'A3', 'A4'].map((a) => cells[a]?.v)).toEqual(['City', 'Izmir', 'Bursa', undefined]);
    expect(sheet().notice).toBe('2 duplicate rows removed');
    sheet().undo();
    expect(sheet().getData().cells['A5']?.v).toBe('Izmir');
  });

  it('puts the time now in the active cell with Ctrl+Shift+: and edits it as typed', () => {
    sheet().select('A1');
    el().querySelector('.we-sheet__scroll')!.dispatchEvent(new KeyboardEvent('keydown', { key: ':', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true }));
    const cell = sheet().getData().cells['A1'];
    expect(cell.f).toBe('time');
    expect(cell.v as number).toBeGreaterThanOrEqual(0);
    expect(cell.v as number).toBeLessThan(1);
    sheet().setCell('B1', '7:05');
    sheet().select('B1');
    fixture.detectChanges();
    expect(sheet().barText).toBe('7:05');
  });

  it('repeats a copied pattern of looks with the format painter', () => {
    sheet().setData({ version: 1, rows: 3, cols: 4, cells: { A1: { s: { bold: true } }, B1: { s: { italic: true } }, A3: { v: 1 }, D3: { v: 4 } } });
    sheet().select('A1:B1');
    sheet().toggleFormatPainter();
    sheet().select('A3:D3');
    sheet().applyFormatPainter();
    const cells = sheet().getData().cells;
    expect(['A3', 'B3', 'C3', 'D3'].map((a) => cells[a]?.s)).toEqual([{ bold: true }, { italic: true }, { bold: true }, { italic: true }]);
    expect(cells['D3'].v).toBe(4);
  });

  it('leaves hidden rows and columns out of Find', () => {
    sheet().setData({ version: 1, rows: 3, cols: 3, hidden: [1], hiddenColumns: ['C'], cells: { A1: { v: 'x' }, A2: { v: 'x' }, C1: { v: 'x' } } });
    fixture.detectChanges();
    sheet().openFind();
    sheet().onFindInput('x');
    expect(sheet().findMatches).toEqual([{ col: 0, row: 0 }]);
  });

  it('sets a row height by dragging the row number\'s edge and resets it with a double-click', () => {
    fixture.detectChanges();
    const handle = el().querySelectorAll<HTMLElement>('.we-sheet__row-resize')[1];
    handle.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientY: 100 }));
    document.dispatchEvent(new MouseEvent('mousemove', { clientY: 130 }));
    document.dispatchEvent(new MouseEvent('mouseup'));
    fixture.detectChanges();
    const h = sheet().getData().heights!['2'];
    expect(h).toBeGreaterThan(40);
    expect(cellEl('A2').style.height).toBe(`${h}px`);
    handle.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(sheet().getData().heights).toBeUndefined();
  });

  it('asks before sorting a block with data beside it, and sorts as answered', () => {
    const data: WeSheetData = { version: 1, rows: 4, cols: 3, cells: { A1: { v: 'b' }, B1: { v: 2 }, A2: { v: 'c' }, B2: { v: 3 }, A3: { v: 'a' }, B3: { v: 1 } } };
    sheet().setData(data);
    sheet().select('A1:A3');
    sheet().sort('asc');
    fixture.detectChanges();
    expect(sheet().expandPrompt).not.toBeNull();
    expect(el().querySelector('[role="alertdialog"]')).toBeTruthy();
    sheet().answerExpand(true);
    expect(['A1', 'A2', 'A3', 'B1', 'B2', 'B3'].map((a) => sheet().getValue(a))).toEqual(['a', 'b', 'c', 1, 2, 3]);
    // Keeping the selection sorts the block alone; cancelling leaves the sheet as it is
    sheet().setData(data);
    sheet().select('A1:A3');
    sheet().sort('asc');
    sheet().answerExpand(false);
    expect(['A1', 'B1'].map((a) => sheet().getValue(a))).toEqual(['a', 2]);
    sheet().setData(data);
    sheet().select('A1:A3');
    sheet().sort('asc');
    sheet().answerExpand(null);
    expect(sheet().getValue('A1')).toBe('b');
    expect(sheet().expandPrompt).toBeNull();
  });

  it('splits text into columns at the chosen delimiter', () => {
    sheet().setData({ version: 1, rows: 3, cols: 2, cells: { A1: { v: 'Ada;12;2026-01-15' }, A2: { v: 'plain' }, A3: { v: 'Bo;7' } } });
    sheet().select('A1:A3');
    sheet().openTextToColumns();
    fixture.detectChanges();
    expect(el().querySelector('.we-sheet__split')).toBeTruthy();
    sheet().textToColumns(';');
    const cells = sheet().getData().cells;
    expect(cells['A1'].v).toBe('Ada');
    expect(cells['B1'].v).toBe(12);
    expect(cells['C1'].f).toBe('date');
    expect(cells['A2'].v).toBe('plain');
    expect([cells['A3'].v, cells['B3'].v]).toEqual(['Bo', 7]);
    expect(sheet().getData().cols).toBe(3);
    expect(sheet().splitDialog).toBeNull();    // Writing over cells that hold something asks first
    sheet().setData({ version: 1, rows: 1, cols: 2, cells: { A1: { v: 'x,y' }, B1: { v: 'keep' } } });
    sheet().select('A1');
    sheet().textToColumns(',');
    expect(sheet().replacePrompt).not.toBeNull();
    expect(sheet().getValue('B1')).toBe('keep');
    sheet().answerReplace(true);
    expect(sheet().getValue('B1')).toBe('y');
  });

  it('names cells from the name box, uses the name in formulas and goes to it', () => {
    sheet().setData({ version: 1, rows: 4, cols: 3, cells: { B1: { v: 2 }, B2: { v: 5 }, C1: { v: '=SUM(Total)*2' } } });
    fixture.detectChanges();
    const box = el().querySelector<HTMLInputElement>('.we-sheet__name')!;
    sheet().select('B1:B2');
    box.value = 'Total';
    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(sheet().getData().names).toEqual({ Total: '$B$1:$B$2' });
    expect(sheet().getValue('C1')).toBe(14);
    sheet().select('A4');
    box.value = 'total';
    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(sheet().selectionLabel).toBe('B1:B2');
    box.value = 'not a name';
    box.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(sheet().notice).toBe(sheet().locale.sheetNameInvalid);
    sheet().openNames();
    fixture.detectChanges();
    expect(el().querySelector('.we-sheet__names')!.textContent).toContain('$B$1:$B$2');
    sheet().removeName('Total');
    expect(sheet().getData().names).toBeUndefined();
    expect(sheet().getValue('C1')).not.toBe(14);
  });
});
