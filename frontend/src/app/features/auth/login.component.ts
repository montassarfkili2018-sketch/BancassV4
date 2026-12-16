import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { AuthFlowService } from '../../core/services/auth-flow.service';
import { getApiErrorMessage } from '../../core/services/api-error';

interface BootstrapStatus {
  needsAdminSetup: boolean;
  envPasscodeActive: boolean;
}

type AuthView = 'login' | 'register' | 'unlock-request' | 'unlock-verify' | 'unlock-reset';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="login-page">
      <div class="ambient ambient-one"></div>
      <div class="ambient ambient-two"></div>
      <div class="ambient ambient-three"></div>
      <div class="grain"></div>

      <main class="login-layout">
        <section class="intro-panel">
          <div class="eyebrow"><span></span> PORTAIL DE BANCASSURANCE</div>
          <h1>La confiance<br>en mouvement.</h1>
          <p>Un espace unifié pour accompagner chaque client, chaque projet et chaque étape de sa vie.</p>
          <div class="intro-rule"><span></span><span></span><span></span></div>
          <div class="intro-footnote">Une collaboration entre expertise bancaire et protection assurantielle.</div>
        </section>

        <section class="login-card">
          <div class="brand-row">
            <img src="/assets/logos/star-assurances.png" alt="STAR Assurances">
            <span class="brand-separator"></span>
            <img class="stb-logo" src="/assets/logos/stb.png" alt="STB Bank">
          </div>

          @if (statusLoading) {
            <div class="status-message">Connexion au service sécurisé…</div>
          } @else if (statusError) {
            <div class="error-message" role="alert">{{ statusError }}</div>
            <button class="button button-secondary retry-button" type="button" (click)="loadStatus()">Réessayer</button>
          } @else if (needsAdminSetup) {
            <div class="card-heading">
              <div class="card-kicker">PREMIÈRE CONNEXION</div>
              <h2>Créer votre accès</h2>
              <p>Configurez le compte administrateur principal pour initialiser le portail.</p>
            </div>
            <form (ngSubmit)="createAdmin()" #setupForm="ngForm">
              <label>Nom complet
                <input [(ngModel)]="setup.nomComplet" name="nomComplet" autocomplete="name" required minlength="3" placeholder="Votre nom et prénom">
              </label>
              <label>Adresse e-mail
                <input [(ngModel)]="setup.email" name="email" type="email" autocomplete="email" required placeholder="nom@exemple.tn">
              </label>
              <label>Identifiant
                <input [(ngModel)]="setup.username" name="username" autocomplete="username" required minlength="3" placeholder="Choisissez un identifiant">
              </label>
              <label>Mot de passe
                <input [(ngModel)]="setup.password" name="password" type="password" autocomplete="new-password" required minlength="8" placeholder="8 caractères minimum">
              </label>
              @if (formError) { <div class="error-message" role="alert">{{ formError }}</div> }
              <button class="button button-primary" type="submit" [disabled]="setupForm.invalid || submitting">
                {{ submitting ? 'Création en cours…' : 'Créer le compte administrateur' }}
              </button>
            </form>
          } @else if (mode === 'login') {
            <div class="card-heading">
              <div class="card-kicker">VOTRE ESPACE PROFESSIONNEL</div>
              <h2>Bon retour.</h2>
              <p>Connectez-vous avec vos identifiants pour accéder à votre espace.</p>
            </div>
            <form (ngSubmit)="login()" #loginForm="ngForm">
              <label>Identifiant
                <input [(ngModel)]="username" name="username" autocomplete="username" required placeholder="Votre identifiant">
              </label>
              <label>Mot de passe
                <input [(ngModel)]="password" name="password" type="password" autocomplete="current-password" required placeholder="Votre mot de passe">
              </label>
              @if (successMessage) { <div class="success-message" role="status">{{ successMessage }}</div> }
              @if (formError) { <div class="error-message" role="alert">{{ formError }}</div> }
              <button class="button button-primary" type="submit" [disabled]="loginForm.invalid || submitting">
                {{ submitting ? 'Vérification…' : 'Accéder à mon espace' }} <span aria-hidden="true">→</span>
              </button>
            </form>
          } @else if (mode === 'register') {
            <div class="card-heading">
              <div class="card-kicker">NOUVEAU COMPTE</div>
              <h2>Créer votre accès</h2>
              <p>Votre compte sera créé sur l’agence configurée par l’administrateur.</p>
            </div>
            <form (ngSubmit)="register()" #registerForm="ngForm">
              <label>Nom complet
                <input [(ngModel)]="registration.nomComplet" name="registrationName" autocomplete="name" required minlength="3" maxlength="120" placeholder="Votre nom et prénom">
              </label>
              <label>Adresse e-mail
                <input [(ngModel)]="registration.email" name="registrationEmail" type="email" autocomplete="email" required maxlength="254" placeholder="nom@exemple.tn">
              </label>
              <label>Identifiant
                <input [(ngModel)]="registration.username" name="registrationUsername" autocomplete="username" required minlength="3" maxlength="32" pattern="[A-Za-z0-9._-]+" placeholder="Choisissez un identifiant">
              </label>
              <label>Mot de passe
                <input [(ngModel)]="registration.password" name="registrationPassword" type="password" autocomplete="new-password" required minlength="12" maxlength="128" placeholder="12 caractères minimum">
              </label>
              <label>Confirmer le mot de passe
                <input [(ngModel)]="registration.passwordConfirmation" name="registrationPasswordConfirmation" type="password" autocomplete="new-password" required minlength="12" maxlength="128" placeholder="Saisissez à nouveau le mot de passe">
              </label>
              @if (formError) { <div class="error-message" role="alert">{{ formError }}</div> }
              <button class="button button-primary" type="submit" [disabled]="registerForm.invalid || submitting">
                {{ submitting ? 'Création en cours…' : 'Créer mon compte' }}
              </button>
            </form>
          } @else if (mode === 'unlock-request') {
            <div class="card-heading">
              <div class="card-kicker">RÉCUPÉRATION SÉCURISÉE</div>
              <h2>Débloquer mon compte</h2>
              <p>Indiquez votre identifiant ou adresse e-mail. Si le compte est automatiquement bloqué, un code sera envoyé à l’adresse associée.</p>
            </div>
            <form (ngSubmit)="requestUnlock()" #unlockRequestForm="ngForm">
              <label>Identifiant ou adresse e-mail
                <input [(ngModel)]="unlockIdentifier" name="unlockIdentifier" autocomplete="username" required maxlength="254" placeholder="Identifiant ou nom@exemple.tn">
              </label>
              @if (formError) { <div class="error-message" role="alert">{{ formError }}</div> }
              <button class="button button-primary" type="submit" [disabled]="unlockRequestForm.invalid || submitting">
                {{ submitting ? 'Envoi en cours…' : 'Envoyer le code' }}
              </button>
            </form>
          } @else if (mode === 'unlock-verify') {
            <div class="card-heading">
              <div class="card-kicker">VÉRIFICATION</div>
              <h2>Saisir le code</h2>
              <p>{{ successMessage || 'Si les informations correspondent à un compte bloqué éligible, un code sera envoyé à son adresse e-mail.' }}</p>
            </div>
            <form (ngSubmit)="verifyUnlock()" #unlockVerifyForm="ngForm">
              <label>Code reçu par e-mail
                <input [(ngModel)]="unlockCode" name="unlockCode" inputmode="numeric" autocomplete="one-time-code" required minlength="8" maxlength="8" pattern="[0-9]{8}" placeholder="Code à 8 chiffres">
              </label>
              @if (formError) { <div class="error-message" role="alert">{{ formError }}</div> }
              <button class="button button-primary" type="submit" [disabled]="unlockVerifyForm.invalid || submitting">
                {{ submitting ? 'Vérification…' : 'Vérifier le code' }}
              </button>
            </form>
          } @else {
            <div class="card-heading">
              <div class="card-kicker">NOUVEAU MOT DE PASSE</div>
              <h2>Récupérer mon accès</h2>
              <p>Choisissez un nouveau mot de passe d’au moins 12 caractères.</p>
            </div>
            <form (ngSubmit)="resetUnlock()" #unlockResetForm="ngForm">
              <label>Nouveau mot de passe
                <input [(ngModel)]="newPassword" name="newPassword" type="password" autocomplete="new-password" required minlength="12" maxlength="128" placeholder="12 caractères minimum">
              </label>
              <label>Confirmer le nouveau mot de passe
                <input [(ngModel)]="newPasswordConfirmation" name="newPasswordConfirmation" type="password" autocomplete="new-password" required minlength="12" maxlength="128" placeholder="Saisissez à nouveau le mot de passe">
              </label>
              @if (formError) { <div class="error-message" role="alert">{{ formError }}</div> }
              <button class="button button-primary" type="submit" [disabled]="unlockResetForm.invalid || submitting">
                {{ submitting ? 'Mise à jour…' : 'Réinitialiser le mot de passe' }}
              </button>
            </form>
          }

          @if (!statusLoading && !statusError && !needsAdminSetup) {
            <div class="auth-links">
              @if (mode === 'login') {
                <button type="button" class="auth-link" (click)="showRegistration()">S’inscrire</button>
                <button type="button" class="auth-link" (click)="showUnlockRequest()">Débloquer mon compte</button>
              } @else {
                <button type="button" class="auth-link" (click)="returnToLogin()">Retour à la connexion</button>
              }
            </div>
          }
          <div class="card-footer">
            <span class="lock-icon" aria-hidden="true">●</span>
            Connexion protégée · Vos données restent confidentielles
          </div>
        </section>
      </main>
      <footer class="login-footer"><span>© 2026 STAR Assurances · STB</span><span>PORTAIL SÉCURISÉ</span></footer>
    </div>
  `,
  styles: [`
    :host { display: block; min-height: 100vh; }
    .login-page { position: relative; min-height: 100vh; display: grid; place-items: center; overflow: hidden; padding: 44px 26px 72px; color: #f4f4e9; background: radial-gradient(ellipse at 16% 12%, #19473c 0, transparent 38%), radial-gradient(ellipse at 88% 80%, #243d2b 0, transparent 34%), #071b18; }
    .ambient { position: absolute; width: 38vw; min-width: 280px; aspect-ratio: 1; border-radius: 50%; filter: blur(80px); opacity: .21; pointer-events: none; animation: drift 17s ease-in-out infinite alternate; }
    .ambient-one { top: -19%; left: -12%; background: #9bbc40; }
    .ambient-two { right: -15%; bottom: -28%; background: #087c78; animation-delay: -7s; }
    .ambient-three { top: 48%; left: 44%; width: 20vw; background: #d5bd79; opacity: .08; animation-delay: -3s; }
    .grain { position: absolute; inset: 0; opacity: .06; pointer-events: none; background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.25'/%3E%3C/svg%3E"); }
    .login-layout { position: relative; z-index: 1; width: min(1110px, 100%); display: grid; grid-template-columns: 1fr minmax(360px, 460px); align-items: center; gap: clamp(48px, 9vw, 130px); }
    .intro-panel { max-width: 470px; padding: 20px 0; animation: rise-in .7s both; }
    .eyebrow, .card-kicker { color: #b8d36e; font-size: 10px; font-weight: 800; letter-spacing: .18em; }
    .eyebrow { display: flex; align-items: center; gap: 10px; }
    .eyebrow span { width: 7px; height: 7px; border-radius: 50%; background: #c4db77; box-shadow: 0 0 14px #c4db77; }
    .intro-panel h1 { margin: 25px 0 18px; color: #f4f5e9; font-family: Georgia, 'Times New Roman', serif; font-size: clamp(48px, 6vw, 76px); font-weight: 400; line-height: .99; letter-spacing: -.055em; }
    .intro-panel p { max-width: 380px; margin: 0; color: #bac9bf; font-size: 15px; line-height: 1.8; }
    .intro-rule { display: flex; gap: 6px; margin: 39px 0 16px; }
    .intro-rule span { width: 26px; height: 2px; background: #a4c55a; }
    .intro-rule span:nth-child(2) { width: 13px; opacity: .55; }
    .intro-rule span:nth-child(3) { width: 6px; opacity: .3; }
    .intro-footnote { max-width: 340px; color: #89a197; font-size: 11px; line-height: 1.65; }
    .login-card { padding: clamp(28px, 4vw, 45px); color: #17241d; background: rgba(250, 251, 247, .97); border: 1px solid rgba(255,255,255,.5); border-radius: 18px; box-shadow: 0 28px 90px rgba(0,0,0,.32); animation: rise-in .7s .08s both; backdrop-filter: blur(18px); }
    .brand-row { display: flex; align-items: center; justify-content: center; gap: 18px; padding-bottom: 27px; border-bottom: 1px solid #e8ece5; }
    .brand-row img { width: 123px; height: 59px; object-fit: contain; }
    .brand-row .stb-logo { width: 126px; }
    .brand-separator { height: 32px; width: 1px; background: #dfe4dc; }
    .card-heading { padding-top: 29px; }
    .card-kicker { color: #69813a; font-size: 9px; }
    .card-heading h2 { margin: 9px 0 7px; color: #14251e; font-family: Georgia, 'Times New Roman', serif; font-size: 31px; font-weight: 400; letter-spacing: -.035em; }
    .card-heading p { margin: 0 0 23px; color: #79837c; font-size: 12px; line-height: 1.65; }
    form { display: grid; gap: 15px; }
    label { display: grid; gap: 7px; color: #47574d; font-size: 11px; font-weight: 700; }
    input { width: 100%; box-sizing: border-box; height: 44px; padding: 0 13px; border: 1px solid #dfe5dc; border-radius: 8px; outline: 0; color: #1b2b22; background: #fff; font: inherit; font-size: 13px; transition: border-color .2s, box-shadow .2s; }
    input::placeholder { color: #a8b0aa; font-weight: 400; }
    input:focus { border-color: #708d4a; box-shadow: 0 0 0 3px rgba(141,168,91,.16); }
    .button { min-height: 47px; display: flex; align-items: center; justify-content: center; gap: 13px; margin-top: 3px; border: 0; border-radius: 8px; font: inherit; font-size: 12px; font-weight: 750; cursor: pointer; transition: transform .18s, background .18s, opacity .18s; }
    .button:enabled:hover { transform: translateY(-1px); }
    .button:disabled { opacity: .5; cursor: not-allowed; }
    .button-primary { color: #f9fbf4; background: #173c30; }
    .button-primary:enabled:hover { background: #24543f; }
    .button-primary span { font-size: 17px; font-weight: 400; }
    .button-secondary { color: #244333; background: #e8eee4; }
    .retry-button { width: 100%; margin-top: 13px; }
    .error-message { padding: 10px 12px; border: 1px solid #f3d0c8; border-radius: 7px; color: #8d3529; background: #fff2ef; font-size: 11px; line-height: 1.5; }
    .success-message { padding: 10px 12px; border: 1px solid #cfe5d3; border-radius: 7px; color: #2e6940; background: #eff8f0; font-size: 11px; line-height: 1.5; }
    .auth-links { display: flex; justify-content: space-between; gap: 12px; margin-top: 17px; }
    .auth-link { padding: 3px 0; border: 0; color: #42684e; background: transparent; font: inherit; font-size: 11px; font-weight: 700; cursor: pointer; }
    .auth-link:hover { color: #173c30; text-decoration: underline; }
    .status-message { padding: 50px 0; color: #66776c; text-align: center; font-size: 13px; }
    .card-footer { display: flex; justify-content: center; gap: 7px; margin-top: 23px; color: #9aa39c; font-size: 9px; }
    .lock-icon { color: #5a9567; font-size: 8px; }
    .login-footer { position: absolute; z-index: 1; right: 28px; bottom: 20px; left: 28px; display: flex; justify-content: space-between; color: #7e9a8d; font-size: 9px; letter-spacing: .08em; }
    @keyframes drift { from { transform: translate3d(-4%, -2%, 0) scale(.96); } to { transform: translate3d(6%, 5%, 0) scale(1.08); } }
    @keyframes rise-in { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
    @media (max-width: 780px) {
      .login-page { padding: 30px 18px 68px; }
      .login-layout { max-width: 490px; grid-template-columns: 1fr; gap: 24px; }
      .intro-panel { padding: 0; }
      .intro-panel h1 { margin: 15px 0 9px; font-size: 44px; }
      .intro-panel p { font-size: 12px; line-height: 1.55; }
      .intro-rule, .intro-footnote { display: none; }
      .login-card { padding: 26px 22px; }
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; scroll-behavior: auto !important; transition-duration: .01ms !important; }
    }
  `],
})
export class LoginComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly flow = inject(AuthFlowService);

  statusLoading = true;
  needsAdminSetup = false;
  statusError = '';
  formError = '';
  successMessage = '';
  submitting = false;
  mode: AuthView = 'login';
  username = '';
  password = '';
  setup = { nomComplet: '', email: '', username: '', password: '' };
  registration = { nomComplet: '', email: '', username: '', password: '', passwordConfirmation: '' };
  unlockIdentifier = '';
  unlockCode = '';
  verificationToken = '';
  newPassword = '';
  newPasswordConfirmation = '';

  ngOnInit(): void {
    this.loadStatus();
  }

  loadStatus(): void {
    this.statusLoading = true;
    this.statusError = '';
    this.http.get<BootstrapStatus>('/api/v1/auth/bootstrap-status').subscribe({
      next: (status) => {
        this.needsAdminSetup = status.needsAdminSetup;
        this.statusLoading = false;
      },
      error: (error: unknown) => {
        this.statusError = getApiErrorMessage(error, 'Une erreur inattendue est survenue. Veuillez réessayer.');
        this.statusLoading = false;
      },
    });
  }

  login(): void {
    this.submitting = true;
    this.formError = '';
    this.auth.login(this.username, this.password).subscribe({
      next: () => {
        // Retour à la page visée avant la redirection d'authentification
        // (F5 session expirée, 401…). Sinon : le Dashboard.
        void this.router.navigate([this.flow.redirectAfterAuth()]);
      },
      error: (error: unknown) => {
        this.formError = getApiErrorMessage(error, 'Une erreur inattendue est survenue. Veuillez réessayer.');
        this.submitting = false;
      },
      complete: () => {
        this.submitting = false;
      },
    });
  }

  showRegistration(): void {
    this.mode = 'register';
    this.formError = '';
    this.successMessage = '';
  }

  showUnlockRequest(): void {
    this.mode = 'unlock-request';
    this.formError = '';
    this.successMessage = '';
    this.unlockIdentifier = this.username;
    this.unlockCode = '';
    this.verificationToken = '';
    this.newPassword = '';
    this.newPasswordConfirmation = '';
  }

  returnToLogin(): void {
    this.mode = 'login';
    this.formError = '';
    this.successMessage = '';
    this.verificationToken = '';
    this.unlockCode = '';
    this.registration.password = '';
    this.registration.passwordConfirmation = '';
    this.newPassword = '';
    this.newPasswordConfirmation = '';
  }

  register(): void {
    this.submitting = true;
    this.formError = '';
    this.auth.registerPublicAccount(this.registration).subscribe({
      next: (response) => {
        this.username = response.username;
        this.password = '';
        this.registration.password = '';
        this.registration.passwordConfirmation = '';
        this.mode = 'login';
        this.successMessage = response.message;
      },
      error: (error: unknown) => {
        this.formError = getApiErrorMessage(error, 'Une erreur inattendue est survenue. Veuillez réessayer.');
        this.submitting = false;
      },
      complete: () => {
        this.submitting = false;
      },
    });
  }

  requestUnlock(): void {
    this.submitting = true;
    this.formError = '';
    this.auth.requestAccountUnlock(this.unlockIdentifier).subscribe({
      next: (response) => {
        this.successMessage = response.message;
        this.mode = 'unlock-verify';
      },
      error: (error: unknown) => {
        this.formError = getApiErrorMessage(error, 'Une erreur inattendue est survenue. Veuillez réessayer.');
        this.submitting = false;
      },
      complete: () => {
        this.submitting = false;
      },
    });
  }

  verifyUnlock(): void {
    this.submitting = true;
    this.formError = '';
    this.auth.verifyAccountUnlock(this.unlockIdentifier, this.unlockCode).subscribe({
      next: (response) => {
        this.verificationToken = response.verificationToken;
        this.mode = 'unlock-reset';
      },
      error: (error: unknown) => {
        this.formError = getApiErrorMessage(error, 'Une erreur inattendue est survenue. Veuillez réessayer.');
        this.submitting = false;
      },
      complete: () => {
        this.submitting = false;
      },
    });
  }

  resetUnlock(): void {
    this.formError = '';
    if (this.newPassword !== this.newPasswordConfirmation) {
      this.formError = 'La confirmation du mot de passe ne correspond pas.';
      return;
    }
    this.submitting = true;
    this.auth.resetLockedAccountPassword(
      this.verificationToken,
      this.newPassword,
      this.newPasswordConfirmation,
    ).subscribe({
      next: (response) => {
        this.mode = 'login';
        this.successMessage = response.message;
        this.verificationToken = '';
        this.unlockCode = '';
        this.newPassword = '';
        this.newPasswordConfirmation = '';
        this.password = '';
      },
      error: (error: unknown) => {
        this.formError = getApiErrorMessage(error, 'Une erreur inattendue est survenue. Veuillez réessayer.');
        this.submitting = false;
      },
      complete: () => {
        this.submitting = false;
      },
    });
  }

  createAdmin(): void {
    this.submitting = true;
    this.formError = '';
    this.auth.bootstrapAdmin({
      ...this.setup,
      seedSampleAgencyOperators: false,
    }).subscribe({
      next: () => {
        void this.router.navigate(['/dashboard']);
      },
      error: (error: unknown) => {
        this.formError = getApiErrorMessage(error, 'Une erreur inattendue est survenue. Veuillez réessayer.');
        this.submitting = false;
      },
      complete: () => {
        this.submitting = false;
      },
    });
  }

}
