import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GreleService, GreleParcelle } from './grele.service';
import { ClientService } from '../../core/services/client.service';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-grele-souscription',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="souscription-container">
      <h3>Nouvelle Souscription - Assurance Grêle</h3>

      @if (errorMessage) {
        <div class="notice error">{{ errorMessage }}</div>
      }
      @if (successMessage) {
        <div class="notice success">{{ successMessage }}</div>
      }

      @if (!hasSession()) {
        <div class="notice" role="note">
          Session utilisateur indisponible : l'agence et la société ne peuvent pas être transmises au devis.
          Reconnectez-vous pour enregistrer un devis ; l'action ci-dessous est désactivée en conséquence.
        </div>
      }

      <form (ngSubmit)="onSubmit()" class="form-grid">
        <div class="form-group">
          <label>Zone de récolte *</label>
          <input type="text" [(ngModel)]="formData.zone" name="zone" required class="form-control" placeholder="Saisir la zone" />
        </div>

        <div class="form-group">
          <label>Date d'effet *</label>
          <input type="date" [(ngModel)]="formData.dateEffet" name="dateEffet" required class="form-control" />
        </div>

        <div class="parcelles-section">
          <h4>Parcelles</h4>
          <button type="button" (click)="ajouterParcelle()" class="btn-secondary">Ajouter une parcelle</button>

          <table class="table-parcelles">
            <thead>
              <tr>
                <th>Titre de Propriété</th>
                <th>Nature de récolte</th>
                <th>Délégation ID</th>
                <th>Prix unitaire (DT)</th>
                <th>Superficie (Ha)</th>
                <th>Localité</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (p of parcelles; track $index) {
                <tr>
                  <td><input type="text" [(ngModel)]="p.numTitreFoncier" [name]="'titre_' + $index" class="form-control" /></td>
                  <td><input type="text" [(ngModel)]="p.variete" [name]="'variete_' + $index" class="form-control" /></td>
                  <td><input type="number" [(ngModel)]="p.iddelegation" [name]="'del_' + $index" class="form-control" /></td>
                  <td><input type="number" [(ngModel)]="p.prixUnitaire" [name]="'prix_' + $index" class="form-control" /></td>
                  <td><input type="number" [(ngModel)]="p.superficie" [name]="'sup_' + $index" class="form-control" /></td>
                  <td><input type="text" [(ngModel)]="p.localite" [name]="'loc_' + $index" class="form-control" /></td>
                  <td><button type="button" (click)="supprimerParcelle($index)" class="btn-danger">Supprimer</button></td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <button type="submit" [disabled]="isSubmitting || !hasSession()" class="btn-primary">Enregistrer le Devis Grêle</button>
      </form>
    </div>
  `,
  styles: [`
    .souscription-container { padding: 20px; max-width: 900px; }
    .form-grid { display: flex; flex-direction: column; gap: 15px; }
    .form-group { display: flex; flex-direction: column; gap: 5px; }
    .form-control { padding: 8px; border: 1px solid #ccc; border-radius: 4px; }
    .table-parcelles { width: 100%; margin-top: 10px; border-collapse: collapse; }
    .table-parcelles th, .table-parcelles td { border: 1px solid #ddd; padding: 6px; }
    .notice { padding: 10px; margin-bottom: 15px; border-radius: 4px; }
    .notice.error { background: #f8d7da; color: #721c24; }
    .notice.success { background: #d4edda; color: #155724; }
    .btn-primary { background: #007bff; color: white; padding: 10px 20px; border: none; border-radius: 4px; cursor: pointer; }
    .btn-secondary { background: #6c757d; color: white; padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; margin-bottom: 10px; }
    .btn-danger { background: #dc3545; color: white; padding: 4px 8px; border: none; border-radius: 4px; cursor: pointer; }
  `]
})
export class GreleSouscriptionComponent {
  formData = {
    zone: '',
    dateEffet: new Date().toISOString().substring(0, 10)
  };

  parcelles: GreleParcelle[] = [];
  errorMessage = '';
  successMessage = '';
  isSubmitting = false;

  constructor(private greleService: GreleService, private authService: AuthService) {}

  hasSession(): boolean {
    return this.authService.currentUser() !== null;
  }

  ajouterParcelle(): void {
    this.parcelles.push({
      index: this.parcelles.length + 1,
      numTitreFoncier: '',
      variete: '',
      // Identifiant de délégation volontairement omis : aucune valeur fictive
      // (ex. 1) n'est préremplie — il sera saisi par l'utilisateur.
      prixUnitaire: 0,
      superficie: 0,
      localite: ''
    });
  }

  supprimerParcelle(index: number): void {
    this.parcelles.splice(index, 1);
  }

  onSubmit(): void {
    this.errorMessage = '';
    this.successMessage = '';
    if (this.parcelles.length === 0) {
      this.errorMessage = 'Veuillez ajouter au moins une parcelle.';
      return;
    }

    this.isSubmitting = true;
    const user = this.authService.currentUser();
    const payload = {
      // Ids de session réels uniquement — jamais remplacés par 1 ; omis si la session est absente.
      agenceId: user?.agenceId,
      societeId: user?.societeId ?? undefined,
      dateEffet: this.formData.dateEffet,
      zone: this.formData.zone,
      parcelles: this.parcelles,
      detailsJson: JSON.stringify({ parcellesCount: this.parcelles.length })
    };

    this.greleService.creerDevis(payload).subscribe({
      next: (res) => {
        this.successMessage = `Devis Grêle créé avec succès ! Numéro : ${res.devis?.numeroDevis || res.numeroDevis}`;
        this.isSubmitting = false;
        this.parcelles = [];
      },
      error: (err) => {
        this.errorMessage = err.error?.message || 'Erreur lors de la création du devis Grêle.';
        this.isSubmitting = false;
      }
    });
  }
}
