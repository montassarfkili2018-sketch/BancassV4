import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { inject } from '@angular/core';
import { Subscription } from 'rxjs';
import { getApiErrorMessage } from '../../core/services/api-error';

/**
 * LOT 14.2 — P2 Prélèvements : rebranchement sur l'API réelle /api/v1/prelevements.
 * Le backend est « lots-based » (pas de mandats) : un lot de prélèvement regroupe des
 * lignes (prélèvements) issues de contrats éligibles. Cycle réel :
 *   BROUILLON (préparer) → EMIS (generer-xml) → CLOS (réconcilier), avec import de
 *   rejets (PAIN.002) possible en statut EMIS.
 * Toutes les données fictives (mandats MND-2026, CMI, RIB masqués, alertes de
 * réussite simulées) ont été supprimées. Les montants sont stockés en millimes
 * (÷ 1000 → TND, 3 décimales).
 * « Relance » : aucun endpoint backend ne correspond → message explicite
 * d'indisponibilité, conformément à la mission (ne pas simuler d'exécution).
 */

interface LotPrelevementRow {
  id: number;
  reference: string;
  dateEcheance: string;
  statut: 'BROUILLON' | 'EMIS' | 'CLOS' | 'ANNULE';
  fichierEmisChemin: string | null;
  nbLignes: number;
  montantTotalMillimes: number;
  createdBy: number | null;
  createdAt: string;
  emisAt: string | null;
}

interface LignePrelevementRow {
  id: number;
  lotId: number;
  contratId: number;
  rib: string;
  montantMillimes: number;
  statut: 'A_EMETTRE' | 'ACCEPTE' | 'REJETE';
  motifRejet: string | null;
  dateRejet: string | null;
}

interface ImportRejetsResultat {
  nbRejets: number;
  rejets: Array<{ ligneId: number; contratId: number; motif: string }>;
}

type Tab = 'lots' | 'detail' | 'creer';

