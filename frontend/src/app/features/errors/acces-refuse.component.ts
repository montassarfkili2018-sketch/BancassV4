import { Component, DestroyRef, OnInit, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, ActivatedRoute } from '@angular/router';

/**
 * Page d'accès refusé (403 / permission manquante).
 *
 * Remplace la redirection silencieuse vers le Dashboard : le refus devient
 * explicite, la page visée est affichée, et l'utilisateur reste dans son
 * espace (barre latérale intacte) au lieu d'être redirigé.
 */
@Component({
  selector: 'app-acces-refuse',
  standalone: true,
  template: `
    <div class="status-page">
      <div class="status-card">
        <div class="status-badge" aria-hidden="true">403</div>
        <div class="status-kicker">ACCÈS REFUSÉ</div>
        <h1>Vous n'avez pas accès à cette page.</h1>
        <p>
          Cette page nécessite une permission qui n'est pas associée à votre profil
          @if (cheminPage) {
            ({{ cheminPage }})
          }
        </p>
        <div class="status-actions">
          <button type="button" class="status-button status-button-primary" (click)="goDashboard()">
            Revenir au tableau de bord
          </button>
          @if (cheminPage) {
            <button type="button" class="status-button status-button-secondary" (click)="goBack()">
              Revenir en arrière
            </button>
          }
        </div>
        <p class="status-hint">Si vous pensez que c'est une erreur, contactez votre administrateur.</p>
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
    .status-hint { font-size: 11px; color: #9aa39c; }
  `],
})
export class AccesRefuseComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  cheminPage = '';

  ngOnInit(): void {
    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const depuis = params.get('depuis');
        this.cheminPage = typeof depuis === 'string' && depuis.length > 0 ? depuis : '';
      });
  }

  goDashboard(): void {
    void this.router.navigate(['/dashboard']);
  }

  goBack(): void {
    void this.router.navigate(['-']);
  }
}
