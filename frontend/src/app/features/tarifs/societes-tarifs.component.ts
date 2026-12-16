import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { inject } from '@angular/core';
import { Subscription } from 'rxjs';
import { getApiErrorMessage } from '../../core/services/api-error';

/**
 * LOT 14.2 — P2 Sociétés & Tarifs : neutralisation des données fictives.
 * Toutes les valeurs inventées (SOC-01/SOC-02, CONV-2026-01, packs 420/850 TND,
 * taux 14 %/19 %, formules tarifaires) ont été supprimées.
 *
 * Onglets réellement alimentés par l'API :
 *  - Sociétés : GET /api/v1/admin/overview → data.societes (Societe réelle).
 * Onglets sans endpoint backend dédié (aucune invention de données, §3) :
 *  - Conventions : indisponible (API absente) → tableau vide + message explicite.
 *  - Packs : indisponibles (API absente) → état vide + message explicite.
 *  - Tarifs & Primes : grilles officielles = réserves R1 (Incendie) / R2 (AV),
 *    en attente des données actuarielles → aucune valeur affichée.
 * Les boutons d'ajout non réalisables sont désactivés (ni alertes, ni faux succès).
 */

interface Societe {
  id: number;
  code: string;
  raisonSociale: string;
  typeEtablissement: 'BANQUE' | 'COMPAGNIE_ASSURANCE';
  actif: boolean;
}

interface AdminOverviewSocietes {
  societes: Societe[];
}

