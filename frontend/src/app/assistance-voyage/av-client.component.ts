import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { forkJoin, Subscription } from 'rxjs';
import { AvParcoursService, AvClientData } from './av-parcours.service';
import { getApiErrorMessage } from '../core/services/api-error';
import { AuthService } from '../core/services/auth.service';
import { HttpClient } from '@angular/common/http';

/**
 * Page 1 du parcours Assistance Voyage — Client / Adhésion.
 * Reproduit fidèlement clientAssistant.xhtml (formulaire client legacy).
 *
 * Navigation : Suivant → /assistance-voyage/devis ; Retour depuis Devis/Tarif → restauration.
 * Données : conservées dans AvParcoursService (mémoire + sessionStorage, survive F5).
 * Aucun identifiant codé en dur ; aucune valeur fictive.
 */
@Component({
  selector: 'app-av-client',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './av-client.component.html',
  styleUrls: ['./av-client.component.scss'],
})
export class AvClientComponent implements OnInit, OnDestroy {
  form!: FormGroup;
  submitted = false;
  loading = false;
  error: string | null = null;
  wsSearching = false;
  wsError: string | null = null;
  wsResult: string | null = null;

  /** Session utilisateur (source réelle agence/société — jamais codée en dur). */
  get userId(): string | null {
    const u = this.auth.currentUser();
    return u ? (u.matricule || u.username || null) : null;
  }

  /** Date du jour au format YYYY-MM-DD pour l'attribut max du champ date de naissance. */
  get today(): string {
    const d = new Date();
    return d.toISOString().split('T')[0];
  }

  // T6 : référentiels chargés depuis le backend — aucun tableau codé en dur.
  // GET /api/v1/referentiels/types-rue → TypeRueDto { id, code, libelle }
  // GET /api/v1/referentiels/localites → LocaliteDto { id, codePostal, ville, region }
  // Gap documenté : pas d'endpoint /gouvernorats ; le gouvernorat est dérivé des
  // régions distinctes du référentiel localites (LocaliteDto.region).
  typeVoies: { code: string; libelle: string }[] = [];
  gouvernorats: { code: string; libelle: string }[] = [];
  codePostals: { code: string; libelle: string }[] = [];
  referentielsCharge = false;
  referentielsErreur: string | null = null;

  /** Référentiel localités brut (codePostal / ville / region) — filtre les codes postaux par gouvernorat. */
  private allLocalites: { codePostal: string; ville: string; region: string }[] = [];

  private subs = new Subscription();

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private parcours: AvParcoursService,
    private auth: AuthService,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.loadReferentiels();
    // Restaure les données déjà saisies (F5 ou retour depuis Devis/Tarif)
    const saved = this.parcours.client;
    if (saved) {
      this.patchFromSaved(saved);
    }
    // Si on a un gouvernorat en valeur, on doit pré-charger les codes postaux
    if (this.form.get('gouver')!.value) {
      this.form.get('gouver')!.updateValueAndValidity();
    }
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  private initForm(): void {
    this.form = this.fb.group({
      clientStb: [false],
      typeDoc: ['', [Validators.required]],
      identifiant: ['', [Validators.required, Validators.minLength(4)]],
      ncompte: ['', [Validators.pattern('^[0-9]{20}$')]],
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
      localite: [{ value: '', disabled: false }, [Validators.required]],
      tel: ['', [Validators.required, Validators.pattern(/^[0-9]{8}$/)]],
      mail: ['', [Validators.email]],
    });

    // Client STB coché → N° compte requis + WS recherche activé
    this.form.get('clientStb')!.valueChanges.subscribe((checked) => {
      const ncompte = this.form.get('ncompte')!;
      if (checked) {
        ncompte.setValidators([Validators.required, Validators.pattern(/^[0-9]{20}$/)]);
        ncompte.enable();
      } else {
        ncompte.clearValidators();
        ncompte.setValidators([Validators.pattern(/^[0-9]{20}$/)]);
        ncompte.disable();
        ncompte.setValue('');
      }
      ncompte.updateValueAndValidity();
    });

    // Gouvernorat sélectionné → recharge code postal + localité (cascade)
    this.form.get('gouver')!.valueChanges.subscribe((val) => {
      // T6 : filtrage des codes postaux depuis le référentiel localités du backend
      // (plus de liste codée en dur) ; gouvernorat = région de LocaliteDto.
      if (val) {
        this.codePostals = this.allLocalites
          .filter((l) => l.region === val)
          .map((l) => ({ code: l.codePostal, libelle: `${l.codePostal} - ${l.ville}` }));
      } else {
        this.codePostals = [];
      }

      const cp = this.form.get('codePostal')!;
      const loc = this.form.get('localite')!;
      cp.setValue('');
      loc.setValue('');
      loc.disable();
    });

    // Code postal sélectionné → localité débloquée
    this.form.get('codePostal')!.valueChanges.subscribe((val) => {
      const loc = this.form.get('localite')!;
      if (val) {
        loc.enable();
      } else {
        loc.setValue('');
        loc.disable();
      }
    });
  }

