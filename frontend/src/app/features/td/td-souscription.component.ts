import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { ClientService } from '../../core/services/client.service';
import { getApiErrorMessage } from '../../core/services/api-error';
import { AuthService } from '../../core/services/auth.service';
import type { RefProfession, RefTypeRue, RefLocalite } from '@shared/bancassurance';

/**
 * MIGR-01B — Page Client Temporaire Décès.
 * Reproduit le formulaire legacy `sec/td.xhtml` (même `clientBean` que le client Incendie),
 * plus le fragment `sec/ClientTd.xhtml` (Police / Taux de Prime en affichage seul).
 *
 * Données réelles uniquement :
 *  - « Rechercher » (N° Document) → GET /api/v1/clients (ClientService).
 *  - Profession / Type de voie / Gouvernorat → Code postal → Localité
 *    → GET /api/v1/referentiels (professions, typesRue, localites).
 *
 * Web Service N° Compte (legacy `assistanceVoiyageController.rechercherDepuisWS()`)
 * non intégré en V3 : bouton conservé mais désactivé, saisie manuelle 20 chiffres requise.
 *
 * Tarification BLOQUÉE (B3) : aucun endpoint /api/v1/td n'existe côté backend V3
 * (déclaration `td.service.ts` seule, aucun mount). La liste des polices et le taux de prime
 * n'ont aucune source réelle : ils restent affichés, désactivés et vides — aucune police,
 * aucun taux, aucune prime fictifs. L'enregistrement/validation de devis est empêché
 * (bouton désactivé + garde dans onSubmit). Aucun appel TdService n'est émis depuis cette page.
 * Les anciens champs Capital / Date d'effet / Durée du scaffold n'ont aucune source dans
 * les trois fichiers legacy TD examinés : ils sont retirés, pas présentés comme règles métier.
 */
