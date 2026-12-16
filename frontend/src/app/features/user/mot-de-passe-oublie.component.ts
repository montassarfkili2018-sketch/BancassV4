import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { getApiErrorMessage } from '../../core/services/api-error';

@Component({
  selector: 'app-mot-de-passe-oublie',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="login-page">
      <div class="ambient ambient-one"></div>
      <div class="ambient ambient-two"></div>
      <div class="grain"></div>

      <main class="reset-layout">
        <section class="login-card">
          <div class="brand-row">
            <img src="/assets/logos/star-assurances.png" alt="STAR Assurances">
            <span class="brand-separator"></span>
            <img class="stb-logo" src="/assets/logos/stb.png" alt="STB Bank">
          </div>

          <div class="card-heading">
            <div class="card-kicker">RÉCUPÉRATION SÉCURISÉE</div>
            <h2>Mot de passe oublié</h2>
            <p>Entrez votre adresse email pour recevoir les instructions de réinitialisation.</p>
          </div>

          @if (successMessage()) {
            <div class="success-message" role="status">{{ successMessage() }}</div>
          }

          @if (errorMessage()) {
            <div class="error-message" role="alert">{{ errorMessage() }}</div>
          }

          <form (ngSubmit)="requestReset()" #resetForm="ngForm">
            <label>Email professionnel
              <input [(ngModel)]="email" name="email" type="email" autocomplete="email" required placeholder="nom@star-assurances.tn">
            </label>
            <button class="button button-primary" type="submit" [disabled]="resetForm.invalid">
              Envoyer le lien de réinitialisation <span aria-hidden="true">→</span>
            </button>
          </form>

          <div class="auth-links">
            <a routerLink="/login" class="auth-link">Retour à la connexion</a>
          </div>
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
    .login-page { position: relative; min-height: 100vh; display: grid; place-items: center; overflow: hidden; padding: 44px 26px 72px; color: #f4f4e9; background: radial-gradient(ellipse at 16% 12%, #19473c 0, transparent 38%), radial-gradient(ellipse at 88% 80%, #243d2b 0, transparent 34%), #071b18; }
    .ambient { position: absolute; width: 38vw; min-width: 280px; aspect-ratio: 1; border-radius: 50%; filter: blur(80px); opacity: .21; pointer-events: none; animation: drift 17s ease-in-out infinite alternate; }
    .ambient-one { top: -19%; left: -12%; background: #9bbc40; }
    .ambient-two { right: -15%; bottom: -28%; background: #087c78; animation-delay: -7s; }
    .grain { position: absolute; inset: 0; opacity: .06; pointer-events: none; background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.25'/%3E%3C/svg%3E"); }
    .reset-layout { position: relative; z-index: 1; width: min(460px, 100%); display: grid; place-items: center; }
    .login-card { width: 100%; padding: clamp(28px, 4vw, 45px); color: #17241d; background: rgba(250, 251, 247, .97); border: 1px solid rgba(255,255,255,.5); border-radius: 18px; box-shadow: 0 28px 90px rgba(0,0,0,.32); animation: rise-in .7s .08s both; backdrop-filter: blur(18px); }
    .brand-row { display: flex; align-items: center; justify-content: center; gap: 18px; padding-bottom: 27px; border-bottom: 1px solid #e8ece5; }
    .brand-row img { width: 123px; height: 59px; object-fit: contain; }
    .brand-row .stb-logo { width: 126px; }
    .brand-separator { height: 32px; width: 1px; background: #dfe4dc; }
    .card-heading { padding-top: 29px; text-align: left; }
    .card-kicker { color: #69813a; font-size: 9px; font-weight: 800; letter-spacing: .18em; }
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
    .error-message { padding: 10px 12px; border: 1px solid #f3d0c8; border-radius: 7px; color: #8d3529; background: #fff2ef; font-size: 11px; line-height: 1.5; }
    .success-message { padding: 10px 12px; border: 1px solid #cfe5d3; border-radius: 7px; color: #2e6940; background: #eff8f0; font-size: 11px; line-height: 1.5; }
    .auth-links { display: flex; justify-content: center; gap: 12px; margin-top: 17px; }
    .auth-link { padding: 3px 0; color: #42684e; font: inherit; font-size: 11px; font-weight: 700; }
    .auth-link:hover { color: #173c30; text-decoration: underline; }
    .card-footer { display: flex; justify-content: center; gap: 7px; margin-top: 23px; color: #9aa39c; font-size: 9px; }
    .lock-icon { color: #5a9567; font-size: 8px; }
    .login-footer { position: absolute; z-index: 1; right: 28px; bottom: 20px; left: 28px; display: flex; justify-content: space-between; color: #7e9a8d; font-size: 9px; letter-spacing: .08em; }
    @keyframes drift { from { transform: translate3d(-4%, -2%, 0) scale(.96); } to { transform: translate3d(6%, 5%, 0) scale(1.08); } }
    @keyframes rise-in { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
    @media (max-width: 780px) { .login-page { padding: 30px 18px 68px; } .login-card { padding: 26px 22px; } }
    @media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; } }
  `]
})
export class MotDePasseOublieComponent {
  private auth = inject(AuthService);
  email = '';
  successMessage = signal<string | null>(null);
  errorMessage = signal<string | null>(null);

  requestReset(): void {
    this.successMessage.set(null);
    this.errorMessage.set(null);

    if (!this.email || !this.email.includes('@')) {
      this.errorMessage.set('Veuillez entrer une adresse email valide.');
      return;
    }

    this.auth.requestPasswordReset({ email: this.email }).subscribe({
      next: () => {
        this.successMessage.set('Si un compte est associé à cet email, un lien de réinitialisation a été envoyé.');
      },
      error: (err) => {
        this.errorMessage.set(getApiErrorMessage(err, 'Échec de l\'envoi du lien de réinitialisation.'));
      }
    });
  }
}
