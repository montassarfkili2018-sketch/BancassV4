import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HayyaService, HayyaDevisRow } from './hayya.service';
import { PaginationComponent } from '../../shared/pagination.component';
import { getApiErrorMessage } from '../../core/services/api-error';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-hayya-devis',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent],
  template: `
    <div class="module-card">
      <div class="toolbar-header">
        <h2 class="section-title">Liste des Devis — INVESTI / FUTURE DREAMS (HAYYA)</h2>

        <div class="filter-controls">
          <input
            type="text"
            [(ngModel)]="searchQuery"
            placeholder="Rechercher N° Devis..."
            (keyup.enter)="onSearch()"
          />

          <select [(ngModel)]="statutFilter" (change)="onSearch()">
            <option value="">Tous les statuts</option>
            <option value="VALIDE">VALIDE</option>
            <option value="TRANSFORME">TRANSFORME</option>
            <option value="ANNULE">ANNULE</option>
          </select>

          <button type="button" class="module-button secondary" (click)="onSearch()">
            Rechercher
          </button>
        </div>
      </div>

      @if (errorMessage) {
        <div class="notice error" role="alert">
          {{ errorMessage }}
        </div>
      }

      @if (successMessage) {
        <div class="notice success" role="status">
          {{ successMessage }}
        </div>
      }

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>N° Devis</th>
              <th>Client (ID)</th>
              <th>Capital Assuré (TND)</th>
              <th>Prime TTC (TND)</th>
              <th>Date Effet</th>
              <th>Date Échéance</th>
              <th>RIB Bancaire</th>
              <th>Statut</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            @for (devis of devisList; track devis.id) {
              <tr>
                <td><strong>{{ devis.numeroDevis }}</strong></td>
                <td>ID: {{ devis.clientId }}</td>
                <td>{{ devis.capitalAssure | number:'1.3-3' }}</td>
                <td>{{ devis.primeTtc | number:'1.3-3' }}</td>
                <td>{{ devis.dateEffet }}</td>
                <td>{{ devis.dateEcheance }}</td>
                <td><span class="mono-rib">{{ devis.ribBancaire }}</span></td>
                <td>
                  <span class="status-pill" [class.success]="devis.statut === 'VALIDE'" [class.transformed]="devis.statut === 'TRANSFORME'" [class.danger]="devis.statut === 'ANNULE'">
                    {{ devis.statut }}
                  </span>
                </td>
                <td>
                  @if (devis.statut === 'VALIDE' && auth.hasPermission('CONTRATS_VALIDER')) {
                    <button
                      type="button"
                      class="module-button small"
                      [disabled]="transformingId === devis.id"
                      (click)="transformerEnContrat(devis)"
                    >
                      {{ transformingId === devis.id ? 'En cours...' : 'Valider en contrat' }}
                    </button>
                  } @else if (devis.statut === 'TRANSFORME') {
                    <span class="text-muted">Transformé</span>
                  } @else {
                    <span class="text-muted">—</span>
                  }
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="9" class="empty-state">
                  {{ isLoading ? 'Chargement des devis...' : 'Aucun devis trouvé.' }}
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>

      <app-pagination
        [totalItems]="totalItems"
        [page]="page"
        [pageSize]="pageSize"
        (pageChange)="onPageChange($event)"
        (pageSizeChange)="onPageSizeChange($event)"
      ></app-pagination>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .toolbar-header { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 16px; }
    .section-title { font-size: 16px; font-weight: 700; color: #1e3a2b; margin: 0; }
    .filter-controls { display: flex; gap: 8px; align-items: center; }
    .filter-controls input, .filter-controls select { padding: 6px 10px; border: 1px solid #dfe6dc; border-radius: 6px; font-size: 12px; }

    .mono-rib { font-family: monospace; font-size: 10px; color: #425246; background: #f2f6f1; padding: 2px 6px; border-radius: 4px; }

    .status-pill { display: inline-block; padding: 2px 8px; border-radius: 12px; font-size: 10px; font-weight: 700; background: #eaefe9; color: #526356; }
    .status-pill.success { background: #e2f2df; color: #1e5922; }
    .status-pill.transformed { background: #e0f0f5; color: #175466; }
    .status-pill.danger { background: #fce8e8; color: #9c2424; }

    .module-button.small { padding: 4px 8px; font-size: 10px; }
    .text-muted { color: #829185; font-size: 11px; font-style: italic; }
    .empty-state { text-align: center; color: #728275; padding: 24px; font-style: italic; }
  `],
})
export class HayyaDevisComponent implements OnInit {
  private hayyaService = inject(HayyaService);
  readonly auth = inject(AuthService);

  devisList: HayyaDevisRow[] = [];
  totalItems = 0;
  page = 1;
  pageSize = 10;
  searchQuery = '';
  statutFilter = '';

  isLoading = false;
  transformingId: number | null = null;
  errorMessage = '';
  successMessage = '';

  ngOnInit(): void {
    this.chargerDevis();
  }

  chargerDevis(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.hayyaService.listerDevis({
      page: this.page,
      size: this.pageSize,
      q: this.searchQuery.trim() || undefined,
      statut: this.statutFilter || undefined
    }).subscribe({
      next: (res) => {
        this.devisList = res.items || [];
        this.totalItems = res.totalItems || 0;
        this.isLoading = false;
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = getApiErrorMessage(err, 'Erreur lors du chargement des devis.');
      }
    });
  }

  onSearch(): void {
    this.page = 1;
    this.chargerDevis();
  }

  onPageChange(newPage: number): void {
    this.page = newPage;
    this.chargerDevis();
  }

  onPageSizeChange(newSize: number): void {
    this.pageSize = newSize;
    this.page = 1;
    this.chargerDevis();
  }

  transformerEnContrat(devis: HayyaDevisRow): void {
    this.errorMessage = '';
    this.successMessage = '';
    this.transformingId = devis.id;

    this.hayyaService.transformerDevis(devis.id).subscribe({
      next: (res) => {
        this.transformingId = null;
        this.successMessage = `Devis ${devis.numeroDevis} transformé en contrat avec succès ! N° Police : ${res.numeroPolice}`;
        this.chargerDevis();
      },
      error: (err) => {
        this.transformingId = null;
        this.errorMessage = getApiErrorMessage(err, 'Échec de la transformation en contrat.');
      }
    });
  }
}