  private patchFromSaved(data: AvClientData): void {
    // Conserver les valeurs pré-remplies si data n'a pas de valeur
    this.form.patchValue({
      clientStb: !!data.clientStb,
      typeDoc: data.typeDoc || '',
      identifiant: data.identifiant || '',
      ncompte: data.ncompte || '',
      nomClient: data.nomClient || '',
      prenomClient: data.prenomClient || '',
      dateNaissance: data.dateNaissance || '',
      profession: data.profession || '',
      sexe: data.sexe || '',
      numAdr: data.numAdr || '',
      typeVoie: data.typeVoie || '',
      adrClient: data.adrClient || '',
      gouver: data.gouver || '',
      codePostal: data.codePostal || '',
      localite: data.localite || '',
      tel: data.tel || '',
      mail: data.mail || '',
    });
    if (data.clientStb) {
      this.form.get('ncompte')!.enable();
      this.form.get('ncompte')!.setValidators([Validators.required, Validators.pattern(/^[0-9]{20}$/)]);
      this.form.get('ncompte')!.updateValueAndValidity();
    }
    // La localité est maintenant activée par défaut
    const loc = this.form.get('localite')!;
    if (loc.disabled && (data.localite || this.form.get('localite')!.value)) {
      loc.enable();
    }
  }

  /** T6 : charge les référentiels types de voie + localités depuis le backend.
   * Gouvernorats = régions distinctes du référentiel localités (aucun endpoint
   * /gouvernorats côté backend — gap documenté). */
  private loadReferentiels(): void {
    this.referentielsErreur = null;
    forkJoin([
      this.http.get<{ code: string; libelle: string }[]>('/api/v1/referentiels/types-rue'),
      this.http.get<{ codePostal: string; ville: string; region: string }[]>('/api/v1/referentiels/localites'),
    ]).subscribe({
      next: ([typesRue, localites]) => {
        this.typeVoies = (typesRue || [])
          .filter((t): t is { code: string; libelle: string } => !!t && typeof t === 'object')
          .map((t) => ({ code: String(t.code ?? ''), libelle: String(t.libelle ?? t.code ?? '') }))
          .filter((t) => t.code !== '');
        this.allLocalites = (localites || [])
          .filter((l): l is { codePostal: string; ville: string; region: string } => !!l && typeof l === 'object')
          .map((l) => ({ codePostal: String(l.codePostal ?? ''), ville: String(l.ville ?? ''), region: String(l.region ?? '') }));
        const regions = new Map<string, string>();
        for (const l of this.allLocalites) {
          if (l.region && !regions.has(l.region)) {
            regions.set(l.region, l.region);
          }
        }
        this.gouvernorats = Array.from(regions.entries())
          .sort((a, b) => a[0].localeCompare(b[0], 'fr'))
          .map(([code, libelle]) => ({ code, libelle }));
        this.referentielsCharge = true;
      },
      error: (err) => {
        this.referentielsErreur = getApiErrorMessage(err, 'Impossible de charger les référentiels (types de voie / localités).');
        this.referentielsCharge = true;
        console.error('Erreur chargement référentiels:', err);
      },
    });
  }