@Component({
  selector: 'app-societes-tarifs',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="module-page">
      <header class="module-heading">
        <div>
          <div class="module-kicker">Référentiels</div>
          <h1>Sociétés, conventions, packs &amp; tarifs</h1>
          <p>Référentiels disponibles via l'API du module administration. Conventions, packs et grilles tarifaires officielles sont indisponibles en l'absence d'endpoints dédiés : les écrans restent affichés, vides et explicites, sans aucune donnée inventée.</p>
        </div>
      </header>

      <nav class="module-tabs" aria-label="Référentiels">
        <button type="button" [class.active]="activeTab === 'societes'" (click)="changerTab('societes')">Sociétés</button>
        <button type="button" [class.active]="activeTab === 'conventions'" (click)="changerTab('conventions')">Conventions</button>
        <button type="button" [class.active]="activeTab === 'packs'" (click)="changerTab('packs')">Packs</button>
        <button type="button" [class.active]="activeTab === 'tarifs'" (click)="changerTab('tarifs')">Tarifs &amp; Primes</button>
      </nav>

      @if (error()) {
        <div class="notice error" role="alert">{{ error() }}</div>
      }

      @if (activeTab === 'societes') {
        <section class="module-card">
          <div class="module-card-head">
            <h2>Liste des Sociétés / Partenaires</h2>
            <div class="head-actions">
              <button class="module-button secondary" type="button" (click)="chargerSocietes()" [disabled]="societesLoading()">Actualiser</button>
              <button class="module-button" type="button" disabled title="Indisponible : aucun endpoint de création de société n'existe dans l'API (GET /api/v1/admin/overview uniquement)">Nouvelle Société</button>
            </div>
          </div>
          @if (societesLoading()) {
            <div class="empty-state">Chargement des sociétés…</div>
          } @else if (!societes().length) {
            <div class="empty-state">Aucune société dans le référentiel.</div>
          } @else {
            <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Raison Sociale</th>
                  <th>Type</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                @for (s of societes(); track s.id) {
                  <tr>
                    <td class="mono">{{ s.code }}</td>
                    <td><strong>{{ s.raisonSociale }}</strong></td>
                    <td>{{ s.typeEtablissement === 'BANQUE' ? 'Banque' : 'Compagnie d\'assurance' }}</td>
                    <td><span class="status-pill" [class.inactif]="!s.actif">{{ s.actif ? 'Actif' : 'Inactif' }}</span></td>
                  </tr>
                }
              </tbody>
            </table>
            </div>
          }
        </section>
      }

      @if (activeTab === 'conventions') {
        <section class="module-card">
          <div class="module-card-head">
            <h2>Conventions Bancaires &amp; Partenariats</h2>
            <button class="module-button" type="button" disabled title="Indisponible : aucun endpoint de conventions n'existe dans l'API">Nouvelle Convention</button>
          </div>
          <div class="notice info">
            Référentiel indisponible : aucun endpoint d'API dédié aux conventions bancaires n'existe dans le
            backend (aucun module « conventions »). Aucune donnée n'est affichée ni inventée.
          </div>
          <div class="empty-state">Tableau vide — aucune convention accessible.</div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Réf</th>
                  <th>Intitulé Convention</th>
                  <th>Partenaire</th>
                  <th>Remise (%)</th>
                </tr>
              </thead>
              <tbody>
                <tr class="row-vide"><td colspan="4" class="cell-vide">Aucune donnée</td></tr>
              </tbody>
            </table>
          </div>
        </section>
      }

      @if (activeTab === 'packs') {
        <section class="module-card">
          <div class="module-card-head">
            <h2>Packs Multirisques &amp; Assurances</h2>
            <button class="module-button" type="button" disabled title="Indisponible : aucun endpoint de packs n'existe dans l'API">Nouveau Pack</button>
          </div>
          <div class="notice info">
            Référentiel indisponible : aucun endpoint d'API dédié aux packs n'existe dans le backend.
            Aucune prime ou pack fictif n'est affiché.
          </div>
          <div class="empty-state">Aucun pack accessible via l'API.</div>
        </section>
      }

      @if (activeTab === 'tarifs') {
        <section class="module-card">
          <h2>Grille Tarifaire &amp; Paramétrage des Primes</h2>
          <p class="module-lead">Les grilles tarifaires officielles ne sont pas encore disponibles dans le backend (réserves R1 Incendie / R2 Assistance Voyage, en attente des données actuarielles). Aucune valeur n'est affichée tant que les grilles officielles ne sont pas alimentées.</p>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Produit</th>
                  <th>Taux Taxe (%)</th>
                  <th>Frais de Dossier (TND)</th>
                  <th>Coef. Batie</th>
                  <th>Coef. Biens</th>
                </tr>
              </thead>
              <tbody>
                <tr class="row-vide"><td colspan="5" class="cell-vide">Grilles officielles non disponibles (réserves R1 / R2 ouvertes)</td></tr>
              </tbody>
            </table>
          </div>
          <div class="notice info">
            Les seules primes affichées dans le système proviennent du moteur tarifaire du backend
            (grille Spring MRH, taux officiels du module) — aucune valeur saisie manuellement ici.
          </div>
        </section>
      }
    </section>
  `,
  styles: [`
    :host { display: block; }
    .module-card-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 17px; }
    .module-card-head h2 { margin-bottom: 0; }
    .module-card-head .module-button { flex: 0 0 auto; }
    .head-actions { display: flex; gap: 8px; }
    .module-lead { font-size: 11px; color: #6f7e72; margin: -10px 0 16px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 10px; }
    .status-pill.inactif { background: #f0f0f0; color: #666; }
    .notice.info { background: #eef4f8; border: 1px solid #9fc2d8; color: #1f4e6b; border-radius: 8px; padding: 10px 14px; margin: 0 0 14px; font-size: 12px; line-height: 1.5; }
    .row-vide .cell-vide { text-align: center; color: #6f7e72; font-size: 11px; padding: 14px; font-style: italic; }
  `]
})
export class SocietesTarifsComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private sub = new Set<Subscription>();

  activeTab: 'societes' | 'conventions' | 'packs' | 'tarifs' = 'societes';
  societes = signal<Societe[]>([]);
  societesLoading = signal(false);
  error = signal('');

  ngOnInit(): void {
    this.chargerSocietes();
  }

  ngOnDestroy(): void {
    this.sub.forEach((s) => s.unsubscribe());
    this.sub.clear();
  }

  changerTab(tab: 'societes' | 'conventions' | 'packs' | 'tarifs'): void {
    this.error.set('');
    this.activeTab = tab;
  }

  chargerSocietes(): void {
    this.error.set('');
    this.societesLoading.set(true);
    this.sub.add(
      this.http.get<AdminOverviewSocietes>('/api/v1/admin/overview').subscribe({
        next: (res) => {
          this.societes.set(res.societes ?? []);
          this.societesLoading.set(false);
        },
        error: (erreur: unknown) => {
          this.societesLoading.set(false);
          const httpErreur = erreur as { status?: number };
          if (httpErreur.status === 403) {
            this.error.set('Permission insuffisante (ADMIN_PARAMETRAGE requise) pour consulter les sociétés.');
          } else {
            this.error.set(getApiErrorMessage(erreur, 'Le chargement des sociétés a échoué.'));
          }
        },
      }),
    );
  }
}
