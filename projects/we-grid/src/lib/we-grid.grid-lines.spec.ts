import { Component, ViewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, of } from 'rxjs';
import { WeGridComponent } from './we-grid.component';
import { WeGridColumnDef } from './models/we-grid-column.model';
import { WeGridMenuAction } from './models/we-grid-menu-action.model';
import { WE_GRID_LAYOUT_STORE, WeGridLayout, WeGridLayoutStore } from './models/we-grid-layout.model';
import { weGridLocaleEn } from './models/we-grid-locale.model';
import { mergeGridLayout } from './services/we-grid-layout-merge';
import { weGridDecodeView, weGridEncodeView } from './services/we-grid-view.util';
import { WeGridHeaderMenuComponent } from './we-grid-header-menu/we-grid-header-menu.component';

interface Row {
  id: string;
  name: string;
}

class MemoryStore implements WeGridLayoutStore {
  readonly layouts = new Map<string, WeGridLayout>();
  load(key: string): Observable<WeGridLayout | null> {
    return of(this.layouts.get(key) ?? null);
  }
  save(key: string, layout: WeGridLayout): Observable<void> {
    this.layouts.set(key, layout);
    return of(undefined);
  }
  reset(key: string): Observable<void> {
    this.layouts.delete(key);
    return of(undefined);
  }
}

@Component({
  standalone: true,
  imports: [WeGridComponent],
  template: `<we-grid [gridKey]="gridKey" [columns]="columns" [data]="data" trackByField="id" [serverSide]="serverSide" (filterChange)="loads = loads + 1" />`
})
class LinesHostComponent {
  @ViewChild(WeGridComponent) grid!: WeGridComponent<Row>;
  gridKey = 'lines-a';
  serverSide = false;
  loads = 0;
  columns: WeGridColumnDef<Row>[] = [{ field: 'name', header: 'Name', width: 120 }];
  data: Row[] = [
    { id: 'a', name: 'Alpha' },
    { id: 'b', name: 'Beta' }
  ];
}