@Component({
  selector: 'app-td-souscription',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  template: `
    <div class="souscription-container">
      <h3>Nouvelle Souscription - Temporaire Décès</h3>
      <p class="subtitle">Saisie des informations du client (page Legacy sec/td.xhtml) avant passage au Devis TD.</p>

      @if (error) {
        <div class="notice error" role="alert">{{ error }}</div>
      }
      @if (clientNotice) {
        <div class="notice success" role="status">{{ clientNotice }}</div>
      }
      @if (refError) {
        <div class="notice error" role="alert">{{ refError }}</div>
      }

      <div class="notice error" role="alert">
        Tarification TD BLOQUÉE : le backend <code>/api/v1/td</code> est absent en V3 (déclaration frontend seule, aucun mount).
        La liste des polices, le taux de prime et la prime globale (Legacy tarifTD.xhtml) sont indisponibles :
        aucune simulation, aucun enregistrement ni validation de devis TD n’est possible tant que le module backend
        et la grille tarifaire officielle ne sont pas disponibles. Aucune valeur fictive n’est affichée.
      </div>

      @if (!hasSession) {
        <div class="notice" role="note">
          Session utilisateur indisponible : l'agence et la société ne pourront pas être transmises au devis.
          Reconnectez-vous pour enregistrer un devis ; l'action ci-dessous est désactivée en conséquence.
        </div>
      }

      <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate class="form-grid">

        <!-- Type de document (legacy td.xhtml : CIN / Passport / CarteSejour) -->
        <label class="field">Type de document <span class="req">*</span>
          <select formControlName="typeDoc">
            <option value="CIN">CIN</option>
            <option value="Passport">Passport</option>
            <option value="CarteSejour">Carte Séjour</option>
          </select>
        </label>

        <!-- N° Document + Rechercher (GET /api/v1/clients) -->
        <div class="field-with-btn">
          <label class="field">N° Document <span class="req">*</span>
            <input type="text" formControlName="identifiant" placeholder="N° de la pièce d'identité" />
          </label>
          <button type="button" class="btn-secondary"
                  (click)="onRechercherDocument()"
                  [disabled]="loading || !form.get('identifiant')?.value">
            Rechercher
          </button>
        </div>

        @if (loading) {
          <div class="notice" role="note">Recherche client en cours…</div>
        }

        <!-- N° Compte 20 chiffres + WS (désactivé, non intégré en V3) -->
        <div class="field-with-btn">
          <label class="field">N° Compte (20 chiffres) <span class="req">*</span>
            <input type="text" formControlName="ncompte" placeholder="20 chiffres" maxlength="20" />
          </label>
          <button type="button" class="btn-secondary ws" disabled title="Recherche WS N° Compte non intégrée en V3">
            <span class="ws-icon">WS</span>
          </button>
        </div>
        <div class="notice" role="note">{{ wsNotice }}</div>

        <!-- Nom / Prénom -->
        <label class="field">Nom <span class="req">*</span>
          <input type="text" formControlName="nomClient" placeholder="NOM" maxlength="100" />
        </label>
        <label class="field">Prénom <span class="req">*</span>
          <input type="text" formControlName="prenomClient" placeholder="Prénom" maxlength="100" />
        </label>

        <!-- Date de naissance -->
        <label class="field">Date de naissance <span class="req">*</span>
          <input type="date" formControlName="dateNaissance" [max]="today" />
        </label>

        <!-- Profession (GET /api/v1/referentiels) -->
        <label class="field">Profession
          <select formControlName="profession">
            <option value="">--</option>
            @for (p of professions; track p.code) {
              <option [value]="p.code">{{ p.libelle }}</option>
            }
          </select>
          <span class="hint" *ngIf="professions.length === 0">Référentiel indisponible (aucune valeur fictive)</span>
        </label>

        <!-- Sexe -->
        <label class="field">Sexe <span class="req">*</span>
          <select formControlName="sexe">
            <option value="">--</option>
            <option value="F">Féminin</option>
            <option value="M">Masculin</option>
          </select>
        </label>

        <!-- N° Adresse -->
        <label class="field">N° Adresse
          <input type="text" formControlName="numAdr" placeholder="Numéro" maxlength="10" />
        </label>

        <!-- Type de voie (GET /api/v1/referentiels) -->
        <label class="field">Type de voie <span class="req">*</span>
          <select formControlName="typeVoie">
            <option value="">--</option>
            @for (t of typeVoies; track t.code) {
              <option [value]="t.code">{{ t.libelle }}</option>
            }
          </select>
          <span class="hint" *ngIf="typeVoies.length === 0">Référentiel indisponible (aucune valeur fictive)</span>
        </label>

        <!-- Adresse -->
        <label class="field">Adresse <span class="req">*</span>
          <input type="text" formControlName="adrClient" placeholder="Adresse" maxlength="200" />
        </label>

        <!-- Gouvernorat (cascade → Code postal → Localité) -->
        <label class="field">Gouvernorat
          <select formControlName="gouver">
            <option value="">--</option>
            @for (g of gouvernorats; track g.code) {
              <option [value]="g.code">{{ g.libelle }}</option>
            }
          </select>
          <span class="hint" *ngIf="gouvernorats.length === 0">Référentiel indisponible (aucune valeur fictive)</span>
        </label>

        <!-- Code postal -->
        <label class="field">Code postal
          <select formControlName="codePostal" [disabled]="!form.get('gouver')?.value">
            <option value="">--</option>
            @for (c of codePostals; track c.code) {
              <option [value]="c.code">{{ c.libelle }}</option>
            }
          </select>
          <span class="hint" *ngIf="!form.get('gouver')?.value">Sélectionnez d'abord un Gouvernorat</span>
        </label>

        <!-- Localité (auto-remplie, legacy disabled=true) -->
        <label class="field">Localité <span class="req">*</span>
          <input type="text" formControlName="localite" placeholder="Auto-rempli" readonly />
          <span class="hint">Rempli automatiquement depuis le Code postal</span>
        </label>

        <!-- Téléphone -->
        <label class="field">Téléphone <span class="req">*</span>
          <input type="text" formControlName="tel" placeholder="8 chiffres minimum" />
          <span class="hint">Minimum 8 chiffres</span>
        </label>

        <!-- E-mail -->
        <label class="field">E-mail
          <input type="email" formControlName="mail" placeholder="exemple@domaine.com" maxlength="200" />
        </label>

        <!-- Fragment legacy ClientTd.xhtml : Police (liste BLOQUÉE) + Taux de Prime (affichage seul, disabled legacy) -->
        <label class="field">Police
          <select formControlName="numPolice">
            <option value="">--</option>
          </select>
          <span class="hint">Liste des polices indisponible (backend TD absent) — aucune police fictive</span>
        </label>

        <label class="field">Taux de Prime
          <input type="text" formControlName="tauxPrime" placeholder="Indisponible (backend absent)" readonly />
          <span class="hint">Affichage seul (format Legacy #0.000) — saisi uniquement depuis une source réelle, jamais inventé</span>
        </label>

        <div class="prime-recap">
          <strong>Prime globale :</strong> Indisponible (backend TD absent).
          La valeur Legacy tariftdBean.primeglobal n’est affichée que si elle provient d’une source réellement disponible.
        </div>

        <div class="form-actions">
          <button type="button" class="btn-secondary" (click)="onReset()">Réinitialiser</button>
          <button type="submit" class="btn-primary"
                  [disabled]="isSubmitting || !hasSession || tarificationBloquee"
                  title="Tarification TD bloquée : backend /api/v1/td absent">
            Enregistrer le Devis TD
          </button>
        </div>

      </form>

      <footer class="td-footer">
        <small>
          Recherche client et référentiels branchés sur les endpoints réels (/api/v1/clients, /api/v1/referentiels).
          Module TD backend absent (B3) : aucun identifiant codé en dur ; aucune police, aucun taux et aucune prime fictifs.
        </small>
      </footer>
    </div>
  `,
  styles: [`
    .souscription-container { padding: 20px; max-width: 900px; }
    .subtitle { margin: 0 0 12px 0; font-size: 12px; color: #6f7e72; }
    .form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px 16px; align-items: end; }
    .field { display: flex; flex-direction: column; gap: 4px; font-size: 12px; }
    .field input, .field select { padding: 6px 8px; font-size: 12px; border: 1px solid #c9d4cb; border-radius: 6px; background: #fff; }
    .field input:disabled, .field select:disabled { background: #f2f5f3; color: #8a978e; cursor: not-allowed; }
    .field input[readonly] { background: #f7faf8; }
    .field input.ng-invalid.ng-touched, .field select.ng-invalid.ng-touched { border-color: #a14a3f; }
    .req { color: #a14a3f; }
    .hint { font-size: 10px; color: #8a978e; margin-top: 2px; }
    .field-with-btn { display: flex; gap: 8px; align-items: flex-end; }
    .field-with-btn .field { flex: 1; }
    .ws-icon { font-size: 10px; font-weight: 700; letter-spacing: 0.5px; }
    .btn-secondary.ws { min-width: 44px; }
    .prime-recap { grid-column: 1 / -1; padding: 12px; background: #e9ecef; border-radius: 4px; font-size: 1.1em; }
    .form-actions { grid-column: 1 / -1; display: flex; gap: 10px; justify-content: flex-end; margin-top: 8px; }
    .notice { padding: 8px 12px; border-radius: 6px; font-size: 12px; margin-bottom: 15px; }
    .notice.error { background: #fdecec; border: 1px solid #e0b3b0; color: #a14a3f; }
    .notice.success { background: #eef6f0; border: 1px solid #bcd8c8; color: #284b38; }
    .notice[role="note"] { background: #f4f7f5; border: 1px solid #d9e2dc; color: #5c6b60; }
    .btn-primary { background: #007bff; color: white; padding: 10px 20px; border: none; border-radius: 4px; cursor: pointer; }
    .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
    .btn-secondary { background: #6c757d; color: white; padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; }
    .btn-secondary:disabled { opacity: 0.6; cursor: not-allowed; }
    .td-footer { grid-column: 1 / -1; margin-top: 16px; padding-top: 12px; border-top: 1px solid #e4eae2; color: #8a978e; font-size: 11px; }
    @media (max-width: 640px) {
      .form-grid { grid-template-columns: 1fr; }
      .field-with-btn { flex-direction: column; }
      .form-actions { justify-content: stretch; }
      .form-actions button { flex: 1; }
    }
  `]
})
export class TdSouscriptionComponent implements OnInit, OnDestroy {
  form!: FormGroup;
  loading = false;
  isSubmitting = false;
  error: string | null = null;
  clientNotice: string | null = null;
  refError: string | null = null;

