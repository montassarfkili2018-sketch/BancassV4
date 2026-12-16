import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal, effect, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ContratDto, ContratService } from '../../core/services/contrat.service';
import { AuthService } from '../../core/services/auth.service';
import { getApiErrorMessage } from '../../core/services/api-error';
import { PaginationComponent } from '../../shared/pagination.component';

// Profile types for UI conditional display
type ProfilCode = 'G' | 'AA' | 'TDST' | 'IST' | 'AST' | 'TDST' | 'VST' | 'ASI' | 'VTST' | 'HST' | 'HQST' | 'MSTA' | 'PSTA' | 'AS';

// Product types
const PRODUCT_STD = ['ASSISTANCE_VOYAGE', 'INCENDIE', 'UNIVERSITY_INVESTI'] as const;
const PRODUCT_STA = ['MSTA', 'PSTA'] as const;

// Status types
const STATUSES = [
  { code: 'ACTIF', label: 'Actif' },
  { code: 'EN_ATTENTE_PAIEMENT', label: 'En attente de règlement' },
  { code: 'ANNULE', label: 'Annulé' },
  { code: 'ECHU', label: 'Échu' },
] as const;

@Component({
  selector: 'app-recherche-contrats',
  standalone: true,
  imports: [CommonModule, FormsModule, PaginationComponent],
  template: `
    <section class="module-page">
      <header class="module-heading">
        <div>
          <div class="module-kicker">Consultation &amp; pilotage</div>
          <h1>Consultation des propositions</h1>
          <p>Recherchez, filtrez et reprenez vos propositions</p>
        </div>
      </header>

      <form class="filter-card" (ngSubmit)="charger()">
        @if (showProduitStd()) {
          <label class="filter-field">
            <span>Produit</span>
            <select [(ngModel)]="produitFilter" name="produit" (change)="filterEtat('produitFilter', $event.target)">
              <option value="">Choisir un produit...</option>
              @for (produit of produitsStd(); track produit.idProduit) {
                <option [value]="produit.libelleProduit">{{ produit.libelleProduit }}</option>
              }
            </select>
          </label>
        }

        @if (showProduitSta()) {
          <label class="filter-field">
            <span>Produit</span>
            <select [(ngModel)]="codeProduit" name="produit" (change)="filterEtat('produitFilter', $event.target)">
              <option value="">Choisir un produit...</option>
              @for (produit of produitsSta(); track produit.idProduit) {
                <option [value]="produit.idProduit">{{ produit.libelleProduit }}</option>
              }
            </select>
          </label>
        }

        <label class="search-input">
          <span>N° proposition</span>
          <input
            [(ngModel)]="nadhesionFilter"
            name="nadhesion"
            placeholder="Numéro de la proposition"
            (keyup)="filterTable('propFilter', $event.target)"
          />
        </label>

        <label class="search-input">
          <span>Identifiant client</span>
          <input
            [(ngModel)]="cinFilter"
            name="cin"
            placeholder="Numéro CIN"
            (keyup)="filterTable('cinFilter', $event.target)"
          />
        </label>

        @if (showSociete()) {
          <label class="filter-field">
            <span>Société</span>
            <select [(ngModel)]="codeSocieteFilter" name="societe"
                    [ngModelOptions]="{ standalone: true }"
                    (change)="filterTable('societeFilter', $event.target)"
                    [ngModelOptions]="{ standalone: true }">
              <option [ngValue]="null">Choisir une société...</option>
              @for (societe of listSociete(); track societe.idSociete) {
                <option [ngValue]="societe.idSociete">{{ societe.nomSociete }}</option>
              }
            </select>
          </label>
        }

        @if (showAgence()) {
          <label class="search-input">
            <span>Code agence</span>
            <input
              [(ngModel)]="agenceFilter"
              name="agence"
              placeholder="Code agence"
              (keyup)="filterTable('agenceFilter', $event.target)"
            />
          </label>
        }

        <label class="filter-field">
          <span>État</span>
          <select [(ngModel)]="etatFilter" name="etat" (change)="filterEtat('etatFilter', $event.target)">
            <option value="">Tous</option>
            <option value="V">En vigueur</option>
            <option value="E">En cours</option>
            <option value="A">Annulé</option>
          </select>
        </label>

        <div class="filter-dates">
          <label class="date-field">
            <span>Date début (Du)</span>
            <input
              [(ngModel)]="fromDate"
              name="from"
              type="date"
              (change)="filterTableDate('dateCreaFilter')"
            />
          </label>
          <label class="date-field">
            <span>Date fin (Au)</span>
            <input
              [(ngModel)]="toDate"
              name="to"
              type="date"
              [min]="fromDate"
              (change)="charger()"
            />
          </label>
        </div>

        <div class="filter-actions">
          <button class="module-button" type="submit" [disabled]="loading">
            {{ loading ? 'Recherche…' : 'Rechercher' }}
          </button>
          <button class="module-button secondary" type="button" (click)="reinitialiser()" [disabled]="loading">
            Effacer
          </button>
        </div>

        @if (error) {
          <div class="notice error" role="alert">{{ error }}</div>
        }
      </form>

      <section class="results-card">
        <div class="results-heading">
          <div>
            <span class="module-kicker">RÉSULTATS</span>
            <h2>Propositions</h2>
          </div>
          <span class="result-count">{{ propositions().length }} proposition(s)</span>
        </div>

        @if (loading) {
          <div class="empty-state">Recherche en cours…</div>
        } @else if (!propositions().length) {
          <div class="empty-state">Aucune proposition ne correspond à votre recherche</div>
        } @else {
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Produit</th>
                  <th>N° proposition</th>
                  @if (showAgence()) {
                    <th>Code agence</th>
                  }
                  <th>Identifiant client</th>
                  <th>Capital</th>
                  <th>Montant prime (TND)</th>
                  <th>État</th>
                  <th>Date création</th>
                  @if (canEdit()) {
                    <th class="star-action-column">Modifier</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (proposition of pagePropositions; track proposition.nProposition) {
                  <tr class="contract-row" tabindex="0" (click)="selectedProposition = proposition; toggleExpand(proposition)" (keydown.enter)="selectedProposition = proposition; toggleExpand(proposition)">
                    <td>
                      @if (showProduitSta()) {
                        {{ getProductLabel(proposition.police?.codProdui?.libelleProduit) }}
                      } @else {
                        {{ getProductLabel(proposition.police?.codProdui?.libelleProduit) }}
                      }
                    </td>
                    <td class="et-strong">{{ proposition.nProposition }}</td>
                    @if (showAgence()) {
                      <td>{{ proposition.utilisateur?.agence?.codeAgence }}</td>
                    }
                    <td>{{ proposition.client?.identifiant }}</td>
                    <td class="numeric">{{ proposition.capital }}</td>
                    <td class="numeric">{{ getMontantPrime(proposition) }}</td>
                    <td>
                      <span class="et-badge" [class]="getEtatClass(proposition.etat)">
                        {{ getEtatLabel(proposition.etat) }}
                      </span>
                    </td>
                    <td>{{ proposition.datcreation | date:'dd/MM/yyyy' }}</td>
                    @if (canEdit()) {
                      <td class="star-action-column">
                        @if (proposition.police?.codProdui?.libelleProduit === 'TD') {
                          <a class="star-action-link star-action-view" title="Modifier la proposition"
                             [href]="getEditUrl('Devis.star', proposition)"
                             [attr.disabled]="proposition.notifie && profilCode() === 'TDST' ? true : null">
                            <i class="fa fa-pencil"></i>
                          </a>
                        }
                        @if (proposition.police?.codProdui?.libelleProduit === 'Incendie') {
                          <a class="star-action-link star-action-view" title="Modifier la proposition"
                             [href]="getEditUrl('DevisIncendie.star', proposition)"
                             [attr.disabled]="profilCode() === 'TDST' ? true : null">
                            <i class="fa fa-pencil"></i>
                          </a>
                        }
                        @if (proposition.police?.codProdui?.libelleProduit === 'UNIVERSITY') {
                          <a class="star-action-link star-action-view" title="Modifier la proposition"
                             [href]="getEditUrl('devisAvenirJeunesse.star', proposition)"
                             [attr.disabled]="profilCode() === 'TDST' ? true : null">
                            <i class="fa fa-pencil"></i>
                          </a>
                        }
                        @if (proposition.police?.codProdui?.libelleProduit === 'MultiRisque Habitation') {
                          <a class="star-action-link star-action-view" title="Modifier la proposition"
                             [href]="getEditUrl('mrh.star', proposition)"
                             [attr.disabled]="profilCode() === 'TDST' ? true : null">
                            <i class="fa fa-pencil"></i>
                          </a>
                        }
                        @if (proposition.police?.codProdui?.libelleProduit === 'Assistance voyage') {
                          <a class="star-action-link star-action-view" title="Modifier la proposition"
                             [href]="getEditUrl('assistanceVoyage', proposition)"
                             [attr.disabled]="profilCode() === 'TDST' ? true : null">
                            <i class="fa fa-pencil"></i>
                          </a>
                        }
                        @if (proposition.police?.codProdui?.libelleProduit?.includes('INVESTI') ||
                             proposition.police?.codProdui?.libelleProduit?.includes('FUTURE DREAMS')) {
                          <a class="star-action-link star-action-view" title="Modifier la proposition"
                             [href]="getEditUrl('devis_7ayya_v2.star', proposition)"
                             [attr.disabled]="profilCode() === 'TDST' ? true : null">
                            <i class="fa fa-pencil"></i>
                          </a>
                        }
                        @if (proposition.police?.codProdui?.libelleProduit === 'TLSAssistV') {
                          <a class="star-action-link star-action-view" title="Modifier la proposition"
                             [href]="getEditUrl('devis_AssistvoyageTLS.star', proposition)"
                             [attr.disabled]="profilCode() === 'TDST' ? true : null">
                            <i class="fa fa-pencil"></i>
                          </a>
                        }
                      </td>
                    }
                  </tr>

                  @if (isExpanded(proposition)) {
                    <tr class="expansion-row">
                      <td colspan="100%" class="expansion-content">
                        <div class="et-detail-wrap">

                          <div class="et-detail-title">
                            <i class="fa fa-file-text-o"></i>
                            Proposition {{ proposition.nProposition }} - {{ getProductLabel(proposition.police?.codProdui?.libelleProduit) }}
                          </div>

                          <div class="et-detail">

                            <!-- PROPOSITION -->
                            <div class="et-box">
                              <div class="et-box-title">Proposition</div>
                              <div class="et-kv"><span>N° police</span><b>{{ proposition.police?.NPolice }}</b></div>
                              <div class="et-kv"><span>N° proposition</span><b>{{ proposition.nProposition }}</b></div>
                              <div class="et-kv">
                                <span>État</span>
                                <b>
                                  <span class="et-badge" [class]="getEtatClass(proposition.etat)">
                                    {{ getEtatLabel(proposition.etat) }}
                                  </span>
                                </b>
                              </div>
                              <div class="et-kv"><span>Date début</span><b>{{ proposition.datDebut }}</b></div>
                              <div class="et-kv"><span>Date fin</span><b>{{ proposition.datFin }}</b></div>
                              @if (proposition.police?.codProdui?.libelleProduit !== 'MultiRisque Habitation') {
                                <div class="et-kv"><span>Durée</span><b>{{ proposition.duree }}</b></div>
                              }
                              @if (proposition.police?.codProdui?.libelleProduit !== 'Assistance voyage' &&
                                   proposition.police?.codProdui?.libelleProduit !== 'MultiRisque Habitation' &&
                                   proposition.police?.codProdui?.libelleProduit !== 'UNIVERSITY' &&
                                   proposition.police?.codProdui?.libelleProduit !== 'TLSAssistV' &&
                                   !isInvesti(proposition)) {
                                <div class="et-kv"><span>Capital</span><b>{{ proposition.capital }}</b></div>
                              }
                              @if (isInvesti(proposition) || isUniv(proposition)) {
                                <div class="et-kv"><span>Fractionnement</span><b>{{ getFractionnementLabel(proposition.fraPolice) }}</b></div>
                              }
                            </div>

                            <!-- CLIENT -->
                            <div class="et-box">
                              <div class="et-box-title">Client</div>
                              <div class="et-kv">
                                <span>Nom</span>
                                <b>{{ proposition.client?.nomClient }} {{ proposition.client?.prenomClient }}</b>
                              </div>
                              <div class="et-kv"><span>Identifiant</span><b>{{ proposition.client?.identifiant }}</b></div>
                            </div>

                            <!-- MONTANTS -->
                            <div class="et-box">
                              <div class="et-box-title">Montants (TND)</div>
                              @if (proposition.police?.codProdui?.libelleProduit === 'MultiRisque Habitation') {
                                <div class="et-kv"><span>Prime nette</span><b>{{ proposition.mtPrime | number:'1.3-3' }}</b></div>
                                <div class="et-kv"><span>Taxe</span><b>{{ proposition.taxe | number:'1.3-3' }}</b></div>
                                <div class="et-kv"><span>Frais du contrat</span><b>{{ proposition.cout | number:'1.3-3' }}</b></div>
                              }
                              <div class="et-kv">
                                <span>Montant prime</span>
                                <b>{{ getMontantPrime(proposition) | number:'1.3-3' }}</b>
                              </div>
                            </div>

                            <!-- RISQUE (Incendie) -->
                            @if (proposition.police?.codProdui?.libelleProduit === 'Incendie') {
                              <div class="et-box">
                                <div class="et-box-title">Risque assuré</div>
                                <div class="et-kv"><span>Adresse</span><b>{{ proposition.adresse }}</b></div>
                                <div class="et-kv"><span>Code postal</span><b>{{ proposition.codeP }}</b></div>
                                <div class="et-kv"><span>Localité</span><b>{{ proposition.localite }}</b></div>
                                <div class="et-kv"><span>Gouvernorat</span><b>{{ proposition.gouver }}</b></div>
                              </div>
                            }

                            <!-- TARIFICATION (TD) -->
                            @if (proposition.police?.codProdui?.libelleProduit === 'TD') {
                              <div class="et-box">
                                <div class="et-box-title">Tarification</div>
                                <div class="et-kv"><span>Taux prime</span><b>{{ proposition.tauxPrime }}</b></div>
                                <div class="et-kv"><span>Taux SPRIM</span><b>{{ proposition.tauxSprim }}</b></div>
                                <div class="et-kv"><span>Majoration</span><b>{{ proposition.majoration }}</b></div>
                                <div class="et-kv"><span>Taux inter</span><b>{{ proposition.tauxInter }}</b></div>
                                <div class="et-kv"><span>Franchise</span><b>{{ proposition.franchise }}</b></div>
                              </div>
                            }

                            <!-- VOYAGE -->
                            @if (isVoyage(proposition)) {
                              <div class="et-box">
                                <div class="et-box-title">Voyage</div>
                                @if (proposition.police?.codProdui?.libelleProduit === 'Assistance voyage') {
                                  <div class="et-kv"><span>Type de contrat</span><b>{{ proposition.typeAbonnement?.valTypeAbonnement }}</b></div>
                                }
                                <div class="et-kv"><span>Destination</span><b>{{ proposition.destination }}</b></div>
                                <div class="et-kv"><span>Personne à prévenir</span><b>{{ proposition.personnePrv }}</b></div>
                                <div class="et-kv"><span>Téléphone</span><b>{{ proposition.telphone }}</b></div>
                              </div>
                            }

                            <!-- UNIVERSITY -->
                            @if (isUniv(proposition)) {
                              <div class="et-box">
                                <div class="et-box-title">Bourse</div>
                                <div class="et-kv"><span>Bourse mensuelle</span><b>{{ proposition.detailAvj?.mtBourse }}</b></div>
                                <div class="et-kv"><span>Âge de service bourse</span><b>{{ proposition.detailAvj?.ageServiceBourse }}</b></div>
                                <div class="et-kv"><span>Durée de service bourse</span><b>{{ proposition.detailAvj?.dureeBourse }}</b></div>
                              </div>
                            }
                          </div>
                        </div>
                      </td>
                    </tr>
                  }
                }
              </tbody>
            </table>
          </div>

          <app-pagination
            [totalItems]="totalItems"
            [page]="page"
            [pageSize]="pageSize"
            [pageSizeOptions]="pageSizeOptions"
            (pageChange)="goToPage($event)"
            (pageSizeChange)="changePageSize($event)"
          />
        }
      </section>
    </section>
  `,
  styles: [`
    :host { display: block; }
    .module-page { display: grid; gap: 20px; }
    .module-heading { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; }
    .module-kicker { color: #809176; font-size: 9px; font-weight: 800; letter-spacing: .15em; }
    h1 { margin: 7px 0 5px; color: #17332a; font-family: Georgia, 'Times New Roman', serif; font-size: clamp(27px, 3vw, 36px); font-weight: 400; letter-spacing: -.04em; }
    .module-heading p { margin: 0; color: #849087; font-size: 12px; }
    .filter-card, .results-card { padding: 20px; border: 1px solid #e6ece5; border-radius: 12px; background: #fff; box-shadow: 0 8px 26px rgba(24,56,39,.04); }
    .filter-card { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 12px; }
    .search-input, .filter-field, .date-field { display: grid; gap: 7px; color: #637166; font-size: 10px; font-weight: 700; }
    .search-input { min-width: 240px; flex: 1; }
    .filter-field { min-width: 180px; }
    .date-field { min-width: 160px; }
    input, select { min-height: 41px; padding: 0 11px; border: 1px solid #dfe6dc; border-radius: 8px; outline: 0; color: #23392c; background: #fff; font-size: 12px; }
    input:focus, select:focus { border-color: #769354; box-shadow: 0 0 0 3px rgba(135,164,92,.14); }
    .filter-actions { display: flex; gap: 8px; }
    .module-button { min-height: 41px; padding: 0 15px; border: 0; border-radius: 8px; color: #fff; background: #1b4033; font-size: 11px; font-weight: 700; cursor: pointer; }
    .module-button:hover:not(:disabled) { background: #285643; }
    .module-button:disabled { opacity: .5; cursor: not-allowed; }
    .module-button.secondary { border: 1px solid #dfe6dc; color: #526055; background: #fff; }
    .filter-dates { display: flex; gap: 12px; }
    .results-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; }
    .results-heading h2 { margin: 5px 0 0; color: #203b2e; font-size: 15px; }
    .result-count { color: #849087; font-size: 10px; }
    .table-wrap { overflow-x: auto; }
    .data-table { width: 100%; min-width: 840px; border-collapse: collapse; text-align: left; font-size: 11px; }
    .data-table th { padding: 12px 9px; border-bottom: 1px solid #e9eee8; color: #89968b; font-size: 9px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; }
    .data-table td { padding: 12px 9px; border-bottom: 1px solid #f0f3ef; color: #526055; vertical-align: middle; }
    .data-table td strong, .data-table td small { display: block; }
    .data-table td strong { color: #3b4e40; font-weight: 700; }
    .data-table td small { margin-top: 3px; color: #929d92; font-size: 9px; }
    .data-table .numeric { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
    .contract-row { cursor: pointer; }
    .contract-row:hover, .contract-row:focus { outline: 0; background: #f7faf4; }
    .et-strong { font-weight: 700; }
    .et-badge { display: inline-flex; padding: 4px 7px; border-radius: 20px; white-space: nowrap; font-size: 9px; font-weight: 700; }
    .et-badge-ok { color: #376d43; background: #edf6e9; }
    .et-badge-warn { color: #8a641c; background: #fff4d8; }
    .et-badge-off { color: #984b3e; background: #fff0ec; }
    .star-action-column { width: 80px; text-align: center; }
    .star-action-link { color: #355a43; text-decoration: none; display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; }
    .star-action-link:hover { color: #1b4033; }
    .empty-state { padding: 36px 12px; color: #879288; text-align: center; font-size: 11px; }
    .expansion-row { background: #fafbf9; }
    .expansion-content { padding: 0 !important; border: 0 !important; }
    .et-detail-wrap { padding: 20px; }
    .et-detail-title { display: flex; align-items: center; gap: 8px; margin-bottom: 16px; color: #355a43; font-size: 13px; font-weight: 700; }
    .et-detail-title i { color: #799074; }
    .et-detail { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; }
    .et-box { border: 1px solid #e9eee8; border-radius: 8px; background: #fff; overflow: hidden; }
    .et-box-title { padding: 10px 12px; background: #f7faf4; color: #526055; font-size: 10px; font-weight: 700; border-bottom: 1px solid #e9eee8; }
    .et-kv { display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; border-bottom: 1px solid #f0f3ef; min-height: 38px; }
    .et-kv:last-child { border-bottom: 0; }
    .et-kv span { color: #89968b; font-size: 9px; }
    .et-kv b { color: #354c3c; font-size: 11px; font-weight: 700; }
    .notice { padding: 10px 12px; border-radius: 6px; font-size: 10px; margin-top: 12px; }
    .notice.error { border: 1px solid #f0d7d0; background: #fff4f0; color: #8d3529; }
    @media (max-width: 700px) {
      .filter-card { align-items: stretch; }
      .search-input, .filter-field, .date-field { min-width: 100%; }
      .filter-actions button { flex: 1; }
      .data-table { min-width: 600px; }
      .et-detail { grid-template-columns: 1fr; }
    }
  `],
  providers: []
})
export class RechercheContratsComponent implements OnInit {
  private readonly contratService = inject(ContratService);
  private readonly auth = inject(AuthService);