  /** Re-tente le chargement des référentiels après une erreur. */
  onRechargerReferentiels(): void {
    this.loadReferentiels();
  }

  /** Recherche par N° document (bouton "Rechercher") — appelle GET /api/clients/par-piece/{numeroPieceIdentite}. */
  onRechercherDocument(): void {
    this.error = null;
    const identifiant = this.form.get('identifiant')!.value;
    if (!identifiant) return;
    this.loading = true;

    this.http.get<any>(`/api/clients/par-piece/${encodeURIComponent(identifiant)}`).subscribe({
      next: (client) => {
        this.loading = false;
        if (client) {
          // Pré-remplir le formulaire avec les données du client trouvé
          this.form.patchValue({
            nomClient: client.nomComplet?.split(' ')[0] || '',
            prenomClient: client.nomComplet?.split(' ').slice(1).join(' ') || '',
            dateNaissance: '',
            profession: client.professionCode || '',
            typeVoie: client.typeRueCode || '',
            adrClient: client.adresseLigne || '',
            codePostal: client.codePostal || '',
            tel: client.telephone || '',
            mail: client.email || '',
          });
          this.error = null;
        }
      },
      error: (err) => {
        this.loading = false;
        if (err.status === 404) {
          this.error = `Aucun client trouvé avec le numéro de pièce "${identifiant}".`;
        } else {
          this.error = getApiErrorMessage(err, `Erreur lors de la recherche du client "${identifiant}".`);
        }
      }
    });
  }

  /** Recherche N° Compte via Web Service (bouton icône site web). */
  onRechercherWS(): void {
    this.wsError = null;
    this.wsResult = null;
    const ncompte = this.form.get('ncompte')!.value;
    if (!ncompte) return;
    this.wsSearching = true;
    // TODO : brancher sur assistanceVoiyageController.rechercherDepuisWS() quand disponible.
    this.wsSearching = false;
    this.wsError = `Recherche WS compte "${ncompte}" : service Web Service non branché côté backend (à implémenter).`;
  }

  onSubmit(): void {
    this.submitted = true;
    this.error = null;
    if (this.form.invalid) {
      this.error = 'Veuillez corriger les champs obligatoires avant de passer à l\'adhésion.';
      return;
    }

    const raw = this.form.getRawValue();
    const data: AvClientData = {
      clientStb: !!raw.clientStb,
      typeDoc: raw.typeDoc as 'CIN' | 'Passport' | 'CarteSejour',
      identifiant: raw.identifiant,
      ncompte: raw.clientStb ? raw.ncompte : undefined,
      nomClient: raw.nomClient,
      prenomClient: raw.prenomClient,
      dateNaissance: raw.dateNaissance,
      profession: raw.profession || undefined,
      sexe: raw.sexe as 'F' | 'M',
      numAdr: raw.numAdr || undefined,
      typeVoie: raw.typeVoie || undefined,
      adrClient: raw.adrClient,
      gouver: raw.gouver || undefined,
      codePostal: raw.codePostal || undefined,
      localite: raw.localite || undefined,
      tel: raw.tel,
      mail: raw.mail || undefined,
    };

    this.parcours.setClient(data);
    this.router.navigate(['/assistance-voyage/devis']);
  }

  onReset(): void {
    this.submitted = false;
    this.error = null;
    this.wsError = null;
    this.wsResult = null;
    this.form.reset({
      clientStb: false,
      typeDoc: '',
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
    });
    this.form.get('ncompte')!.disable();
    this.form.get('localite')!.enable();
    this.parcours.resetFrom('client');
  }
}
