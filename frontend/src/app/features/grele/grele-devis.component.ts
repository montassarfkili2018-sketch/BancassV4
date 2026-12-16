import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpParams } from '@angular/common/http';
import { GreleService } from './grele.service';
import { AuthService } from '../../core/services/auth.service';
import { getApiErrorMessage } from '../../core/services/api-error';

@Component({
  selector: 'app-grele-devis',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="devis-container">
      <h3>Liste des Devis Grêle</h3>

      @if (errorMessage) {
        <div class="notice error">{{ errorMessage }}</div>
      }
      @if (successMessage) {
        <div class="notice success">{{ successMessage }}</div>
      }

      <div class="filters">
        <input type="text" [(ngModel)]="searchQuery" placeholder="Rechercher..." class="form-control" />
        <button (click)="chargerDevis()" class="btn-secondary">Filtrer</button>
      </div>

      <table class="table-data">
        <thead>
          <tr>
            <th>N° Devis</th>
            <th>Date Effet</th>
            <th>Zone</th>
            <th>Statut</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          @for (d of devisList; track d.id) {
            <tr>
              <td>{{ d.numeroDevis }}</td>
              <td>{{ d.dateEffet }}</td>
              <td>{{ d.zone }}</td>
              <td><span class="badge" [class]="d.statut?.toLowerCase()">{{ d.statut }}</span></td>
              <td>
                @if (d.statut === 'VALIDE' && canValidate) {
                  <button (click)="transformer(d.id)" class="btn-success">Transformer en Contrat</button>
                }
              </td>
            </tr>
          } @empty {
            <tr>
              <td colspan="5" class="empty">Aucun devis Grêle trouvé.</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: [`
    .devis-container { padding: 20px; }
    .filters { display: flex; gap: 10px; margin-bottom: 15px; }
    .form-control { padding: 6px; border: 1px solid #ccc; border-radius: 4px; }
    .table-data { width: 100%; border-collapse: collapse; }
    .table-data th, .table-data td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    .notice { padding: 10px; margin-bottom: 15px; border-radius: 4px; }
    .notice.error { background: #f8d7da; color: #721c24; }
    .notice.success { background: #d4edda; color: #155724; }
    .btn-secondary { background: #6c757d; color: white; padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; }
    .btn-success { background: #28a745; color: white; padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; }
    .badge { padding: 3px 8px; border-radius: 4px; font-size: 0.85em; background: #e2e3e5; }
    .badge.valide { background: #cce5ff; color: #004085; }
    .badge.transforme { background: #d4edda; color: #155724; }
    .empty { text-align: center; color: #666; font-style: italic; }
  `]
})
export class GreleDevisComponent implements OnInit {
  devisList: any[] = [];
  searchQuery = '';
  errorMessage = '';
  successMessage = '';
  canValidate = false;

  constructor(private greleService: GreleService, private authService: AuthService) {
    this.canValidate = this.authService.hasPermission('CONTRATS_VALIDER');
  }

  ngOnInit(): void {
    this.chargerDevis();
  }

  chargerDevis(): void {
    let params = new HttpParams().set('limit', '50').set('offset', '0');
    if (this.searchQuery) {
      params = params.set('q', this.searchQuery);
    }
    this.greleService.listerDevis(params).subscribe({
      next: (res) => {
        this.devisList = res.items || res || [];
      },
      error: (err) => {
        this.errorMessage = getApiErrorMessage(err, 'Erreur lors du chargement des devis Grêle.');
      }
    });
  }

  transformer(id: number): void {
    this.errorMessage = '';
    this.successMessage = '';
    this.greleService.transformer(id).subscribe({
      next: (res) => {
        this.successMessage = `Contrat créé avec succès ! Numéro : ${res.contrat?.numeroContrat || res.numeroContrat}`;
        this.chargerDevis();
      },
      error: (err) => {
        this.errorMessage = getApiErrorMessage(err, 'Erreur lors de la transformation en contrat.');
      }
    });
  }
}
