import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-mot-de-passe',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="module-page">
      <header class="module-heading">
        <div>
          <div class="module-kicker">Sécurité</div>
          <h1>Modification du mot de passe</h1>
          <p>Choisissez un nouveau mot de passe (6 caractères minimum).</p>
        </div>
      </header>

      @if (successMessage()) {
        <div class="notice success" role="status">{{ successMessage() }}</div>
      }

      @if (errorMessage()) {
        <div class="notice error" role="alert">{{ errorMessage() }}</div>
      }

      <section class="module-card" style="max-width:440px">
        <h2>Nouveau mot de passe</h2>
        <form class="form-grid" (ngSubmit)="changePassword()">
          <label class="field" style="grid-column:1 / -1">Mot de passe actuel <span style="color:#a14a3f">*</span>
            <input [(ngModel)]="form.currentPassword" name="currentPassword" type="password" required />
          </label>
          <label class="field" style="grid-column:1 / -1">Nouveau mot de passe <span style="color:#a14a3f">*</span>
            <input [(ngModel)]="form.newPassword" name="newPassword" type="password" required />
          </label>
          <label class="field" style="grid-column:1 / -1">Confirmer le nouveau mot de passe <span style="color:#a14a3f">*</span>
            <input [(ngModel)]="form.confirmPassword" name="confirmPassword" type="password" required />
          </label>
          <div class="form-actions">
            <button class="module-button" type="submit">Mettre à jour le mot de passe</button>
          </div>
        </form>
      </section>
    </section>
  `
})
export class MotDePasseComponent {
  private auth = inject(AuthService);
  form = {
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  };

  successMessage = signal<string | null>(null);
  errorMessage = signal<string | null>(null);

  changePassword(): void {
    this.successMessage.set(null);
    this.errorMessage.set(null);

    if (this.form.newPassword !== this.form.confirmPassword) {
      this.errorMessage.set('Les nouveaux mots de passe ne correspondent pas.');
      return;
    }

    if (this.form.newPassword.length < 6) {
      this.errorMessage.set('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }

    this.auth.changePassword({
      currentPassword: this.form.currentPassword,
      newPassword: this.form.newPassword,
      newPasswordConfirmation: this.form.confirmPassword,
    }).subscribe({
      next: () => {
        this.successMessage.set('Mot de passe modifié avec succès.');
        this.form = { currentPassword: '', newPassword: '', confirmPassword: '' };
      },
      error: () => {
        this.errorMessage.set('Échec de la modification du mot de passe.');
      }
    });
  }
}
