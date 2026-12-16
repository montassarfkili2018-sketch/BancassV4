import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';

/**
 * Page 404 — route inconnue (routeur wildcard `**`).
 *
 * Avant : tout chemin inconnu redirigeait vers /login, ce qui renvoyait un
 * utilisateur connecté vers la page de connexion. Maintenant : une page
 * d'erreur dédiée, qui n'impose aucune authentification.
 */
@Component({
  selector: 'app-page-introuvable',
  standalone: true,
  template: `
    <div class="status-page">
      <div class="status-card">
        <div class="status-badge" aria-hidden="true">404</div>
        <div class="status-kicker">PAGE INTROUVABLE</div>
        <h1>Cette page n'existe pas.</h1>
        <p>Le lien que vous avez suivi est peut-être erroné, ou la page a été déplacée.</p>
        <div class="status-actions">
          <button type="button" class="status-button status-button-primary" (click)="goDashboard()">
            Revenir au tableau de bord
          </button>
          <button type="button" class="status-button status-button-secondary" (click)="goHome()">
            Retour à l'accueil
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; min-height: 100vh; }
    .status-page { min-height: 100vh; display: grid; place-items: center; padding: 40px 24px; background: #f4f6f2; }
    .status-card { width: min(520px, 100%); padding: 40px 34px; text-align: center; color: #17241d; background: #fff; border: 1px solid #e4e9e1; border-radius: 16px; box-shadow: 0 18px 60px rgba(20, 40, 30, .1); }
    .status-badge { margin: 0 auto 18px; width: 84px; height: 84px; display: grid; place-items: center; border-radius: 50%; color: #f8faf3; background: #1b4033; font-size: 26px; font-weight: 800; letter-spacing: -.02em; }
    .status-kicker { color: #69813a; font-size: 10px; font-weight: 800; letter-spacing: .18em; }
    h1 { margin: 8px 0 12px; color: #14251e; font-family: Georgia, 'Times New Roman', serif; font-weight: 400; font-size: 30px; letter-spacing: -.03em; }
    p { margin: 0 0 22px; color: #79837c; font-size: 13px; line-height: 1.65; }
    .status-actions { display: flex; gap: 12px; justify-content: center; flex-wrap: wrap; margin-bottom: 22px; }
    .status-button { min-height: 42px; padding: 0 18px; border: 0; border-radius: 8px; font: inherit; font-size: 12px; font-weight: 700; cursor: pointer; transition: transform .18s, background .18s; }
    .status-button:enabled:hover { transform: translateY(-1px); }
    .status-button-primary { color: #f8faf3; background: #1b4033; }
    .status-button-primary:enabled:hover { background: #24543f; }
    .status-button-secondary { color: #244333; background: #e8eee4; }
  `],
})
export class PageIntrouvableComponent {
  private readonly router = inject(Router);

  goDashboard(): void {
    void this.router.navigate(['/dashboard']);
  }

  goHome(): void {
    void this.router.navigate(['/']);
  }
}
