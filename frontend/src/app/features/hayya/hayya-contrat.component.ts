import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HayyaService, HayyaContratRow } from './hayya.service';
import { PaginationComponent } from '../../shared/pagination.component';
import { getApiErrorMessage } from '../../core/services/api-error';
import { BeneficiaireItem } from './hayya-souscription.component';

@Component({
  selector: 'app-hayya-contrat',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent],
  template: `
    <div class="module-card">
      <div class="toolbar-header">
        <h2 class="section-title">Liste des Contrats — INVESTI / FUTURE DREAMS (HAYYA)</h2>

        <div class="filter-controls">
          <input
            type="text"
            [(ngModel)]="searchQuery"
            placeholder="Rechercher N° Police..."
            (keyup.enter)="onSearch()"
          />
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

      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>N° Police (Contrat)</th>
              <th>Client (ID)</th>
              <th>Capital Assuré (TND)</th>
              <th>Prime TTC (TND)</th>
              <th>Montant Encaissé</th>
              <th>Date Effet</th>
              <th>Date Échéance</th>
              <th>RIB Bancaire</th>
              <th>Statut</th>
              <th>Détails</th>
            </tr>
          </thead>
          <tbody>
            @for (contrat of contratList; track contrat.id) {
              <tr>
                <td><strong>{{ contrat.numeroPolice }}</strong></td>
                <td>ID: {{ contrat.clientId }}</td>
                <td>{{ contrat.capitalAssure | number:'1.3-3' }}</td>
                <td>{{ contrat.primeTtc | number:'1.3-3' }}</td>
                <td>
                  <span class="encaisse-badge" [class.zero]="contrat.montantEncaisse === 0">
                    {{ contrat.montantEncaisse | number:'1.3-3' }} TND
                  </span>
                </td>
                <td>{{ contrat.dateEffet }}</td>
                <td>{{ contrat.dateEcheance }}</td>
                <td><span class="mono-rib">{{ contrat.ribBancaire }}</span></td>
                <td>
                  <span class="status-pill" [class.pending]="contrat.statut === 'EN_ATTENTE_PAIEMENT'" [class.active]="contrat.statut === 'ACTIF'">
                    {{ contrat.statut }}
                  </span>
                </td>
                <td>
                  <button type="button" class="module-button small secondary" (click)="toggleDetails(contrat.id)">
                    {{ expandedId === contrat.id ? 'Masquer' : 'Voir Clause' }}
                  </button>
                </td>
              </tr>
              @if (expandedId === contrat.id) {
                <tr class="details-row">
                  <td colspan="10">
                    <div class="details-box">
                      <h4>Détails &amp; Clause des Bénéficiaires — Contrat {{ contrat.numeroPolice }}</h4>
                      <div class="details-grid">
                        <div><strong>Devis Source ID :</strong> {{ contrat.devisId ?? 'N/A' }}</div>
                        <div><strong>Agence ID :</strong> {{ contrat.agenceId }}</div>
                        <div><strong>Date de création :</strong> {{ contrat.createdAt }}</div>
                      </div>

                      <h5 class="sub-title">Bénéficiaires enregistrés</h5>
                      @let parsedDetails = parseDetails(contrat.detailsJson);
                      @if (parsedDetails?.beneficiairesNommes?.length) {
                        <table class="sub-table">
                          <thead>
                            <tr>
                              <th>Nom</th>
                              <th>Prénom</th>
                              <th>CIN / Passeport</th>
                              <th>Lien de parenté</th>
                              <th>Quote-part (%)</th>
                            </tr>
                          </thead>
                          <tbody>
                            @for (b of (parsedDetails?.beneficiairesNommes ?? []); track $index) {
                              <tr>
                                <td>{{ b.nom }}</td>
                                <td>{{ b.prenom }}</td>
                                <td>{{ b.cinPasseport }}</td>
                                <td>{{ b.lienParente }}</td>
                                <td>{{ b.quotePart }}%</td>
                              </tr>
                            }
                          </tbody>
                        </table>
                      } @else {
                        <p class="clause-text">
                          <em>Clause standard active :</em> Bénéficiaires en cas de vie : Assuré | Bénéficiaires en cas de décès : Le conjoint à défaut les enfants nés ou à naître à défaut les ayants droit.
                        </p>
                      }
                    </div>
                  </td>
                </tr>
              }
            } @empty {
              <tr>
                <td colspan="10" class="empty-state">
                  {{ isLoading ? 'Chargement des contrats...' : 'Aucun contrat trouvé.' }}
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
    .filter-controls input { padding: 6px 10px; border: 1px solid #dfe6dc; border-radius: 6px; font-size: 12px; }

    .mono-rib { font-family: monospace; font-size: 10px; color: #425246; background: #f2f6f1; padding: 2px 6px; border-radius: 4px; }
    .encaisse-badge { font-weight: 600; color: #1b5229; }
    .encaisse-badge.zero { color: #8a6414; }

    .status-pill { display: inline-block; padding: 2px 8px; border-radius: 12px; font-size: 10px; font-weight: 700; background: #eaefe9; color: #526356; }
    .status-pill.pending { background: #fef5e7; color: #8a580c; }
    .status-pill.active { background: #e2f2df; color: #1e5922; }

    .module-button.small { padding: 4px 8px; font-size: 10px; }
    .empty-state { text-align: center; color: #728275; padding: 24px; font-style: italic; }

    .details-row td { background: #f8faf7; padding: 12px 16px; }
    .details-box { border: 1px solid #dce5da; border-radius: 6px; padding: 12px 16px; background: #fff; }
    .details-box h4 { font-size: 13px; font-weight: 700; color: #214230; margin-bottom: 8px; }
    .details-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 8px; font-size: 11px; margin-bottom: 12px; color: #455749; }
    .sub-title { font-size: 12px; font-weight: 700; color: #284b38; margin: 10px 0 6px; }
    .sub-table { width: 100%; border-collapse: collapse; font-size: 11px; }
    .sub-table th, .sub-table td { border: 1px solid #e2eae0; padding: 4px 8px; text-align: left; }
    .sub-table th { background: #f0f5ee; font-weight: 600; }
    .clause-text { font-size: 11px; color: #526356; margin: 4px 0; }
  `],
})
export class HayyaContratComponent implements OnInit {
  private hayyaService = inject(HayyaService);

  contratList: HayyaContratRow[] = [];
  totalItems = 0;
  page = 1;
  pageSize = 10;
  searchQuery = '';

  isLoading = false;
  expandedId: number | null = null;
  errorMessage = '';

  ngOnInit(): void {
    this.chargerContrats();
  }

  chargerContrats(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.hayyaService.listerContrats({
      page: this.page,
      size: this.pageSize,
      q: this.searchQuery.trim() || undefined
    }).subscribe({
      next: (res) => {
        this.contratList = res.items || [];
        this.totalItems = res.totalItems || 0;
        this.isLoading = false;
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = getApiErrorMessage(err, 'Erreur lors du chargement des contrats.');
      }
    });
  }

  onSearch(): void {
    this.page = 1;
    this.chargerContrats();
  }

  onPageChange(newPage: number): void {
    this.page = newPage;
    this.chargerContrats();
  }

  onPageSizeChange(newSize: number): void {
    this.pageSize = newSize;
    this.page = 1;
    this.chargerContrats();
  }

  toggleDetails(id: number): void {
    this.expandedId = this.expandedId === id ? null : id;
  }

  parseDetails(jsonStr: string): { beneficiairesNommes?: BeneficiaireItem[] } | null {
    try {
      return JSON.parse(jsonStr || '{}');
    } catch {
      return null;
    }
  }
}