  /**
   * B3 : aucun mount /api/v1/td côté backend V3 — tarification et enregistrement de devis
   * BLOQUÉS tant que le module backend et la grille officielle TD ne sont pas disponibles.
   */
  readonly tarificationBloquee: boolean = true;

  /** Web Service N° Compte non intégré (legacy) : notice fixe, bouton désactivé. */
  wsNotice =
    'Recherche N° Compte via Web Service (legacy assistanceVoiyageController.rechercherDepuisWS) : service non intégré en V3 — saisie manuelle du N° Compte requise (20 chiffres).';

  /** Date du jour pour l'attribut max du champ date de naissance. */
  get today(): string {
    const d = new Date();
    return d.toISOString().split('T')[0];
  }

  get hasSession(): boolean {
    return this.authService.currentUser() !== null;
  }

  // === Référentiels réels (GET /api/v1/referentiels) ===
  professions: RefProfession[] = [];
  typeVoies: RefTypeRue[] = [];
  /** Gouvernorats = valeurs distinctes de `region` des localités. */
  gouvernorats: { code: string; libelle: string }[] = [];
  /** Codes postaux du gouvernorat sélectionné (distincts, triés). */
  codePostals: { code: string; libelle: string }[] = [];

  private localitesRef: RefLocalite[] = [];
  private subs = new Subscription();

  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private clientService: ClientService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.loadReferentiels();
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  private initForm(): void {
    this.form = this.fb.group({
      typeDoc: ['CIN', [Validators.required]],
      identifiant: ['', [Validators.required, Validators.minLength(4)]],
      ncompte: ['', [Validators.required, Validators.pattern(/^[0-9]{20}$/)]],
      nomClient: ['', [Validators.required, Validators.pattern(/^[a-zA-ZÀ-ú\s' ]+$/)]],
      prenomClient: ['', [Validators.required, Validators.pattern(/^[a-zA-ZÀ-ú\s' ]+$/)]],
      dateNaissance: ['', [Validators.required]],
      profession: [''],
      sexe: ['', [Validators.required]],
      numAdr: [''],
      typeVoie: ['', [Validators.required]],
      adrClient: ['', [Validators.required]],
      gouver: [''],
      codePostal: [''],
      localite: [{ value: '', disabled: true }, [Validators.required]],
      tel: ['', [Validators.required, Validators.pattern(/^[0-9]+$/), Validators.minLength(8)]],
      mail: ['', [Validators.email]],
      // Fragment ClientTd.xhtml : liste des polices sans source réelle (B3) — contrôle désactivé et vide.
      numPolice: [{ value: '', disabled: true }],
      // Taux de prime legacy disabled="true" (affichage seul) — jamais éditable, jamais inventé.
      tauxPrime: [{ value: '', disabled: true }],
    });

    // Gouvernorat (region) → recharge liste codePostal + réinitialise localité
    this.subs.add(
      this.form.get('gouver')!.valueChanges.subscribe((val) => {
        this.codePostals = this.buildCodePostals(val);
        const cp = this.form.get('codePostal')!;
        const loc = this.form.get('localite')!;
        cp.setValue('');
        loc.setValue('');
        loc.disable();
      })
    );

    // Code postal sélectionné → localité auto-remplie (readonly, legacy disabled=true)
    this.subs.add(
      this.form.get('codePostal')!.valueChanges.subscribe((val) => {
        const loc = this.form.get('localite')!;
        const code = String(val ?? '');
        const match = this.localitesRef.find((l) => l.codePostal === code);
        if (match) {
          loc.setValue(match.ville);
          loc.enable();
          loc.markAsPristine();
          loc.updateValueAndValidity({ emitEvent: false });
        } else {
          loc.setValue('');
          loc.disable();
        }
      })
    );
  }

  private buildCodePostals(region: string | null): { code: string; libelle: string }[] {
    if (!region) return [];
    const map = new Map<string, string>();
    this.localitesRef
      .filter((l) => l.region === region)
      .forEach((l) => {
        if (l.codePostal && !map.has(l.codePostal)) map.set(l.codePostal, l.ville);
      });
    return Array.from(map.entries())
      .map(([code, ville]) => ({ code, libelle: `${code} ${ville}` }))
      .sort((a, b) => a.code.localeCompare(b.code));
  }

  /** Charge les référentiels réels (professions, typesRue, localites). Aucune donnée fictive. */
  private loadReferentiels(): void {
    this.refError = null;
    this.http
      .get<{ professions: RefProfession[]; typesRue: RefTypeRue[]; localites: RefLocalite[] }>(
        '/api/v1/referentiels'
      )
      .subscribe({
        next: (r) => {
          this.professions = r.professions ?? [];
          this.typeVoies = r.typesRue ?? [];
          this.localitesRef = r.localites ?? [];
          // Gouvernorats = régions distinctes
          const regions = Array.from(
            new Set(this.localitesRef.map((l) => l.region).filter(Boolean))
          ).sort((a, b) => a.localeCompare(b));
          this.gouvernorats = regions.map((r) => ({ code: r, libelle: r }));
        },
        error: (err: unknown) => {
          this.refError = getApiErrorMessage(err, 'Référentiels indisponibles — les listes restent vides (aucune valeur fictive).');
        },
      });
  }

  /** Recherche réelle par N° Document (legacy `clientBean.rechercher()`). */
  onRechercherDocument(): void {
    this.error = null;
    this.clientNotice = null;
    const identifiant = this.form.get('identifiant')!.value;
    if (!identifiant) return;
    this.loading = true;
    this.clientService
      .rechercher(identifiant, 20)
      .subscribe({
        next: (res) => {
          this.loading = false;
          const list = res?.items ?? [];
          if (list.length === 0) {
            this.clientNotice = `Aucun client trouvé pour le N° Document « ${identifiant} ». Complétez manuellement ou créez un nouveau dossier.`;
            return;
          }
          const first = list[0];
          const nomComplet = first.nomComplet?.trim() ?? '';
          const parts = nomComplitToNomPrenom(nomComplet);
          if (parts.nom) this.form.get('nomClient')!.setValue(parts.nom);
          if (parts.prenom) this.form.get('prenomClient')!.setValue(parts.prenom);
          if (first.telephone) this.form.get('tel')!.setValue(first.telephone);
          this.clientNotice = `Client trouvé (${list.length} résultat${list.length > 1 ? 's' : ''}) — champs Nom, Prénom et Téléphone pré-remplis depuis GET /api/v1/clients.`;
        },
        error: (err: unknown) => {
          this.loading = false;
          this.error = getApiErrorMessage(err, `Recherche client « ${identifiant} » : échec de l'appel GET /api/v1/clients.`);
        },
      });
  }

  onSubmit(): void {
    this.error = null;
    this.clientNotice = null;
    // Garde BLOQUÉE (B3) : aucun appel TdService tant que /api/v1/td n'existe pas côté backend.
    // Le bouton est déjà désactivé ; cette garde couvre aussi la soumission par touche Entrée.
    if (this.tarificationBloquee) {
      this.error =
        'Tarification TD BLOQUÉE : le backend /api/v1/td est absent en V3 (déclaration frontend seule, aucun mount). Aucune simulation, aucun enregistrement ni validation de devis TD n’est possible tant que le module backend et la grille officielle ne sont pas disponibles.';
      return;
    }
    if (this.form.invalid) {
      this.error = 'Veuillez corriger les champs obligatoires avant de continuer.';
    }
  }

  onReset(): void {
    this.error = null;
    this.clientNotice = null;
    this.codePostals = [];
    this.form.reset({
      typeDoc: 'CIN',
      identifiant: '',
      ncompte: '',
      nomClient: '',
      prenomClient: '',
      dateNaissance: '',
      profession: '',
      sexe: '',
      numAdr: '',
      typeVoie: '',
      adrClient: '',
      gouver: '',
      codePostal: '',
      localite: '',
      tel: '',
      mail: '',
      numPolice: '',
      tauxPrime: '',
    });
    this.form.get('localite')!.disable();
  }
}

/** Sépare un nomComplet (legacy) en nom / prénom sur le dernier espace, sans fabricer. */
function nomComplitToNomPrenom(nomComplet: string): { nom: string; prenom: string } {
  const s = nomComplet.trim();
  if (!s) return { nom: '', prenom: '' };
  const i = s.lastIndexOf(' ');
  if (i <= 0 || i >= s.length - 1) return { nom: s, prenom: '' };
  return { nom: s.slice(0, i).trim(), prenom: s.slice(i + 1).trim() };
}
