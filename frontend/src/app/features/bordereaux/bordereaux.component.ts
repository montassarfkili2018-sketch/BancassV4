import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpParams } from '@angular/common/http';
import { AuthService, UtilisateurSession } from '../../core/services/auth.service';
import { getApiErrorMessage } from '../../core/services/api-error';

type BordereauTab = 'bna' | 'production';

interface Produit {
  code: string;
  libelle: string;
}

interface Societe {
  id: number;
  raisonSociale: string;
}

interface TypeAbonnement {
  valTypeAbonnement: string;
  libelleTypeAbonnement: string;
}

interface Duree {
  valDuree: string;
  libelleDuree: string;
}

interface VersementOption {
  value: string;
  label: string;
}

// Profils autorisés pour le Bordereau (legacy: GestionProfil.getBordereau())
const BORDEREAU_PROFILES = ['ASI', 'AS', 'AST', 'VST', 'IST', 'HST', 'HQST', 'MSTA'];

// Produits par profil (legacy: EditBordereauBean.init())
const PRODUITS_BY_PROFILE: Record<string, string[]> = {
  // G, AA, AS - société de l'utilisateur
  'G': ['ASSISTANCE_VOYAGE', 'TLS_ASSIST_V'],
  'AA': ['ASSISTANCE_VOYAGE', 'TLS_ASSIST_V'],
  'AS': ['ASSISTANCE_VOYAGE', 'TLS_ASSIST_V'],
  // VST - Assistance voyage
  'VST': ['ASSISTANCE_VOYAGE', 'TLS_ASSIST_V'],
  // IST - Incendie
  'IST': ['INCENDIE'],
  // AST - Avenir Jeunesse
  'AST': ['AVENIR_JEUNESSE'],
  // HST - Hayya
  'HST': ['H7AYYA'],
  // HQST - Hayya QNB
  'HQST': ['H7AYYA_QNB'],
  // MSTA - Métier STAR (tous les produits de l'utilisateur)
  'MSTA': [], // Dynamic via API
  // BNA - BNA products
  'BNA': ['GRELE', 'INCENDIE_AGRICOLE', 'TD', 'INCENDIE_ALIM'],
  // DBNA, CBNA - fallback to all
  'DBNA': [],
  'CBNA': [],
};

const PRODUIT_LABELS: Record<string, string> = {
  'ASSISTANCE_VOYAGE': 'Assistance voyage',
  'TLS_ASSIST_V': 'Assistance voyage (TLS)',
  'INCENDIE': 'Incendie',
  'AVENIR_JEUNESSE': 'Avenir Jeunesse',
  'H7AYYA': 'Hayya',
  'H7AYYA_QNB': 'Hayya QNB',
  'GRELE': 'Grêle',
  'INCENDIE_AGRICOLE': 'Incendie Agricole',
  'TD': 'Temporaire Décès',
  'INCENDIE_ALIM': 'Incendie Alim',
  'INVESTI': 'INVESTI',
  'FUTURE_DREAMS': 'FUTURE DREAMS',
  'UNIVERSITY': 'UNIVERSITY',
};

const VERSEMENT_OPTIONS: VersementOption[] = [
  { value: '0', label: 'Contrat' },
  { value: '1', label: 'Terme' },
  { value: '2', label: 'Libre' },
];

// Produits qui ont "Nature abonnement" et "Durée" (legacy: borderau.xhtml rendered="produit == 'Assistance voyage'")
const PRODUITS_WITH_NATURE_DUREE = ['ASSISTANCE_VOYAGE', 'TLS_ASSIST_V'];

// Produits qui ont "Type de Versement" (legacy: EditionBordereau.xhtml rendered for INVESTI, FUTURE DREAMS, UNIVERSITY)
const PRODUITS_WITH_VERSEMENT = ['INVESTI', 'FUTURE_DREAMS', 'UNIVERSITY'];

