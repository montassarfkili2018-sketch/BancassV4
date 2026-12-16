import { Component, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService, UtilisateurSession } from '../../core/services/auth.service';

@Component({
  selector: 'app-profil',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="module-page">
      <header class="module-heading">
        <div>
          <div class="module-kicker">Mon compte</div>
          <h1>Mon profil utilisateur</h1>
          <p>Informations personnelles et rattachement de votre compte.</p>
        </div>
      </header>

      @if (successMessage()) {
        <div class="notice success" role="status">{{ successMessage() }}</div>
      }

      @if (errorMessage()) {
        <div class="notice error" role="alert">{{ errorMessage() }}</div>
      }

      <section class="module-card">
        <h2>Informations personnelles</h2>
        <form class="form-grid" (ngSubmit)="updateProfile()">
          <label class="field">Nom Complet
            <input [(ngModel)]="form.nomComplet" name="nomComplet" required />
          </label>
          <label class="field">Email
            <input [(ngModel)]="form.email" name="email" type="email" required />
          </label>
          <label class="field">Agence Rattachement
            <input [value]="user()?.agenceLibelle || ''" disabled class="disabled-field" />
          </label>
          <label class="field">Profil / Rôle
            <input [value]="user()?.profilLibelle || ''" disabled class="disabled-field" />
          </label>
          <div class="form-actions">
            <button class="module-button" type="submit">Enregistrer les modifications</button>
          </div>
        </form>
      </section>
    </section>
  `,
  styles: [`
    .disabled-field { background: #f4f6f2; color: #8a948b; border-color: #e4eae2; }
  `]
})
export class ProfilComponent {
  private auth = inject(AuthService);

  // Réactif au signal global AuthService.currentUser : login, déconnexion,
  // changement d'utilisateur et rafraîchissement de session mettent à jour
  // les champs en lecture seule (agence, profil) sans figer une ancienne référence.
  user = signal<UtilisateurSession | null>(this.auth.currentUser());

  form = {
    nomComplet: this.user()?.nomComplet || '',
    email: this.user()?.email || ''
  };

  successMessage = signal<string | null>(null);
  errorMessage = signal<string | null>(null);

  constructor() {
    effect(() => {
      this.user.set(this.auth.currentUser());
    }, { allowSignalWrites: true });
  }

  updateProfile(): void {
    this.successMessage.set(null);
    this.errorMessage.set(null);
    this.auth.updateProfile(this.form).subscribe({
      next: () => {
        this.successMessage.set('Profil mis à jour avec succès.');
        // Le service vient de rafraîchir currentUser (tap sur la réponse) :
        // resynchroniser le formulaire sur les données réellement retournées.
        const updated = this.auth.currentUser();
        this.form = {
          nomComplet: updated?.nomComplet || '',
          email: updated?.email || ''
        };
      },
      error: () => {
        this.errorMessage.set('Échec de la mise à jour du profil.');
      }
    });
  }
}