describe('WeGridComponent — cell lines chosen by the user', () => {
  let store: MemoryStore;
  let fixture: ComponentFixture<LinesHostComponent>;

  const create = (gridKey = 'lines-a'): ComponentFixture<LinesHostComponent> => {
    const f = TestBed.createComponent(LinesHostComponent);
    f.componentInstance.gridKey = gridKey;
    f.detectChanges();
    return f;
  };
  const grid = (f = fixture): WeGridComponent<Row> => f.componentInstance.grid;
  const menu = (action: WeGridMenuAction, f = fixture): void => (grid(f) as unknown as { handleMenuAction(a: WeGridMenuAction): void }).handleMenuAction(action);
  const root = (f = fixture): HTMLElement => f.nativeElement.querySelector('.we-grid');
  const saved = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 700));

  beforeEach(() => {
    localStorage.clear();
    store = new MemoryStore();
    TestBed.configureTestingModule({ imports: [LinesHostComponent], providers: [{ provide: WE_GRID_LAYOUT_STORE, useValue: store }] });
    fixture = create();
  });

  it('draws what the user picks and keeps it across a reload, for that gridKey only', async () => {
    expect(grid().gridLinesActive).toBe('horizontal');
    menu({ type: 'set-grid-lines', value: 'both' });
    menu({ type: 'set-grid-line-style', value: 'dashed' });
    menu({ type: 'set-grid-line-width', value: 2 });
    fixture.detectChanges();
    expect(root().classList).toContain('we-grid--vlines');
    expect(root().classList).not.toContain('we-grid--no-hlines');
    expect(root().style.getPropertyValue('--we-grid-gridline-style')).toBe('dashed');
    expect(root().style.getPropertyValue('--we-grid-gridline-width')).toBe('2px');
    await saved();
    expect(store.layouts.get('lines-a')).toEqual(jasmine.objectContaining({ gridLines: 'both', gridLineStyle: 'dashed', gridLineWidth: 2 }));

    const reloaded = create();
    expect(grid(reloaded).gridLinesActive).toBe('both');
    expect(grid(reloaded).gridLineStyleActive).toBe('dashed');
    expect(grid(reloaded).gridLineWidthActive).toBe(2);
    expect(root(reloaded).classList).toContain('we-grid--vlines');

    const other = create('lines-b');
    expect(grid(other).gridLinesActive).toBe('horizontal');
    expect(root(other).classList).not.toContain('we-grid--vlines');
  });

  it('goes back to the inputs on Reset layout', () => {
    menu({ type: 'set-grid-lines', value: 'none' });
    menu({ type: 'reset-layout' });
    fixture.detectChanges();
    expect(grid().gridLinesActive).toBe('horizontal');
    expect(root().classList).not.toContain('we-grid--no-hlines');
  });

  it('reads an older layout without the fields, and drops values it does not know', () => {
    store.layouts.set('lines-c', { gridKey: 'lines-c', version: 1, columns: [] });
    expect(grid(create('lines-c')).gridLinesActive).toBe('horizontal');
    const bogus = { gridKey: 'lines-d', version: 1, columns: [], gridLines: 'diagonal', gridLineStyle: 'wavy', gridLineWidth: 40 } as unknown as WeGridLayout;
    expect(mergeGridLayout([], bogus, 1, 'operator').gridLines).toEqual({});
  });

  it('carries the lines in a saved view and in a shared link', () => {
    menu({ type: 'set-grid-lines', value: 'vertical' });
    const view = grid().getCurrentView('v');
    expect(view.gridLines).toBe('vertical');
    expect(weGridDecodeView(weGridEncodeView(view))?.gridLines).toBe('vertical');
    expect(weGridDecodeView(weGridEncodeView({ ...view, gridLines: 'x' as never }))?.gridLines).toBeUndefined();
    menu({ type: 'set-grid-lines', value: 'none' });
    grid().applyView(view);
    fixture.detectChanges();
    expect(grid().gridLinesActive).toBe('vertical');
  });

  it('does not reload a server-side grid', () => {
    fixture.componentInstance.serverSide = true;
    fixture.detectChanges();
    const loads = fixture.componentInstance.loads;
    menu({ type: 'set-grid-lines', value: 'both' });
    fixture.detectChanges();
    expect(fixture.componentInstance.loads).toBe(loads);
  });
});

describe('WeGridHeaderMenuComponent — Cell lines', () => {
  let fixture: ComponentFixture<WeGridHeaderMenuComponent>;
  const items = (): HTMLButtonElement[] => Array.from(fixture.nativeElement.querySelectorAll('.we-grid-menu__item'));
  const item = (text: string): HTMLButtonElement | undefined => items().find((b) => b.textContent?.trim().startsWith(text));

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [WeGridHeaderMenuComponent] }).compileComponents();
    fixture = TestBed.createComponent(WeGridHeaderMenuComponent);
    fixture.componentRef.setInput('allColumns', []);
  });

  it('is hidden unless the grid offers it', () => {
    fixture.detectChanges();
    expect(item(weGridLocaleEn.gridLines)).toBeUndefined();
  });

  it('opens a submenu that emits the picked lines, style and width', () => {
    fixture.componentRef.setInput('showGridLines', true);
    fixture.detectChanges();
    const emitted: WeGridMenuAction[] = [];
    fixture.componentInstance.action.subscribe((a) => emitted.push(a));
    item(weGridLocaleEn.gridLines)!.click();
    fixture.detectChanges();
    expect(item(weGridLocaleEn.gridLinesHorizontal)!.getAttribute('aria-checked')).toBe('true');
    item(weGridLocaleEn.gridLinesBoth)!.click();
    item(weGridLocaleEn.gridLineDotted)!.click();
    item(weGridLocaleEn.gridLineThick)!.click();
    expect(emitted).toEqual([
      { type: 'set-grid-lines', value: 'both' },
      { type: 'set-grid-line-style', value: 'dotted' },
      { type: 'set-grid-line-width', value: 3 }
    ]);
    fixture.componentRef.setInput('gridLines', 'none');
    fixture.detectChanges();
    expect(item(weGridLocaleEn.gridLineDotted)).toBeUndefined();
  });
});