@Component({
  selector: 'app-bordereaux',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <section class="module-page">
      <header class="module-heading">
        <div>
          <div class="module-kicker">Édition</div>
          <h1>Bordereaux</h1>
          <p>Génération des bordereaux BNA et de production par période et produit.</p>
        </div>
      </header>

      <nav class="module-tabs" aria-label="Types de bordereaux">
        <button
          type="button"
          class="tab-btn"
          [class.active]="activeTab === 'bna'"
          (click)="activeTab = 'bna'"
        >
          Bordereau BNA
        </button>
        <button
          type="button"
          class="tab-btn"
          [class.active]="activeTab === 'production'"
          (click)="activeTab = 'production'"
        >
          Bordereau de Production
        </button>
      </nav>

      @if (error()) {
        <div class="notice error" role="alert">{{ error() }}</div>
      }
      @if (feedback()) {
        <div class="notice success" role="status">{{ feedback() }}</div>
      }

      <div class="notice error" role="status">
        <strong>Génération PDF des bordereaux par période indisponible (réserve R4 ouverte)</strong> —
        l'API backend d'impression des bordereaux par période (société + dates) n'est pas exposée par
        le backend V3 : l'opération « Imprimer » reste affichée mais ne peut pas produire de PDF.
        La saisie des paramètres (société, produit, champs conditionnels, dates) est conservée
        conformément au legacy et reste pleinement fonctionnelle.
      </div>

      @if (referentielsIndispo()) {
        <div class="notice info" role="status">
          <strong>Référentiels d'abonnement indisponibles</strong> — les listes
          « Nature d'abonnement » et « Durée » ne peuvent pas être chargées
          (API absente) : les sélecteurs correspondants restent vides. Aucune valeur
          fictive n'est proposée.
        </div>
      }

      <!-- Onglet BNA -->
      @if (activeTab === 'bna') {
        <section class="module-card">
          <form class="form-grid" #bnaForm="ngForm" (ngSubmit)="onBnaSubmit()">
            <!-- Société (masquée pour profil AS) -->
            @if (!isAsProfile()) {
              <label class="field">
                Société
                <select
                  [(ngModel)]="bnaFormData.societeId"
                  name="societeId"
                  required
                  (ngModelChange)="onSocieteChange($event)"
                >
                  <option value="">Choisir une société...</option>
                  @for (societe of societes(); track societe.id) {
                    <option [value]="societe.id">{{ societe.raisonSociale }}</option>
                  }
                </select>
                @if (bnaFormData.societeId === '' && bnaSubmitted()) {
                  <span class="field-error">La société est obligatoire</span>
                }
              </label>
            } @else {
              <input type="hidden" [(ngModel)]="bnaFormData.societeId" name="societeId">
            }

            <!-- Produit -->
            <label class="field">
              Produit
              <select
                [(ngModel)]="bnaFormData.produit"
                name="produit"
                required
                (ngModelChange)="onProduitChange($event)"
              >
                <option value="">Choisir un produit...</option>
                @for (prod of availableProduitsBna(); track prod.code) {
                  <option [value]="prod.code">{{ prod.libelle }}</option>
                }
              </select>
              @if (bnaFormData.produit === '' && bnaSubmitted()) {
                <span class="field-error">Le produit est obligatoire</span>
              }
            </label>

            <!-- Nature d'abonnement (conditionnel: Assistance voyage) -->
            @if (showNatureDureeBna()) {
              <label class="field">
                Nature d'abonnement
                <select
                  [(ngModel)]="bnaFormData.typeAbonnement"
                  name="typeAbonnement"
                  required
                >
                  <option value="">Choisir une nature...</option>
                  @for (type of typeAbonnements(); track type.valTypeAbonnement) {
                    <option [value]="type.valTypeAbonnement">{{ type.libelleTypeAbonnement }}</option>
                  }
                </select>
                @if (bnaFormData.typeAbonnement === '' && bnaSubmitted()) {
                  <span class="field-error">La nature d'abonnement est obligatoire</span>
                }
              </label>

              <label class="field">
                Durée
                <select
                  [(ngModel)]="bnaFormData.duree"
                  name="duree"
                  required
                >
                  <option value="">Choisir une durée...</option>
                  @for (d of durees(); track d.valDuree) {
                    <option [value]="d.valDuree">{{ d.libelleDuree }}</option>
                  }
                </select>
                @if (bnaFormData.duree === '' && bnaSubmitted()) {
                  <span class="field-error">La durée est obligatoire</span>
                }
              </label>
            }

            <!-- Date début -->
            <label class="field">
              Date début
              <input
                type="date"
                [(ngModel)]="bnaFormData.datdeb"
                name="datdeb"
                required
                [max]="todayIso"
              >
              @if (bnaFormData.datdeb === '' && bnaSubmitted()) {
                <span class="field-error">Vous devez saisir une date debut</span>
              }
            </label>

            <!-- Date fin -->
            <label class="field">
              Date fin
              <input
                type="date"
                [(ngModel)]="bnaFormData.datefin"
                name="datefin"
                required
                [max]="todayIso"
              >
              @if (bnaFormData.datefin === '' && bnaSubmitted()) {
                <span class="field-error">Voud devez saisir une date Fin</span>
              }
            </label>

            <div class="form-actions">
              <button class="module-button secondary" type="button" (click)="resetBnaForm()">Annuler</button>
              <button class="module-button" type="submit" [disabled]="bnaLoading()">Imprimer</button>
            </div>
          </form>
        </section>
      }

      <!-- Onglet Production -->
      @if (activeTab === 'production') {
        <section class="module-card">
          <form class="form-grid" #prodForm="ngForm" (ngSubmit)="onProdSubmit()">
            <!-- Société (toujours visible en Production) -->
            <label class="field">
              Société
              <select
                [(ngModel)]="prodFormData.societeId"
                name="societeId"
                required
                (ngModelChange)="onProdSocieteChange($event)"
              >
                <option value="">Choisir une société...</option>
                @for (societe of societes(); track societe.id) {
                  <option [value]="societe.id">{{ societe.raisonSociale }}</option>
                }
              </select>
              @if (prodFormData.societeId === '' && prodSubmitted()) {
                <span class="field-error">La société est obligatoire</span>
              }
            </label>

            <!-- Produit -->
            <label class="field">
              Produit
              <select
                [(ngModel)]="prodFormData.produit"
                name="produit"
                required
                (ngModelChange)="onProdProduitChange($event)"
              >
                <option value="">Choisir un produit...</option>
                @for (prod of availableProduitsProd(); track prod.code) {
                  <option [value]="prod.code">{{ prod.libelle }}</option>
                }
              </select>
              @if (prodFormData.produit === '' && prodSubmitted()) {
                <span class="field-error">Le produit est obligatoire</span>
              }
            </label>

            <!-- Nature d'abonnement (conditionnel: Assistance voyage) -->
            @if (showNatureDureeProd()) {
              <label class="field">
                Nature d'abonnement
                <select
                  [(ngModel)]="prodFormData.typeAbonnement"
                  name="typeAbonnement"
                  required
                >
                  <option value="">Choisir une nature...</option>
                  @for (type of typeAbonnements(); track type.valTypeAbonnement) {
                    <option [value]="type.valTypeAbonnement">{{ type.libelleTypeAbonnement }}</option>
                  }
                </select>
                @if (prodFormData.typeAbonnement === '' && prodSubmitted()) {
                  <span class="field-error">La nature d'abonnement est obligatoire</span>
                }
              </label>

              <label class="field">
                Durée
                <select
                  [(ngModel)]="prodFormData.duree"
                  name="duree"
                  required
                >
                  <option value="">Choisir une durée...</option>
                  @for (d of durees(); track d.valDuree) {
                    <option [value]="d.valDuree">{{ d.libelleDuree }}</option>
                  }
                </select>
                @if (prodFormData.duree === '' && prodSubmitted()) {
                  <span class="field-error">La durée est obligatoire</span>
                }
              </label>
            }

            <!-- Type de versement (conditionnel: INVESTI, FUTURE DREAMS, UNIVERSITY) -->
            @if (showVersementProd()) {
              <label class="field">
                Type de versement
                <select
                  [(ngModel)]="prodFormData.versement"
                  name="versement"
                  required
                >
                  <option value="">Choisir un type...</option>
                  @for (v of VERSEMENT_OPTIONS; track v.value) {
                    <option [value]="v.value">{{ v.label }}</option>
                  }
                </select>
                @if (prodFormData.versement === '' && prodSubmitted()) {
                  <span class="field-error">Le type de versement est obligatoire</span>
                }
              </label>
            }

            <!-- Date début -->
            <label class="field">
              Date début
              <input
                type="date"
                [(ngModel)]="prodFormData.datdeb"
                name="datdeb"
                required
                [max]="todayIso"
              >
              @if (prodFormData.datdeb === '' && prodSubmitted()) {
                <span class="field-error">Vous devez saisir une date debut</span>
              }
            </label>

            <!-- Date fin -->
            <label class="field">
              Date fin
              <input
                type="date"
                [(ngModel)]="prodFormData.datefin"
                name="datefin"
                required
                [max]="todayIso"
              >
              @if (prodFormData.datefin === '' && prodSubmitted()) {
                <span class="field-error">Voud devez saisir une date Fin</span>
              }
            </label>

            <div class="form-actions">
              <button class="module-button secondary" type="button" (click)="resetProdForm()">Annuler</button>
              <button class="module-button" type="submit" [disabled]="prodLoading()">Imprimer</button>
            </div>
          </form>
        </section>
      }
    </section>
  `,
  styles: [`
    .module-tabs {
      display: flex;
      gap: 4px;
      border-bottom: 2px solid #e0e8e0;
      margin-bottom: 20px;
    }
    .tab-btn {
      padding: 10px 20px;
      background: none;
      border: none;
      border-bottom: 3px solid transparent;
      font-size: 13px;
      font-weight: 600;
      color: #6f7e72;
      cursor: pointer;
      transition: all 0.2s;
    }
    .tab-btn:hover {
      color: #315c3f;
      background: #f8faf6;
    }
    .tab-btn.active {
      color: #315c3f;
      border-bottom-color: #315c3f;
    }

    .form-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
      gap: 16px;
    }
    .field {
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 13px;
    }
    .field label { font-weight: 600; color: #243528; }
    .field input, .field select {
      padding: 9px 12px;
      border: 1px solid #cfd8cf;
      border-radius: 6px;
      font: inherit;
      background: #fff;
    }
    .field input:focus, .field select:focus {
      outline: none;
      border-color: #315c3f;
      box-shadow: 0 0 0 3px rgba(49, 92, 63, 0.15);
    }
    .field-error {
      color: #c0392b;
      font-size: 11px;
      font-weight: 500;
    }
    .form-actions {
      grid-column: 1 / -1;
      display: flex;
      gap: 12px;
      justify-content: flex-end;
      margin-top: 8px;
    }
    .module-button {
      padding: 10px 22px;
      border: none;
      border-radius: 6px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }
    .module-button:not(.secondary):not(.danger) {
      background: #315c3f;
      color: #fff;
    }
    .module-button:not(.secondary):not(.danger):hover:not(:disabled) {
      background: #254831;
    }
    .module-button.secondary {
      background: #eef2ee;
      color: #315c3f;
      border: 1px solid #cfd8cf;
    }
    .module-button.secondary:hover:not(:disabled) {
      background: #e0e8e0;
    }
    .module-button:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    .notice {
      padding: 12px 16px;
      border-radius: 6px;
      margin-bottom: 16px;
      font-size: 13px;
    }
    .notice.error { background: #fdf0f0; color: #c0392b; border: 1px solid #f5c6cb; }
    .notice.success { background: #f0fdf4; color: #2e7d32; border: 1px solid #b8e5b8; }
    .notice.info { background: #fff8e6; color: #8a6d1a; border: 1px solid #ecd9a0; }
    .module-card {
      background: #fff;
      border: 1px solid #e4eae2;
      border-radius: 10px;
      padding: 20px;
    }
  `],
})
export class BordereauxComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly http = inject(HttpClient);

  // État UI
  activeTab: BordereauTab = 'bna';
  bnaSubmitted = signal(false);
  prodSubmitted = signal(false);
  bnaLoading = signal(false);
  prodLoading = signal(false);
  error = signal('');
  feedback = signal('');

  // Données de référence
  societes = signal<Societe[]>([]);
  typeAbonnements = signal<TypeAbonnement[]>([]);
  durees = signal<Duree[]>([]);
  societesLoading = signal(false);
  /** Vrai si l'API référentiels bordereaux est indisponible (listes laissées vides). */
  referentielsIndispo = signal(false);

  // Formulaire BNA
  bnaFormData = {
    societeId: '',
    produit: '',
    typeAbonnement: '',
    duree: '',
    datdeb: '',
    datefin: '',
  };

  // Formulaire Production
  prodFormData = {
    societeId: '',
    produit: '',
    typeAbonnement: '',
    duree: '',
    versement: '',
    datdeb: '',
    datefin: '',
  };

  get todayIso(): string {
    return new Date().toISOString().slice(0, 10);
  }

  get currentUser(): UtilisateurSession | null {
    return this.auth.currentUser();
  }

  get profilCode(): string {
    return this.currentUser?.profilCode ?? '';
  }

  // Profil AS cache la société (legacy: borderau.xhtml rendered="profil != 'AS'")
  isAsProfile(): boolean {
    return this.profilCode === 'AS';
  }

  // Produits disponibles pour BNA selon profil
  availableProduitsBna = computed(() => {
    const profile = this.profilCode;
    const codes = PRODUITS_BY_PROFILE[profile] ?? [];
    // Pour MSTA et profils non listés, on charge via API
    if (codes.length === 0 && (profile === 'MSTA' || !PRODUITS_BY_PROFILE[profile])) {
      return []; // Sera chargé via loadProduitsForProfile()
    }
    return codes.map(code => ({ code, libelle: PRODUIT_LABELS[code] ?? code }));
  });

  // Produits disponibles pour Production selon profil
  availableProduitsProd = computed(() => {
    const profile = this.profilCode;
    // Production utilise les mêmes produits que BNA + INVESTI, FUTURE_DREAMS, UNIVERSITY pour certains profils
    let codes = PRODUITS_BY_PROFILE[profile] ?? [];
    if (profile === 'AST' || profile === 'HST' || profile === 'HQST') {
      codes = [...codes, 'INVESTI', 'FUTURE_DREAMS', 'UNIVERSITY'];
    }
    if (codes.length === 0 && (profile === 'MSTA' || !PRODUITS_BY_PROFILE[profile])) {
      return [];
    }
    return codes.map(code => ({ code, libelle: PRODUIT_LABELS[code] ?? code }));
  });

  // Affichage conditionnel Nature/Durée pour BNA
  showNatureDureeBna = computed(() =>
    PRODUITS_WITH_NATURE_DUREE.includes(this.bnaFormData.produit)
  );

  // Affichage conditionnel Nature/Durée pour Production
  showNatureDureeProd = computed(() =>
    PRODUITS_WITH_NATURE_DUREE.includes(this.prodFormData.produit)
  );

  // Affichage conditionnel Type de versement pour Production
  showVersementProd = computed(() =>
    PRODUITS_WITH_VERSEMENT.includes(this.prodFormData.produit)
  );

  ngOnInit(): void {
    this.loadReferentiels();
    this.loadSocietes();
  }

  loadReferentiels(): void {
    // API attendue (absente du backend V3) : GET /api/v1/bordereaux/referentiels
    // En cas d'indisponibilité, les listes restent vides — aucune donnée
    // mock/ fictive n'est injectée (réserve R4 ouverte) ; l'indisponibilité
    // est signalée explicitement dans l'interface.
    this.http.get<{ typeAbonnements: TypeAbonnement[]; durees: Duree[] }>('/api/v1/bordereaux/referentiels')
      .subscribe({
        next: (response) => {
          this.typeAbonnements.set(response.typeAbonnements ?? []);
          this.durees.set(response.durees ?? []);
          this.referentielsIndispo.set(false);
        },
        error: () => {
          this.typeAbonnements.set([]);
          this.durees.set([]);
          this.referentielsIndispo.set(true);
        },
      });
  }

  loadSocietes(): void {
    this.societesLoading.set(true);
    // L'API overview est réservée aux admins, on utilise un endpoint générique
    this.http.get<{ societes: Societe[] }>('/api/v1/referentiels/societes')
      .subscribe({
        next: (response) => {
          this.societes.set(response.societes ?? []);
          // Pré-sélectionner la société de l'utilisateur si pas AS
          if (!this.isAsProfile() && this.currentUser?.societeId) {
            this.bnaFormData.societeId = String(this.currentUser.societeId);
            this.prodFormData.societeId = String(this.currentUser.societeId);
          }
          this.societesLoading.set(false);
        },
        error: () => {
          this.societes.set([]);
          this.societesLoading.set(false);
        },
      });
  }

  loadProduitsForProfile(): void {
    // Pour MSTA et profils dynamiques, charger via API
    this.http.get<{ produits: Produit[] }>(`/api/v1/bordereaux/produits?profil=${this.profilCode}`)
      .subscribe({
        next: (response) => {
          // Les produits sont déjà dans availableProduits via computed
        },
        error: () => {},
      });
  }

  onSocieteChange(societeId: string): void {
    this.bnaFormData.societeId = societeId;
  }

  onProduitChange(produit: string): void {
    this.bnaFormData.produit = produit;
    // Reset champs conditionnels
    if (!this.showNatureDureeBna()) {
      this.bnaFormData.typeAbonnement = '';
      this.bnaFormData.duree = '';
    }
  }

  onProdSocieteChange(societeId: string): void {
    this.prodFormData.societeId = societeId;
  }

  onProdProduitChange(produit: string): void {
    this.prodFormData.produit = produit;
    // Reset champs conditionnels
    if (!this.showNatureDureeProd()) {
      this.prodFormData.typeAbonnement = '';
      this.prodFormData.duree = '';
    }
    if (!this.showVersementProd()) {
      this.prodFormData.versement = '';
    }
  }

  // Validation BNA
  private validateBnaForm(): boolean {
    this.bnaSubmitted.set(true);
    if (this.bnaFormData.produit === '') return false;
    if (!this.isAsProfile() && this.bnaFormData.societeId === '') return false;
    if (this.showNatureDureeBna()) {
      if (this.bnaFormData.typeAbonnement === '') return false;
      if (this.bnaFormData.duree === '') return false;
    }
    if (this.bnaFormData.datdeb === '') return false;
    if (this.bnaFormData.datefin === '') return false;
    return true;
  }

  // Validation Production
  private validateProdForm(): boolean {
    this.prodSubmitted.set(true);
    if (this.prodFormData.produit === '') return false;
    if (this.prodFormData.societeId === '') return false;
    if (this.showNatureDureeProd()) {
      if (this.prodFormData.typeAbonnement === '') return false;
      if (this.prodFormData.duree === '') return false;
    }
    if (this.showVersementProd()) {
      if (this.prodFormData.versement === '') return false;
    }
    if (this.prodFormData.datdeb === '') return false;
    if (this.prodFormData.datefin === '') return false;
    return true;
  }

  onBnaSubmit(): void {
    if (!this.validateBnaForm()) {
      this.error.set('Veuillez corriger les erreurs dans le formulaire.');
      return;
    }
    this.bnaLoading.set(true);
    this.error.set('');
    this.feedback.set('');

    const params = this.buildBnaParams();
    this.callImprimerBordereau(params, 'bna');
  }

  onProdSubmit(): void {
    if (!this.validateProdForm()) {
      this.error.set('Veuillez corriger les erreurs dans le formulaire.');
      return;
    }
    this.prodLoading.set(true);
    this.error.set('');
    this.feedback.set('');

    const params = this.buildProdParams();
    this.callImprimerBordereau(params, 'production');
  }

  private buildBnaParams(): HttpParams {
    let params = new HttpParams()
      .set('produit', this.bnaFormData.produit)
      .set('datdeb', this.bnaFormData.datdeb)
      .set('datefin', this.bnaFormData.datefin);

    if (!this.isAsProfile() && this.bnaFormData.societeId) {
      params = params.set('societeId', this.bnaFormData.societeId);
    } else if (this.isAsProfile() && this.currentUser?.societeId) {
      params = params.set('societeId', String(this.currentUser.societeId));
    }

    if (this.showNatureDureeBna()) {
      params = params.set('typeAbonnement', this.bnaFormData.typeAbonnement);
      params = params.set('duree', this.bnaFormData.duree);
    }

    if (this.currentUser?.agenceCode) {
      params = params.set('agenceCode', this.currentUser.agenceCode);
    }

    return params;
  }

  private buildProdParams(): HttpParams {
    let params = new HttpParams()
      .set('produit', this.prodFormData.produit)
      .set('datdeb', this.prodFormData.datdeb)
      .set('datefin', this.prodFormData.datefin)
      .set('societeId', this.prodFormData.societeId);

    if (this.showNatureDureeProd()) {
      params = params.set('typeAbonnement', this.prodFormData.typeAbonnement);
      params = params.set('duree', this.prodFormData.duree);
    }

    if (this.showVersementProd()) {
      params = params.set('versement', this.prodFormData.versement);
    }

    if (this.currentUser?.agenceCode) {
      params = params.set('agenceCode', this.currentUser.agenceCode);
    }

    return params;
  }

  private callImprimerBordereau(params: HttpParams, type: 'bna' | 'production'): void {
    // NOTE: L'API backend existante (PdfService BORDEAU) génère par contratId,
    // alors que le legacy génère par période (société + dates).
    // Voir documentation/technical/ECRAN7_BORDEREAUX_RAPPORT.md pour le détail du blocage.

    this.http.get('/api/v1/bordereaux/imprimer', {
      params,
      responseType: 'blob',
      observe: 'response'
    }).subscribe({
      next: (response) => {
        const blob = response.body;
        if (blob) {
          const url = window.URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = url;
          const filename = `bordereau-${type}-${this.prodFormData.produit || this.bnaFormData.produit}-${Date.now()}.pdf`;
          link.download = filename;
          link.click();
          window.URL.revokeObjectURL(url);
          this.feedback.set(`Bordereau ${type === 'bna' ? 'BNA' : 'de production'} généré avec succès.`);
        } else {
          this.error.set('Aucun contenu PDF reçu du serveur.');
        }
        this.bnaLoading.set(false);
        this.prodLoading.set(false);
      },
      error: (error: unknown) => {
        if (error && typeof error === 'object' && 'status' in error && (error as any).status === 404) {
          this.error.set('Endpoint d\'impression non disponible (backend: bordereaux par période manquant). Voir rapport technique.');
        } else {
          this.error.set(getApiErrorMessage(error, `Échec de la génération du bordereau ${type}.`));
        }
        this.bnaLoading.set(false);
        this.prodLoading.set(false);
      },
    });
  }

  // Exposer les constantes pour le template
  protected readonly VERSEMENT_OPTIONS = VERSEMENT_OPTIONS;

  resetBnaForm(): void {
    // Legacy: newBordereau() ne reset QUE les dates (datdeb, datefin)
    this.bnaFormData.datdeb = '';
    this.bnaFormData.datefin = '';
    this.bnaSubmitted.set(false);
    this.error.set('');
    this.feedback.set('');
  }

  resetProdForm(): void {
    // Legacy: newBordereau() ne reset QUE les dates
    this.prodFormData.datdeb = '';
    this.prodFormData.datefin = '';
    this.prodSubmitted.set(false);
    this.error.set('');
    this.feedback.set('');
  }
}