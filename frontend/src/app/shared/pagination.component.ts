import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (totalItems > 0) {
      <nav class="pagination" aria-label="Pagination">
        <span class="pagination-summary">
          {{ startItem }}–{{ endItem }} sur {{ totalItems }}
        </span>
        <label class="page-size">
          <span>Lignes</span>
          <select [value]="pageSize" (change)="changePageSize($event)" aria-label="Nombre de lignes par page">
            @for (size of pageSizeOptions; track size) {
              <option [value]="size">{{ size }}</option>
            }
          </select>
        </label>
        <div class="page-controls">
          <button type="button" (click)="goTo(1)" [disabled]="page <= 1" aria-label="Première page">«</button>
          <button type="button" (click)="goTo(page - 1)" [disabled]="page <= 1" aria-label="Page précédente">‹</button>
          <span>Page {{ page }} / {{ totalPages }}</span>
          <button type="button" (click)="goTo(page + 1)" [disabled]="page >= totalPages" aria-label="Page suivante">›</button>
          <button type="button" (click)="goTo(totalPages)" [disabled]="page >= totalPages" aria-label="Dernière page">»</button>
        </div>
      </nav>
    }
  `,
  styles: [`
    :host { display: block; }
    .pagination { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 16px; padding: 14px 2px 2px; color: #78857a; font-size: 10px; }
    .page-size, .page-controls { display: inline-flex; align-items: center; gap: 7px; }
    .page-size select { min-height: 30px; padding: 0 7px; border: 1px solid #dfe6dc; border-radius: 6px; color: #526055; background: #fff; font: inherit; }
    .page-controls button { width: 30px; height: 30px; border: 1px solid #dfe6dc; border-radius: 6px; color: #365341; background: #fff; cursor: pointer; font-size: 14px; }
    .page-controls button:hover:not(:disabled) { border-color: #b7c8aa; background: #f3f7ef; }
    .page-controls button:disabled { opacity: .4; cursor: not-allowed; }
    @media (max-width: 520px) { .pagination { justify-content: center; } .pagination-summary { width: 100%; text-align: center; } }
  `],
})
export class PaginationComponent {
  @Input() totalItems = 0;
  @Input() page = 1;
  @Input() pageSize = 10;
  @Input() pageSizeOptions: number[] = [10, 25, 50];
  @Output() pageChange = new EventEmitter<number>();
  @Output() pageSizeChange = new EventEmitter<number>();

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.totalItems / this.pageSize));
  }

  get startItem(): number {
    return this.totalItems === 0 ? 0 : (this.page - 1) * this.pageSize + 1;
  }

  get endItem(): number {
    return Math.min(this.page * this.pageSize, this.totalItems);
  }

  goTo(page: number): void {
    this.pageChange.emit(Math.min(this.totalPages, Math.max(1, page)));
  }

  changePageSize(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    if (!this.pageSizeOptions.includes(value)) return;
    this.pageSizeChange.emit(value);
  }
}
