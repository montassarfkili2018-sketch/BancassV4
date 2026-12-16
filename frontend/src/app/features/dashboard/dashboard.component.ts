import { CommonModule } from '@angular/common';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

interface DashboardData {
  totalContrats: number;
  contratsActifs: number;
  contratsAttente: number;
  contratsAnnules: number;
  primeTotaleTtc: number;
  totalEncaisse: number;
  resteAEncaisser: number;
  piecesEnAttente: number;
  repartitionProduits: Array<{ produitCode: string; libelle: string; count: number; montantTtc: number }>;
  derniersContrats: Array<{
    id: number;
    numeroPolice: string;
    produitCode: string;
    souscripteurNom: string;
    primeTtc: number;
    statut: string;
  }>;
  dernieresOperations: Array<{
    id: number;
    horodatage: string;
    utilisateurNom: string;
    module: string;
    action: string;
    entiteRef: string;
    details: string;
  }>;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="dashboard">
      <div class="welcome-row">
        <div>
          <div class="section-eyebrow">VOTRE ACTIVITÉ EN UN COUP D’ŒIL</div>
          <h1>Tableau de bord</h1>
          <p>Les indicateurs clés de votre activité bancassurance.</p>
        </div>
        @if (auth.hasPermission('SOUSCRIPTION_CREATE')) {
          <a class="primary-link" routerLink="/souscription/ASSISTANCE_VOYAGE">Nouvelle souscription <span>↗</span></a>
        }
      </div>