@Component({
  selector: 'app-prelevements',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="module-page">
      <header class="module-heading">
        <div>
          <div class="module-kicker">Finance — Encaissement</div>
          <h1>Lots de prélèvement</h1>
          <p>Préparez un lot d'échéances, générez le fichier SEPA (PAIN.001), importez les rejets (PAIN.002), puis réconciliez pour fermer le lot et enregistrer les encaissements.</p>
        </div>
      </header>

      <nav class="tabs" role="tablist">
        <button type="button" class="tab-button" role="tab" [class.active]="activeTab() === 'lots'" (click)="changerTab('lots')">Lots &amp; Suivi</button>
        <button type="button" class="tab-button" role="tab" [class.active]="activeTab() === 'detail'" (click)="changerTab('detail')">Détail du lot</button>
        <button type="button" class="tab-button" role="tab" [class.active]="activeTab() === 'creer'" (click)="changerTab('creer')">Créer un lot</button>
      </nav>

      @if (feedback()) {
        <div class="notice success" role="status">{{ feedback() }}</div>
      }
      @if (error()) {
        <div class="notice error" role="alert">{{ error() }}</div>
      }

      @if (activeTab() === 'lots') {
        <section class="module-card">
          <div class="card-header">
            <h2>Lots de prélèvement</h2>
            <button class="module-button secondary" type="button" (click)="chargerLots()" [disabled]="lotsLoading()">Actualiser</button>
          </div>
          @if (lotsLoading()) {
            <div class="empty-state">Chargement des lots…</div>
          } @else if (!lots().length) {
            <div class="empty-state">Aucun lot de prélèvement. Créez-en un dans l'onglet « Créer un lot ».</div>
          } @else {
            <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Référence</th>
                  <th>Échéance</th>
                  <th>Statut</th>
                  <th>Lignes</th>
                  <th>Montant total (TND)</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (lot of lots(); track lot.id) {
                  <tr>
                    <td>{{ lot.reference }}</td>
                    <td>{{ lot.dateEcheance }}</td>
                    <td><span class="statut" [class.brouillon]="lot.statut === 'BROUILLON'" [class.emis]="lot.statut === 'EMIS'" [class.clos]="lot.statut === 'CLOS'">{{ lot.statut }}</span></td>
                    <td>{{ lot.nbLignes }}</td>
                    <td>{{ (lot.montantTotalMillimes / 1000).toFixed(3) }}</td>
                    <td class="actions">
                      <button class="module-button secondary" type="button" (click)="voirLot(lot)" [disabled]="busy() !== null">Détails</button>
                      @if (lot.statut === 'BROUILLON') {
                        <button class="module-button" type="button" (click)="genererFichier(lot)" [disabled]="busy() !== null" title="Générer le fichier SEPA PAIN.001 (le lot passe en EMIS)">Générer XML</button>
                      }
                      @if (lot.statut === 'EMIS') {
                        <button class="module-button" type="button" (click)="reconcilier(lot)" [disabled]="busy() !== null">Réconcilier</button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
            </div>
          }
        </section>
      }

      @if (activeTab() === 'detail') {
        @if (lotActif()) {
          <section class="module-card">
            <div class="card-header">
              <h2>Lot {{ lotDetail().lot.reference }}</h2>
              <button class="module-button secondary" type="button" (click)="voirLot(lotDetail().lot)" [disabled]="lotDetailsLoading()">Actualiser</button>
            </div>
            <dl class="detail-grid">
              <div><dt>Statut</dt><dd>{{ lotDetail().lot.statut }}</dd></div>
              <div><dt>Date d'échéance</dt><dd>{{ lotDetail().lot.dateEcheance }}</dd></div>
              <div><dt>Lignes</dt><dd>{{ lotDetail().lot.nbLignes }}</dd></div>
              <div><dt>Montant total</dt><dd>{{ (lotDetail().lot.montantTotalMillimes / 1000).toFixed(3) }} TND</dd></div>
              @if (lotDetail().lot.fichierEmisChemin) {
                <div><dt>Fichier émis</dt><dd>{{ lotDetail().lot.fichierEmisChemin }}</dd></div>
              }
            </dl>

            <h3>Prélèvements du lot</h3>
            <div class="table-scroll">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Ligne</th>
                  <th>Contrat</th>
                  <th>RIB</th>
                  <th>Montant (TND)</th>
                  <th>Statut</th>
                  <th>Motif de rejet</th>
                </tr>
              </thead>
              <tbody>
                @for (ligne of lotDetail().lignes; track ligne.id) {
                  <tr>
                    <td>{{ ligne.id }}</td>
                    <td>{{ ligne.contratId }}</td>
                    <td>{{ ligne.rib }}</td>
                    <td>{{ (ligne.montantMillimes / 1000).toFixed(3) }}</td>
                    <td><span class="statut" [class.rejete]="ligne.statut === 'REJETE'">{{ ligne.statut }}</span></td>
                    <td>{{ ligne.motifRejet || '—' }}</td>
                  </tr>
                }
              </tbody>
            </table>
            </div>

            <h3>Rejets du lot (PAIN.002)</h3>
            @if (resultatImport()) {
              <div class="notice success" role="status">{{ resultatImportResultat().nbRejets }} rejet(s) importé(s) et associé(s) aux lignes du lot.</div>
              @if (resultatImportResultat().rejets.length) {
                <div class="table-scroll">
                <table class="data-table">
                  <thead><tr><th>Ligne</th><th>Contrat</th><th>Motif</th></tr></thead>
                  <tbody>
                    @for (r of resultatImportResultat().rejets; track r.ligneId) {
                      <tr><td>{{ r.ligneId }}</td><td>{{ r.contratId }}</td><td>{{ r.motif }}</td></tr>
                    }
                  </tbody>
                </table>
                </div>
              }
            }
            @if (lotDetail().lot.statut === 'EMIS') {
              <div class="form-grid import-grid">
                <label class="field">Fichier de rejets (PAIN.002)
                  <input [(ngModel)]="cheminRejets" name="cheminRejets" placeholder="Chemin du fichier XML de rejets" />
                </label>
                <label class="field">Contenu XML alternatif (optionnel)
                  <textarea [(ngModel)]="contenuRejets" name="contenuRejets" rows="3" placeholder="…ou collez le contenu XML du PAIN.002"></textarea>
                </label>
                <div class="form-actions">
                  <button class="module-button" type="button" (click)="importerRejets()" [disabled]="busy() !== null">Importer les rejets</button>
                </div>
              </div>
            } @else if (lotDetail().lot.statut === 'BROUILLON') {
              <div class="notice info">Le lot doit être au statut EMIS (fichier généré) pour importer des rejets.</div>
            }

            <h3>Régularisation</h3>
            <p class="hint">
              La régularisation réelle du lot se fait par la réconciliation (statut EMIS → CLOS) :
              les lignes acceptées deviennent des encaissements, les rejets conservent leur motif,
              puis le lot est fermé. Une fois le lot CLOS, la réconciliation est refusée (garde 409).
            </p>
            @if (lotDetail().lot.statut === 'EMIS') {
              <button class="module-button" type="button" (click)="reconcilier(lotDetail().lot)" [disabled]="busy() !== null">Réconcilier ce lot</button>
            } @else if (lotDetail().lot.statut === 'CLOS') {
              <div class="notice info">Lot clos — réconciliation effectuée. Opération non répétable.</div>
            }

            <h3>Relance</h3>
            <div class="notice info">
              Opération non disponible : aucun endpoint backend de relance n'existe dans l'API
              /api/v1/prelevements. Seules les opérations réellement implémentées sont proposées ici
              (préparation, génération XML, import de rejets, réconciliation).
            </div>
          </section>
        } @else {
          <section class="module-card">
            <h2>Détail du lot</h2>
            <div class="empty-state">Sélectionnez un lot dans l'onglet « Lots &amp; Suivi ».</div>
          </section>
        }
      }

      @if (activeTab() === 'creer') {
        <section class="module-card">
          <h2>Créer un lot de prélèvement</h2>
          <p class="hint">
            Le lot est construit automatiquement à partir des contrats éligibles à la date d'échéance choisie
            (solde restant de chaque contrat). Aucune ligne n'est saisie manuellement : le contenu du lot
            provient exclusivement du backend.
          </p>
          <form class="form-grid" (ngSubmit)="preparer()">
            <label class="field">Date d'échéance <span style="color:#a14a3f">*</span>
              <input [(ngModel)]="dateEcheance" name="dateEcheance" type="date" required />
            </label>
            <div class="form-actions">
              <button class="module-button" type="submit" [disabled]="busy() !== null">{{ busy() === 'preparer' ? 'Préparation en cours…' : 'Préparer le lot' }}</button>
            </div>
          </form>
          @if (dernierLot()) {
            <div class="notice success" role="status">
              Lot {{ dernierLotInfo().reference }} préparé : {{ dernierLotInfo().nbLignes }} ligne(s),
              {{ (dernierLotInfo().montantTotalMillimes / 1000).toFixed(3) }} TND — statut BROUILLON.
              Génerez le fichier XML depuis l'onglet « Lots &amp; Suivi ».
            </div>
          }
        </section>
      }
    </section>
  `,
  styles: [`
    :host { display: block; }
    .tabs { display: flex; gap: 4px; border-bottom: 2px solid #e3e9e0; margin: 18px 0; }
    .tab-button {
      padding: 10px 20px; cursor: pointer; text-decoration: none; color: #333;
      background: none; border: none; border-bottom: 2px solid transparent; margin-bottom: -2px; font: inherit;
    }
    .tab-button.active { border-bottom-color: #356348; font-weight: bold; color: #356348; }
    .card-header { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
    .card-header h2 { margin: 0; }
    .table-toolbar { display: flex; gap: 8px; margin-bottom: 12px; }
    .table-scroll { overflow-x: auto; }
    .actions { display: flex; gap: 6px; flex-wrap: wrap; }
    .statut { font-size: 12px; font-weight: 700; padding: 2px 8px; border-radius: 10px; background: #eef2ee; }
    .statut.brouillon { background: #f3ecd8; color: #6b5310; }
    .statut.emis { background: #dcecf5; color: #1f4e6b; }
    .statut.clos { background: #e2f0e0; color: #2f5d3a; }
    .statut.rejete { background: #f6e0dd; color: #8c332b; }
    h3 { margin: 22px 0 8px; }
    .detail-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 8px 18px; margin: 0 0 10px; }
    .detail-grid div { display: flex; flex-direction: column; }
    .detail-grid dt { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #7a8a7e; }
    .detail-grid dd { margin: 0; font-size: 14px; }
    .import-grid { margin-top: 10px; }
    .import-grid textarea { width: 100%; padding: 8px 10px; border: 1px solid #cfd8d0; border-radius: 6px; font: inherit; }
    .import-grid .field { grid-column: 1 / -1; }
    .notice.info { background: #eef4f8; border-color: #9fc2d8; color: #1f4e6b; }
  `]
})
export class PrelevementsComponent implements OnInit, OnDestroy {
  private http = inject(HttpClient);
  private sub = new Set<Subscription>();

  activeTab = signal<Tab>('lots');
  feedback = signal('');
  error = signal('');
  lots = signal<LotPrelevementRow[]>([]);
  lotsLoading = signal(false);
  lotActif = signal<{ lot: LotPrelevementRow; lignes: LignePrelevementRow[] } | null>(null);
  lotDetail = (): { lot: LotPrelevementRow; lignes: LignePrelevementRow[] } => this.lotActif()!;
  lotDetailsLoading = signal(false);
  busy = signal<string | null>(null);
  dateEcheance = '';
  dernierLot = signal<{ reference: string; nbLignes: number; montantTotalMillimes: number } | null>(null);
  dernierLotInfo = (): { reference: string; nbLignes: number; montantTotalMillimes: number } => this.dernierLot()!;
  cheminRejets = '';
  contenuRejets = '';
  resultatImport = signal<ImportRejetsResultat | null>(null);
  resultatImportResultat = (): ImportRejetsResultat => this.resultatImport()!;

  ngOnInit(): void {
    this.chargerLots();
  }

  ngOnDestroy(): void {
    this.sub.forEach((s) => s.unsubscribe());
    this.sub.clear();
  }

  changerTab(tab: Tab): void {
    this.feedback.set('');
    this.error.set('');
    this.activeTab.set(tab);
  }

  chargerLots(): void {
    this.lotsLoading.set(true);
    this.sub.add(
      this.http.get<{ lots: LotPrelevementRow[] }>('/api/v1/prelevements/lots').subscribe({
        next: (res) => {
          this.lots.set(res.lots);
          this.lotsLoading.set(false);
        },
        error: (erreur: unknown) => {
          this.lotsLoading.set(false);
          this.error.set(this.permError(erreur, 'Le chargement des lots a échoué.'));
        },
      }),
    );
  }

  voirLot(lot: LotPrelevementRow): void {
    this.error.set('');
    this.resultatImport.set(null);
    this.cheminRejets = '';
    this.contenuRejets = '';
    this.lotDetailsLoading.set(true);
    this.sub.add(
      this.http.get<{ lot: LotPrelevementRow; lignes: LignePrelevementRow[] }>(`/api/v1/prelevements/lots/${lot.id}`).subscribe({
        next: (res) => {
          this.lotActif.set(res);
          this.lotDetailsLoading.set(false);
        },
        error: (erreur: unknown) => {
          this.lotDetailsLoading.set(false);
          const httpErreur = erreur as { status?: number };
          if (httpErreur.status === 404) {
            this.error.set('Lot introuvable.');
          } else {
            this.error.set(this.permError(erreur, 'Le chargement du lot a échoué.'));
          }
        },
      }),
    );
  }

  preparer(): void {
    if (!this.dateEcheance) {
      this.error.set('La date d\'échéance est requise.');
      return;
    }
    this.feedback.set('');
    this.error.set('');
    this.dernierLot.set(null);
    this.busy.set('preparer');
    this.sub.add(
      this.http
        .post<{ lot: LotPrelevementRow; nbLignes: number; montantTotalMillimes: number }>(
          '/api/v1/prelevements/lots/preparer',
          { dateEcheance: this.dateEcheance },
        )
        .subscribe({
          next: (res) => {
            this.busy.set(null);
            this.dernierLot.set({
              reference: res.lot.reference,
              nbLignes: res.nbLignes,
              montantTotalMillimes: res.montantTotalMillimes,
            });
            this.feedback.set(
              `Lot ${res.lot.reference} préparé : ${res.nbLignes} ligne(s) éligible(s), montant total ${
                (res.montantTotalMillimes / 1000).toFixed(3)
              } TND (statut BROUILLON).`,
            );
            this.chargerLots();
          },
          error: (erreur: unknown) => {
            this.busy.set(null);
            const httpErreur = erreur as { status?: number };
            if (httpErreur.status === 400) {
              this.error.set(
                getApiErrorMessage(erreur, 'Aucun contrat éligible pour cette date d\'échéance.'),
              );
            } else {
              this.error.set(this.permError(erreur, 'La préparation du lot a échoué.'));
            }
          },
        }),
    );
  }

  genererFichier(lot: LotPrelevementRow): void {
    this.feedback.set('');
    this.error.set('');
    this.busy.set('generer');
    this.sub.add(
      this.http.post<{ xml: string; cheminFichier: string; lot: LotPrelevementRow }>(
        `/api/v1/prelevements/lots/${lot.id}/generer-xml`,
        {},
      ).subscribe({
        next: (res) => {
          this.busy.set(null);
          this.feedback.set(
            `Fichier SEPA ${res.cheminFichier} généré pour le lot ${lot.reference} — le lot passe au statut EMIS. ` +
            'Importez les rejets (PAIN.002) lorsque la banque les aura émis.',
          );
          this.chargerLots();
          if (this.lotActif() && this.lotActif()!.lot.id === lot.id) this.voirLot(res.lot);
        },
        error: (erreur: unknown) => {
          this.busy.set(null);
          const httpErreur = erreur as { status?: number };
          if (httpErreur.status === 409) {
            this.error.set('Lot déjà émis (statut autre que BROUILLON) — génération refusée.');
          } else if (httpErreur.status === 404) {
            this.error.set('Lot introuvable.');
          } else if (httpErreur.status === 400) {
            this.error.set(getApiErrorMessage(erreur, 'Le lot est vide — aucune ligne à émettre.'));
          } else {
            this.error.set(this.permError(erreur, 'La génération du fichier a échoué.'));
          }
        },
      }),
    );
  }

  importerRejets(): void {
    const lot = this.lotActif();
    if (!lot) return;
    this.feedback.set('');
    this.error.set('');
    this.resultatImport.set(null);
    if (!this.cheminRejets.trim() && !this.contenuRejets.trim()) {
      this.error.set('Fournissez le chemin du fichier de rejets ou son contenu XML.');
      return;
    }
    this.busy.set('importer');
    const corps: { cheminFichier?: string; contenuXml?: string } = {};
    if (this.cheminRejets.trim()) corps.cheminFichier = this.cheminRejets.trim();
    if (this.contenuRejets.trim()) corps.contenuXml = this.contenuRejets;
    this.sub.add(
      this.http.post<ImportRejetsResultat>(`/api/v1/prelevements/lots/${lot.lot.id}/importer-rejets`, corps).subscribe({
        next: (res) => {
          this.busy.set(null);
          this.resultatImport.set(res);
          this.feedback.set(`${res.nbRejets} rejet(s) importé(s) dans le lot ${lot.lot.reference}.`);
          this.voirLot(lot.lot);
        },
        error: (erreur: unknown) => {
          this.busy.set(null);
          const httpErreur = erreur as { status?: number };
          if (httpErreur.status === 400) {
            this.error.set(getApiErrorMessage(erreur, 'Import impossible : lot non émis ou contenu de rejets manquant/illisible.'));
          } else if (httpErreur.status === 404) {
            this.error.set('Lot introuvable.');
          } else {
            this.error.set(this.permError(erreur, 'L\'import des rejets a échoué.'));
          }
        },
      }),
    );
  }

  reconcilier(lot: LotPrelevementRow): void {
    this.feedback.set('');
    this.error.set('');
    this.busy.set('reconcilier');
    this.sub.add(
      this.http
        .post<{ lot: LotPrelevementRow; nbAcceptes: number; nbRejets: number; montantEncaisseMillimes: number }>(
          `/api/v1/prelevements/lots/${lot.id}/reconcilier`,
          {},
        )
        .subscribe({
          next: (res) => {
            this.busy.set(null);
            this.feedback.set(
              `Réconciliation du lot ${lot.reference} : ${res.nbAcceptes} prélèvement(s) accepté(s), ${res.nbRejets} rejet(s), ` +
              `${(res.montantEncaisseMillimes / 1000).toFixed(3)} TND encaissé(s). Le lot est CLOS.`,
            );
            this.chargerLots();
            this.voirLot(res.lot);
          },
          error: (erreur: unknown) => {
            this.busy.set(null);
            const httpErreur = erreur as { status?: number };
            if (httpErreur.status === 409) {
              this.error.set('Lot déjà clos (CLOS) — la réconciliation est une opération définitive, refusée.');
            } else if (httpErreur.status === 400) {
              this.error.set(getApiErrorMessage(erreur, 'Réconciliation impossible : le lot doit être au statut EMIS.'));
            } else if (httpErreur.status === 404) {
              this.error.set('Lot introuvable.');
            } else {
              this.error.set(this.permError(erreur, 'La réconciliation a échoué.'));
            }
          },
        }),
    );
  }

  /** 403 : divergence de permissions (route frontend FINANCE_ENCAISSEMENT vs backend COTISATIONS_GERER) → message explicite, jamais de faux succès. */
  private permError(erreur: unknown, defaut: string): string {
    const httpErreur = erreur as { status?: number };
    if (httpErreur.status === 403) {
      return 'Permission insuffisante (COTISATIONS_GERER requise côté API). Contactez un administrateur.';
    }
    return getApiErrorMessage(erreur, defaut);
  }
}
