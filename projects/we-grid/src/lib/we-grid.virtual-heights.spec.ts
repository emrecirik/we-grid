import { Component, ViewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WeGridComponent } from './we-grid.component';
import { WeGridCellDirective } from './directives/we-grid-cell.directive';
import { WeGridRowDetailDirective } from './directives/we-grid-row-detail.directive';
import { WeGridColumnDef } from './models/we-grid-column.model';

interface Row {
  id: number;
  name: string;
  px: number;
}

const rowsOf = (count: number, px: (i: number) => number): Row[] =>
  Array.from({ length: count }, (_, i) => ({ id: i, name: `R${String(i).padStart(7, '0')}`, px: px(i) }));

@Component({
  standalone: true,
  imports: [WeGridComponent, WeGridCellDirective, WeGridRowDetailDirective],
  template: `
    <we-grid
      gridKey="virtual-heights-spec"
      [columns]="columns"
      [data]="data"
      trackByField="id"
      [virtualScroll]="true"
      [maxHeight]="300"
      [expandable]="true"
      footer="none"
    >
      <ng-template weGridCell="name" let-row>
        <div class="cell" [style.height.px]="row.px">{{ row.name }}</div>
      </ng-template>
      <ng-template weGridRowDetail let-row>
        <div class="detail" [style.height.px]="detailPx[row.id] ?? 300">detail</div>
      </ng-template>
    </we-grid>
  `
})
class HeightsHostComponent {
  @ViewChild(WeGridComponent) grid!: WeGridComponent<Row>;
  columns: WeGridColumnDef<Row>[] = [{ field: 'name', header: 'Name', width: 200 }];
  data: Row[] = rowsOf(1000, () => 30);
  detailPx: Record<number, number> = {};
}

describe('WeGridComponent virtualScroll with rows of different heights', () => {
  let fixture: ComponentFixture<HeightsHostComponent>;
  let host: HeightsHostComponent;

  const area = (): HTMLElement => fixture.nativeElement.querySelector('.we-grid__scroll');
  const rowEls = (): HTMLElement[] => Array.from(fixture.nativeElement.querySelectorAll('tbody > tr.we-grid__row'));
  const rowEl = (id: number): HTMLElement | undefined => rowEls().find((tr) => tr.textContent?.includes(`R${String(id).padStart(7, '0')}`));
  const idOf = (tr: HTMLElement): number => Number(/R(\d{7})/.exec(tr.textContent ?? '')![1]);
  /** Where a row is drawn, relative to the top of the viewport */
  const screenTop = (id: number): number => rowEl(id)!.getBoundingClientRect().top - area().getBoundingClientRect().top;
  /** A row in the middle of the viewport */
  const midRow = (): number => {
    const mid = area().getBoundingClientRect().top + area().clientHeight / 2;
    return idOf(rowEls().find((tr) => tr.getBoundingClientRect().bottom > mid)!);
  };
  const scrollTo = (top: number): void => {
    area().scrollTop = top;
    area().dispatchEvent(new Event('scroll'));
  };
  const frames = (): Promise<void> => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

  const create = async (data?: Row[]): Promise<void> => {
    fixture = TestBed.createComponent(HeightsHostComponent);
    host = fixture.componentInstance;
    if (data) host.data = data;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    await frames();
  };

  /** Scrolls by `step` px at a time and checks that the content moves by exactly that much each time */
  const expectSmoothScroll = (from: number, to: number, step: number): void => {
    scrollTo(from);
    for (let top = from + step; step > 0 ? top <= to : top >= to; top += step) {
      const id = midRow();
      const before = screenTop(id);
      scrollTo(area().scrollTop + step);
      expect(Math.abs(screenTop(id) - (before - step)))
        .withContext(`row ${id} at scrollTop ${area().scrollTop}`)
        .toBeLessThanOrEqual(1);
    }
  };

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({ imports: [HeightsHostComponent] }).compileComponents();
  });

  it('scrolls past an open 300px detail without the content jumping, down and back up', async () => {
    await create();
    host.grid.toggleRowDetail(host.data[10], true);
    fixture.detectChanges();
    await frames();
    expectSmoothScroll(0, 2000, 60);
    expectSmoothScroll(2000, 0, -60);
  });

  it('keeps the scroll height steady once the rows have been measured', async () => {
    await create();
    host.grid.toggleRowDetail(host.data[10], true);
    fixture.detectChanges();
    await frames();
    expectSmoothScroll(0, 2000, 60);
    const height = area().scrollHeight;
    for (let top = 0; top <= 2000; top += 60) {
      scrollTo(top);
      expect(area().scrollHeight).withContext(`at ${top}`).toBe(height);
    }
  });

  it('scrolls smoothly over rows of mixed heights', async () => {
    await create(rowsOf(1000, (i) => [30, 60, 110][i % 3]));
    expectSmoothScroll(0, 3000, 60);
    expectSmoothScroll(3000, 0, -60);
  });

  it('keeps the rows in view in place when a detail above them opens or closes', async () => {
    await create();
    scrollTo(1500);
    await frames();
    const id = midRow();
    const top = screenTop(id);
    // Far above the window: not in the DOM
    host.grid.toggleRowDetail(host.data[2], true);
    fixture.detectChanges();
    await frames();
    expect(screenTop(id)).toBeCloseTo(top, 0);
    // Drawn, but above the viewport
    const above = idOf(rowEls()[1]);
    host.grid.toggleRowDetail(host.data[above], true);
    fixture.detectChanges();
    await frames();
    expect(Math.abs(screenTop(id) - top)).toBeLessThanOrEqual(1);
    host.grid.toggleRowDetail(host.data[above], false);
    fixture.detectChanges();
    await frames();
    expect(Math.abs(screenTop(id) - top)).toBeLessThanOrEqual(1);
  });

  it('follows a detail that grows on its own: corrected above the viewport, left alone below it', async () => {
    await create();
    scrollTo(1500);
    await frames();
    const id = midRow();
    const top = screenTop(id);
    const above = idOf(rowEls()[1]);
    const below = idOf(rowEls()[rowEls().length - 2]);
    host.grid.toggleRowDetail(host.data[above], true);
    host.grid.toggleRowDetail(host.data[below], true);
    fixture.detectChanges();
    await frames();
    const scrollTop = area().scrollTop;
    host.detailPx = { [below]: 500 };
    fixture.detectChanges();
    await frames();
    expect(area().scrollTop).toBe(scrollTop);
    host.detailPx = { [below]: 500, [above]: 450 };
    fixture.detectChanges();
    await frames();
    expect(area().scrollTop).toBeCloseTo(scrollTop + 150, 0);
    expect(Math.abs(screenTop(id) - top)).toBeLessThanOrEqual(1);
  });

  it('wheels through two million rows by the wheel step, without walking off on its own', async () => {
    await create(rowsOf(2_000_000, () => 30));
    expect(area().scrollHeight).toBeLessThan(10_001_000);
    scrollTo(5_000_000);
    await frames();
    const id = midRow();
    const top = screenTop(id);
    area().dispatchEvent(new WheelEvent('wheel', { deltaY: 60, cancelable: true }));
    expect(Math.abs(screenTop(id) - (top - 60))).toBeLessThanOrEqual(1);
    const after = midRow();
    await frames();
    await frames();
    expect(midRow()).toBe(after);
  });
});