  // Profil issu de la session (même source que consultation.component.ts)
  readonly profilCode = computed(() => this.auth.currentUser()?.profilCode ?? '');
  readonly pageSizeOptions = [10, 20, 30, 40, 50];

  // UI visibility states
  readonly showProduitStd = computed(() => {
    const code = this.profilCode();
    return code !== 'IST' && code !== 'TDST' && code !== 'VST' &&
           code !== 'AST' && code !== 'VTST' && code !== 'HST' &&
           code !== 'HQST' && code !== 'MSTA' && code !== 'PSTA';
  });

  readonly showProduitSta = computed(() => this.profilCode() === 'MSTA' || this.profilCode() === 'PSTA');
  readonly showSociete = computed(() => {
    const code = this.profilCode();
    return code === 'IST' || code === 'AST' || code === 'TDST' ||
           code === 'VST' || code === 'ASI' || code === 'VTST' ||
           code === 'HST' || code === 'HQST' || code === 'MSTA' || code === 'PSTA';
  });

  readonly showAgence = computed(() => {
    const code = this.profilCode();
    return code === 'AST' || code === 'AS';
  });

  readonly canEdit = computed(() => this.profilCode() === 'G' || this.profilCode() === 'AA' || this.profilCode() === 'TDST');

  // Data
  readonly propositions = signal<any[]>([]);
  readonly produitsStd = signal<any[]>([]);
  readonly produitsSta = signal<any[]>([]);
  readonly listSociete = signal<any[]>([]);

