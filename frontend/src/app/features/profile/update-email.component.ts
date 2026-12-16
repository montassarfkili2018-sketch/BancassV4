import { Component, inject, signal, computed, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { AuthService, UtilisateurSession } from '../../core/services/auth.service';

@Component({
  selector: 'app-update-email',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <section class="module-page">
      <header class="module-heading">
        <div>
          <div class="module-kicker">Mon compte</div>
          <h1>Changer email</h1>
          <p>Modifiez l'adresse e-mail associée à votre compte.</p>
        </div>
      </header>

      @if (successMessage()) {
        <div class="notice success" role="status">{{ successMessage() }}</div>
      }

      @if (errorMessage()) {
        <div class="notice error" role="alert">{{ errorMessage() }}</div>
      }

      <section class="module-card" style="max-width: 520px">
        <h2>Informations du compte</h2>
        <div class="notice info" role="status" style="margin-bottom: 20px;">
          <strong>Sécurité :</strong> La modification de l'adresse e-mail nécessite une vérification du mot de passe actuel côté serveur.
          Cette fonctionnalité est en attente d'un déploiement backend sécurisé. Le formulaire est temporairement désactivé.
        </div>
        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="form-grid">
          <!-- Nom (readonly) -->
          <label class="field">
            Nom
            <input
              [value]="user()?.nomComplet || ''"
              disabled
              class="disabled-field"
              aria-readonly="true" />
          </label>

          <!-- Prénom (readonly) - extracted from nomComplet if needed -->
          <label class="field">
            Prénom
            <input
              [value]="prenom()"
              disabled
              class="disabled-field"
              aria-readonly="true" />
          </label>

          <!-- Login (readonly) -->
          <label class="field">
            Login
            <input
              [value]="user()?.username || ''"
              disabled
              class="disabled-field"
              aria-readonly="true" />
          </label>

          <!-- Nouvel email (required, email format) -->
          <label class="field">
            Nouvel email <span style="color:#a14a3f">*</span>
            <input
              type="email"
              formControlName="newEmail"
              [class.invalid]="isFieldInvalid('newEmail')"
              placeholder="ex: user@gmail.com" />
            @if (isFieldInvalid('newEmail')) {
              <span class="field-error" role="alert">
                @if (form.get('newEmail')?.errors?.['required']) {
                  L'adresse e-mail est obligatoire
                } @else if (form.get('newEmail')?.errors?.['pattern']) {
                  Veuillez saisir une adresse e-mail valide (ex: user&#64;gmail.com)
                }
              </span>
            }
          </label>

          <!-- Mot de passe actuel (required) -->
          <label class="field">
            Mot de passe actuel <span style="color:#a14a3f">*</span>
            <div class="password-wrapper">
              <input
                [type]="showPassword() ? 'text' : 'password'"
                formControlName="currentPassword"
                [class.invalid]="isFieldInvalid('currentPassword')" />
              <button
                type="button"
                class="toggle-password"
                (click)="showPassword.set(!showPassword())"
                [attr.aria-label]="showPassword() ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
                tabindex="-1">
                {{ showPassword() ? '🙈' : '👁️' }}
              </button>
            </div>
            @if (isFieldInvalid('currentPassword')) {
              <span class="field-error" role="alert">
                Veuillez saisir votre mot de passe actuel
              </span>
            }
          </label>

          <div class="form-actions">
            <button
              type="button"
              class="module-button"
              disabled>
              Enregistrer (Indisponible)
            </button>
          </div>
        </form>
      </section>
    </section>
  `,
  styles: [`
    .disabled-field {
      background: #f4f6f2;
      color: #8a948b;
      border-color: #e4eae2;
      cursor: not-allowed;
    }

    .password-wrapper {
      position: relative;
      display: flex;
      align-items: center;
    }

    .password-wrapper input {
      flex: 1;
      padding-right: 48px;
    }

    .toggle-password {
      position: absolute;
      right: 12px;
      background: none;
      border: none;
      cursor: pointer;
      font-size: 1rem;
      line-height: 1;
      padding: 0;
      color: #6b7a6f;
    }

    .toggle-password:hover {
      color: #2d4a3e;
    }

    .field-error {
      font-size: 0.8125rem;
      color: #a14a3f;
      margin-top: 4px;
      display: block;
    }

    input.invalid {
      border-color: #a14a3f;
      box-shadow: 0 0 0 2px rgba(161, 74, 63, 0.15);
    }

    .notice {
      padding: 12px 16px;
      border-radius: 6px;
      margin-bottom: 16px;
      font-size: 0.9375rem;
    }

    .notice.success {
      background: #e8f5e9;
      color: #2e7d32;
      border: 1px solid #a5d6a7;
    }

    .notice.error {
      background: #fdeaea;
      color: #a14a3f;
      border: 1px solid #ef9a9a;
    }

    .form-actions {
      margin-top: 8px;
    }
  `]
})
export class UpdateEmailComponent {
  private auth = inject(AuthService);
  private fb = inject(FormBuilder);

  // Signal réactif au currentUser global (login, logout, refresh)
  user = signal<UtilisateurSession | null>(this.auth.currentUser());

  // Prénom extrait de nomComplet (avant le premier espace)
  prenom = computed(() => {
    const nom = this.user()?.nomComplet || '';
    return nom.split(' ')[0] || '';
  });

  // État du formulaire
  showPassword = signal(false);
  submitting = signal(false);
  successMessage = signal<string | null>(null);
  errorMessage = signal<string | null>(null);

  // Regex email identique au legacy : ^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$
  private readonly EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

  form = this.fb.nonNullable.group({
    newEmail: ['', [Validators.required, Validators.pattern(this.EMAIL_REGEX)]],
    currentPassword: ['', Validators.required],
  });

  constructor() {
    // Synchroniser avec le signal global AuthService
    effect(() => {
      this.user.set(this.auth.currentUser());
    }, { allowSignalWrites: true });
  }

  isFieldInvalid(fieldName: string): boolean {
    const control = this.form.get(fieldName);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  onSubmit(): void {
    // Désactivé en attente de l'implémentation backend sécurisée
  }
}