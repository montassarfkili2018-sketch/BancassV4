import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpParams } from '@angular/common/http';
import { TdService } from './td.service';

@Component({
  selector: 'app-td-contrat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="contrats-container">
      <h3>Liste des Contrats Temporaire Décès</h3>

      @if (errorMessage) {
        <div class="notice error">{{ errorMessage }}</div>
      }

      <div class="filters">
        <input type="text" [(ngModel)]="searchQuery" placeholder="Rechercher..." class="form-control" />
        <button (click)="chargerContrats()" class="btn-secondary">Filtrer</button>
      </div>

      <table class="table-data">
        <thead>
          <tr>
            <th>N° Contrat</th>
            <th>Police</th>
            <th>Date Effet</th>
            <th>Capital Assuré (DT)</th>
            <th>État</th>
          </tr>
        </thead>
        <tbody>
          @for (c of contratsList; track c.id) {
            <tr>
              <td>{{ c.numeroContrat }}</td>
              <td>{{ c.numPolice }}</td>
              <td>{{ c.dateEffet }}</td>
              <td>{{ c.capitalAssure }}</td>
              <td><span class="badge">{{ c.etat }}</span></td>
            </tr>
          } @empty {
            <tr>
              <td colspan="5" class="empty">Aucun contrat TD trouvé.</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: [`
    .contrats-container { padding: 20px; }
    .filters { display: flex; gap: 10px; margin-bottom: 15px; }
    .form-control { padding: 6px; border: 1px solid #ccc; border-radius: 4px; }
    .table-data { width: 100%; border-collapse: collapse; }
    .table-data th, .table-data td { border: 1px solid #ddd; padding: 8px; text-align: left; }
    .notice { padding: 10px; margin-bottom: 15px; border-radius: 4px; background: #f8d7da; color: #721c24; }
    .btn-secondary { background: #6c757d; color: white; padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; }
    .badge { padding: 3px 8px; border-radius: 4px; font-size: 0.85em; background: #d4edda; color: #155724; }
    .empty { text-align: center; color: #666; font-style: italic; }
  `]
})
export class TdContratComponent implements OnInit {
  contratsList: any[] = [];
  searchQuery = '';
  errorMessage = '';

  constructor(private tdService: TdService) {}

  ngOnInit(): void {
    this.chargerContrats();
  }

  chargerContrats(): void {
    let params = new HttpParams().set('limit', '50').set('offset', '0');
    if (this.searchQuery) {
      params = params.set('q', this.searchQuery);
    }
    this.tdService.listerContrats(params).subscribe({
      next: (res) => {
        this.contratsList = res.items || res || [];
      },
      error: () => {
        this.errorMessage = 'Erreur lors du chargement des contrats TD.';
      }
    });
  }
}