  // Filters
  query = '';
  produitFilter = '';
  codeProduit = '';
  nadhesionFilter = '';
  cinFilter = '';
  codeSocieteFilter: number | null = null;
  agenceFilter = '';
  etatFilter = '';
  fromDate = '';
  toDate = '';

  loading = false;
  error = '';
  page = 1;
  pageSize = 10;
  totalItems = 0;
  selectedProposition: any = null;
  expandedProposition: any = null;

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.totalItems / this.pageSize));
  }

  get pagePropositions(): any[] {
    // For now, show all due to backend limitations
    return this.propositions();
  }

  ngOnInit(): void {
    this.loadReferenceData();
    this.charger();
  }

  loadReferenceData(): void {
    // Load produits from backend or mock data
    this.produitsStd.set([
      { idProduit: 'ASSISTANCE_VOYAGE', libelleProduit: 'Assistance voyage' },
      { idProduit: 'INCENDIE', libelleProduit: 'Incendie' },
      { idProduit: 'UNIVERSITY_INVESTI', libelleProduit: 'UNIVERSITY INVESTI' },
    ]);

    this.produitsSta.set([
      { idProduit: 'MSTA', libelleProduit: 'MSTA' },
      { idProduit: 'PSTA', libelleProduit: 'PSTA' },
    ]);

    this.listSociete.set([
      { idSociete: 1, nomSociete: 'Société 1' },
      { idSociete: 2, nomSociete: 'Société 2' },
      { idSociete: 3, nomSociete: 'Société 3' },
    ]);
  }

  charger(): void {
    this.page = 1;
    this.loadPage();
  }

  goToPage(page: number): void {
    this.page = Math.min(this.totalPages, Math.max(1, page));
    this.loadPage();
  }

  changePageSize(size: number): void {
    this.pageSize = size;
    this.page = 1;
    this.loadPage();
  }

  private loadPage(): void {
    this.loading = true;
    this.error = '';

    const statut = this.etatFromCode(this.etatFilter);
    this.contratService.rechercherPage({
      q: this.nadhesionFilter.trim() || this.query.trim() || undefined,
      produitCode: this.produitFilter || undefined,
      statut,
    }, this.page, this.pageSize).subscribe({
      next: (response) => {
        // Map ContratDto to legacy consultation format
        this.propositions.set(this.mapContratToConsultation(response.items));
        this.totalItems = response.totalItems;
        this.loading = false;
      },
      error: (error: unknown) => {
        this.error = getApiErrorMessage(error, 'Impossible de rechercher les propositions.');
        this.propositions.set([]);
        this.totalItems = 0;
        this.loading = false;
      },
    });
  }

  private mapContratToConsultation(contrats: any[]): any[] {
    return contrats.map((contrat, index) => ({
      nProposition: contrat.nPolice ? contrat.nPolice.substring(0, 8) : `PROP-${index + 1}`, // Mock logic
      nPolice: contrat.numeroPolice || contrat.numeroContrat || '',
      datDebut: contrat.dateEffet || '',
      datFin: contrat.dateEcheance || '',
      etat: this.getEtatFromContrat(contrat.statut),
      datcreation: contrat.createdAt || '',
      capital: contrat.capitalAssure || 0,
      mtPrime: contrat.primeNette || 0,
      taxe: contrat.taxes || 0,
      cout: contrat.fraisDossier || 0,
      fraPolice: contrat.fraPolice || 'P',
      duree: '',
      adresse: '',
      codeP: '',
      localite: '',
      gouver: '',
      tauxPrime: 0,
      tauxSprim: 0,
      majoration: 0,
      tauxInter: 0,
      franchise: 0,
      destination: '',
      personnePrv: '',
      telphone: '',
      typeAbonnement: { valTypeAbonnement: '' },
      detailAvj: {
        mtBourse: 0,
        ageServiceBourse: 0,
        dureeBourse: 0,
      },
      notifie: false,
      utilisateur: {
        agence: {
          codeAgence: contrat.agenceCode || '',
        },
      },
      client: {
        identifiant: '',
        nomClient: contrat.souscripteurNom || '',
        prenomClient: '',
      },
      etaPolice: contrat.statut || '',
      agelimit: '',
      txCom: '',
      libelle: contrat.produitLibelle || this.getProductLabel(contrat.produitCode),
      convention: { idConvention: '' },
      modePaye: '',
      typeTx: '',
      police: {
        NPolice: contrat.numeroPolice || '',
        codProdui: {
          idProduit: contrat.produitCode || '',
          libelleProduit: contrat.produitLibelle || this.getProductLabel(contrat.produitCode),
        },
      },
      details: contrat.details,
    }));
  }

  private etatFromCode(code: string): string | undefined {
    switch (code) {
      case 'V': return 'ACTIF';
      case 'E': return 'EN_ATTENTE_PAIEMENT';
      case 'A': return 'ANNULE';
      default: return undefined;
    }
  }

  getEtatFromContrat(statut?: string): string {
    switch (statut?.toUpperCase()) {
      case 'ACTIF': return 'V';
      case 'EN_ATTENTE_PAIEMENT': return 'E';
      case 'ANNULE': return 'A';
      case 'ECHU': return 'E';
      default: return 'V';
    }
  }

  reinitialiser(): void {
    this.query = '';
    this.produitFilter = '';
    this.codeProduit = '';
    this.nadhesionFilter = '';
    this.cinFilter = '';
    this.codeSocieteFilter = null;
    this.agenceFilter = '';
    this.etatFilter = '';
    this.fromDate = '';
    this.toDate = '';
    this.charger();
  }

  // Filtering methods
  filterEtat(className: string, event: any): void {
    const filterInput = document.querySelector('.' + className);
    if (filterInput) {
      filterInput.setAttribute('value', event.target.value);
      filterInput.dispatchEvent(new Event('keyup'));
    }
  }

  filterTable(className: string, event: any): void {
    const filterInput = document.querySelector('.' + className);
    if (filterInput) {
      filterInput.setAttribute('value', event.target.value);
      filterInput.dispatchEvent(new Event('keyup'));
    }
  }

  filterTableDate(className: string): void {
    const filterInput = document.querySelector('.' + className);
    if (filterInput) {
      filterInput.setAttribute('value', this.fromDate);
      filterInput.dispatchEvent(new Event('keyup'));
    }
  }

  // UI helper methods
  getProductLabel(code?: string): string {
    if (!code) return '';
    const product = [...this.produitsStd(), ...this.produitsSta()].find(p => p.idProduit === code);
    return product?.libelleProduit || code;
  }

  getEtatLabel(etat: string): string {
    switch (etat) {
      case 'V': return 'En vigueur';
      case 'E': return 'En cours';
      case 'A': return 'Annulé';
      default: return etat;
    }
  }

  getEtatClass(etat: string): string {
    switch (etat) {
      case 'V': return 'et-badge-ok';
      case 'E': return 'et-badge-warn';
      case 'A': return 'et-badge-off';
      default: return '';
    }
  }

  getFractionnementLabel(fraPolice?: string): string {
    switch (fraPolice) {
      case '1': case 'A': return 'Annuel';
      case '2': case 'S': return 'Semestriel';
      case '3': case 'T': return 'Trimestriel';
      case '4': case 'M': return 'Mensuel';
      case '5': case 'P': return 'Prime unique';
      default: return '';
    }
  }

  getMontantPrime(proposition: any): number {
    return proposition.mtPrime + (proposition.taxe || 0) + (proposition.cout || 0);
  }

  isInvesti(proposition: any): boolean {
    return proposition.police?.codProdui?.libelleProduit?.includes('INVESTI') || false;
  }

  isUniv(proposition: any): boolean {
    return proposition.police?.codProdui?.libelleProduit === 'UNIVERSITY' || false;
  }

  isVoyage(proposition: any): boolean {
    const libelle = proposition.police?.codProdui?.libelleProduit;
    return libelle === 'Assistance voyage' || libelle === 'TLSAssistV';
  }

  isExpanded(proposition: any): boolean {
    return this.expandedProposition?.nProposition === proposition.nProposition;
}

  toggleExpand(proposition: any): void {
    this.expandedProposition = this.isExpanded(proposition) ? null : proposition;
  }

  getEditUrl(basePath: string, proposition: any): string {
    // Construct URL based on product type
    const libelle = proposition.police?.codProdui?.libelleProduit;
    if (libelle === 'TD') return `Devis.star?faces-redirect=true`;
    if (libelle === 'Incendie') return `DevisIncendie.star?faces-redirect=true`;
    if (libelle === 'UNIVERSITY') return `devisAvenirJeunesse.star?faces-redirect=true`;
    if (libelle === 'MultiRisque Habitation') return `mrh.star?faces-redirect=true`;
    if (libelle === 'Assistance voyage') return `assistanceVoyage`;
    if (libelle?.includes('INVESTI') || libelle?.includes('FUTURE DREAMS')) return `devis_7ayya_v2.star?faces-redirect=true`;
    if (libelle === 'TLSAssistV') return `devis_AssistvoyageTLS.star?faces-redirect=true`;
    return '#';
  }

  detailFields(details?: Record<string, string | number | boolean>): Array<{ key: string; value: string | number | boolean }> {
    if (!details) return [];
    return Object.entries(details).map(([key, value]) => ({ key, value: value ?? '' }));
  }
}