      @if (loading) {
        <div class="loading-panel">Chargement des indicateurs…</div>
      } @else if (errorMessage) {
        <div class="error-panel" role="alert">{{ errorMessage }}</div>
      } @else if (data) {
        <div class="stats-grid">
          <article class="stat-card stat-card-highlight">
            <span class="stat-label">Contrats actifs</span>
            <strong>{{ data.contratsActifs | number }}</strong>
            <span class="stat-note">sur {{ data.totalContrats | number }} contrats</span>
            <span class="stat-icon">↗</span>
          </article>
          <article class="stat-card">
            <span class="stat-label">Primes TTC</span>
            <strong>{{ data.primeTotaleTtc | number:'1.0-0' }} <small>TND</small></strong>
            <span class="stat-note">volume total souscrit</span>
            <span class="stat-icon">◇</span>
          </article>
          <article class="stat-card">
            <span class="stat-label">À encaisser</span>
            <strong>{{ data.resteAEncaisser | number:'1.0-0' }} <small>TND</small></strong>
            <span class="stat-note">{{ data.contratsAttente | number }} en attente de paiement</span>
            <span class="stat-icon">◷</span>
          </article>
          <article class="stat-card">
            <span class="stat-label">Pièces à traiter</span>
            <strong>{{ data.piecesEnAttente | number }}</strong>
            <span class="stat-note">documents reçus</span>
            <span class="stat-icon">▤</span>
          </article>
        </div>

        <div class="content-grid">
          <section class="content-card">
            <div class="card-title-row">
              <div><span class="section-eyebrow">PORTEFEUILLE</span><h2>Répartition par produit</h2></div>
              <span class="card-count">{{ data.repartitionProduits.length }} produits</span>
            </div>
            @for (product of data.repartitionProduits; track product.produitCode; let index = $index) {
              <div class="product-row">
                <div class="product-label"><span class="product-dot dot-{{ index % 3 }}"></span><strong>{{ product.libelle }}</strong><span>{{ product.count }} contrats</span></div>
                <div class="product-track"><span [style.width.%]="share(product.count)"></span></div>
                <div class="product-value">{{ product.montantTtc | number:'1.0-0' }} <small>TND</small></div>
              </div>
            } @empty {
              <p class="empty-note">Aucun produit référencé pour le moment.</p>
            }
          </section>

          <section class="content-card recent-card">
            <div class="card-title-row">
              <div><span class="section-eyebrow">DERNIÈRES ÉMISSIONS</span><h2>Contrats récents</h2></div>
              @if (auth.hasPermission('CONSULTATION_CONTRATS')) {
                <a routerLink="/consultation/contrats">Voir tout <span>→</span></a>
              }
            </div>
            @for (contract of data.derniersContrats; track contract.id) {
              <div class="contract-row">
                <div class="contract-avatar">{{ contract.souscripteurNom.charAt(0) }}</div>
                <div class="contract-details"><strong>{{ contract.souscripteurNom }}</strong><span>{{ contract.numeroPolice }} · {{ contract.produitCode }}</span></div>
                <div class="contract-amount">{{ contract.primeTtc | number:'1.0-0' }} <small>TND</small></div>
              </div>
            } @empty {
              <p class="empty-note">Les nouveaux contrats apparaîtront ici.</p>
            }
          </section>
        </div>

        <section class="content-card operations-card">
          <div class="card-title-row">
            <div><span class="section-eyebrow">TRAÇABILITÉ</span><h2>Dernières opérations</h2></div>
            @if (auth.hasPermission('CONSULTATION_HISTORIQUE')) {
              <a routerLink="/consultation/historique">Voir l’historique <span>→</span></a>
            }
          </div>
          @for (operation of data.dernieresOperations; track operation.id) {
            <article class="operation-row">
              <div class="operation-copy">
                <strong>{{ operation.module }} · {{ operation.action }} <span>{{ operation.entiteRef }}</span></strong>
                <p>{{ operation.details }}</p>
              </div>
              <div class="operation-meta">
                <time>{{ operation.horodatage | date:'short' }}</time>
                <span>{{ operation.utilisateurNom }}</span>
              </div>
            </article>
          } @empty {
            <p class="empty-note">Aucune opération enregistrée sur ce périmètre.</p>
          }
        </section>
      }
    </section>
  `,
  styles: [`
    .dashboard { display: grid; gap: 26px; }
    .welcome-row { display: flex; align-items: end; justify-content: space-between; gap: 20px; }
    .section-eyebrow { color: #809176; font-size: 9px; font-weight: 800; letter-spacing: .15em; }
    h1 { margin: 8px 0 5px; color: #17332a; font-family: Georgia, 'Times New Roman', serif; font-size: clamp(29px, 3vw, 38px); font-weight: 400; letter-spacing: -.04em; }
    .welcome-row p { margin: 0; color: #849087; font-size: 12px; }
    .primary-link { display: inline-flex; align-items: center; gap: 18px; min-height: 41px; padding: 0 16px; border-radius: 8px; color: #f8faf3; background: #1b4033; text-decoration: none; font-size: 11px; font-weight: 700; transition: background .2s, transform .2s; }
    .primary-link:hover { transform: translateY(-1px); background: #285643; }
    .primary-link span { color: #c5d98a; font-size: 16px; }
    .stats-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
    .stat-card { position: relative; min-height: 128px; display: flex; flex-direction: column; align-items: flex-start; gap: 10px; overflow: hidden; padding: 20px; border: 1px solid #e9eee8; border-radius: 12px; background: #fff; box-shadow: 0 5px 18px rgba(28,55,37,.025); }
    .stat-card-highlight { color: #f5f8ee; border-color: #163d30; background: linear-gradient(135deg,#173e31,#285842); }
    .stat-label { color: #8c978d; font-size: 10px; font-weight: 700; }
    .stat-card-highlight .stat-label, .stat-card-highlight .stat-note { color: #b8cdbb; }
    .stat-card strong { color: #1c3b2e; font-size: 26px; font-weight: 650; letter-spacing: -.04em; line-height: 1; }
    .stat-card-highlight strong { color: #fff; }
    .stat-card strong small, .product-value small, .contract-amount small { font-size: 9px; font-weight: 600; letter-spacing: 0; }
    .stat-note { color: #9aa39a; font-size: 9px; }
    .stat-icon { position: absolute; right: 15px; top: 15px; width: 28px; height: 28px; display: grid; place-items: center; border-radius: 8px; color: #7d9a5c; background: #f1f5e9; font-size: 15px; }
    .stat-card-highlight .stat-icon { color: #d6e5aa; background: rgba(255,255,255,.1); }
    .content-grid { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, .95fr); gap: 16px; }
    .content-card { min-width: 0; padding: 22px; border: 1px solid #e9eee8; border-radius: 12px; background: #fff; }
    .card-title-row { display: flex; align-items: center; justify-content: space-between; gap: 15px; margin-bottom: 23px; }
    .card-title-row h2 { margin: 5px 0 0; color: #203b2e; font-size: 15px; font-weight: 700; }
    .card-count { color: #909b91; font-size: 10px; }
    .product-row { display: grid; grid-template-columns: minmax(0, 1fr) 100px 90px; align-items: center; gap: 14px; padding: 12px 0; border-top: 1px solid #f0f2ee; }
    .product-label { min-width: 0; display: grid; grid-template-columns: 7px minmax(0, 1fr); align-items: center; gap: 4px 8px; }
    .product-label strong { overflow: hidden; color: #3c4d41; text-overflow: ellipsis; white-space: nowrap; font-size: 10px; }
    .product-label span:last-child { grid-column: 2; color: #a3aaa3; font-size: 9px; }
    .product-dot { grid-row: span 2; width: 7px; height: 7px; border-radius: 50%; background: #86a857; }
    .dot-1 { background: #628e91; } .dot-2 { background: #d1ad62; }
    .product-track { height: 5px; overflow: hidden; border-radius: 5px; background: #eef1ec; }
    .product-track span { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg,#719653,#b8cb7c); transition: width .5s ease; }
    .product-value { color: #4a5d4d; text-align: right; white-space: nowrap; font-size: 10px; font-weight: 700; }
    .product-value small { color: #9aa59a; }
    .recent-card .card-title-row a { color: #62814b; text-decoration: none; white-space: nowrap; font-size: 10px; font-weight: 700; }
    .operations-card .card-title-row a { color: #62814b; text-decoration: none; white-space: nowrap; font-size: 10px; font-weight: 700; }
    .operation-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; padding: 13px 0; border-top: 1px solid #f0f2ee; }
    .operation-copy { min-width: 0; }
    .operation-copy strong { color: #3b4e40; font-size: 10px; }
    .operation-copy strong span { color: #718273; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-weight: 500; }
    .operation-copy p { margin: 4px 0 0; color: #89968b; font-size: 9px; }
    .operation-meta { display: grid; gap: 4px; flex: 0 0 auto; color: #89968b; text-align: right; font-size: 9px; }
    .contract-row { display: flex; align-items: center; gap: 10px; padding: 12px 0; border-top: 1px solid #f0f2ee; }
    .contract-avatar { width: 30px; height: 30px; display: grid; place-items: center; flex: 0 0 auto; border-radius: 9px; color: #45694d; background: #edf3e6; font-size: 11px; font-weight: 800; }
    .contract-details { min-width: 0; display: grid; flex: 1; gap: 4px; }
    .contract-details strong { overflow: hidden; color: #3b4e40; text-overflow: ellipsis; white-space: nowrap; font-size: 10px; }
    .contract-details span { overflow: hidden; color: #9ba49c; text-overflow: ellipsis; white-space: nowrap; font-size: 9px; }
    .contract-amount { color: #38543f; text-align: right; white-space: nowrap; font-size: 10px; font-weight: 700; }
    .contract-amount small { color: #9ba49c; }
    .empty-note, .loading-panel, .error-panel { padding: 25px 12px; color: #879288; text-align: center; font-size: 11px; }
    .error-panel { border: 1px solid #f0d7d0; border-radius: 9px; color: #8d3529; background: #fff4f0; line-height: 1.6; }
    @media (max-width: 1000px) { .stats-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } .content-grid { grid-template-columns: 1fr; } }
    @media (max-width: 560px) { .welcome-row { align-items: flex-start; flex-direction: column; } .stats-grid { gap: 9px; } .stat-card { min-height: 115px; padding: 15px; } .product-row { grid-template-columns: minmax(0, 1fr) 68px 74px; gap: 9px; } .content-card { padding: 17px; } }
  `],
})
export class DashboardComponent implements OnInit {
  private readonly http = inject(HttpClient);
  readonly auth = inject(AuthService);

  data: DashboardData | null = null;
  loading = true;
  errorMessage = '';

  ngOnInit(): void {
    this.http.get<DashboardData>('/api/v1/dashboard').subscribe({
      next: (data) => {
        this.data = data;
        this.loading = false;
      },
      error: (error: unknown) => {
        this.errorMessage = error instanceof HttpErrorResponse && error.status === 0
          ? 'Le backend ne répond pas. Vérifiez que le serveur API est démarré sur le port 3000.'
          : 'Impossible de charger le tableau de bord. Vérifiez les droits de votre compte et réessayez.';
        this.loading = false;
      },
    });
  }

  share(count: number): number {
    const total = this.data?.repartitionProduits.reduce((sum, product) => sum + product.count, 0) ?? 0;
    if (total === 0) return 0;
    return Math.max(4, Math.round((count / total) * 100));
  }
}
