import { Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { IncendieParcoursService, IncClientData } from './incendie-parcours.service';
import { ClientService } from '../core/services/client.service';
import { getApiErrorMessage } from '../core/services/api-error';
import type { RefProfession, RefTypeRue, RefLocalite } from '@shared/bancassurance';

/**
 * Page 1 du parcours Incendie — Client / Adhésion.
 * Reproduit fidèlement la page legacy `sec/clientInc.xhtml` (module Incendie).
 *
 * Données réelles :
 *  - Bouton « Rechercher » (N° Document) → GET /api/v1/clients (ClientService).
 *  - Profession / Type de voie / Gouvernorat → CodePostal → Localité
 *    → GET /api/v1/referentiels (professions, typesRue, localites).
 *
 * Web Service N° Compte (legacy `assistanceVoiyageController.rechercherDepuisWS()`)
 * non intégré en V3 : le bouton est conservé mais désactivé et signalé par une notice,
 * la saisie manuelle reste possible (N° Compte reste obligatoire, 20 chiffres, legacy).
 *
 * Navigation : Suivant → /incendie/devis. Données conservées dans IncendieParcoursService
 * (mémoire + sessionStorage, survive F5).
 */
@Component({
  selector: 'app-incendie-client',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './incendie-client.component.html',
  styleUrls: ['./incendie-client.component.css'],
})
export class IncendieClientComponent implements OnInit, OnDestroy {
  form!: FormGroup;
  submitted = false;
  loading = false;
  error: string | null = null;
  clientNotice: string | null = null;
  refError: string | null = null;

  /** Web Service N° Compte non intégré (legacy) : notice fixe, bouton désactivé. */
  wsNotice =
    'Recherche N° Compte via Web Service (legacy assistanceVoiyageController.rechercherDepuisWS) : service non intégré en V3 — saisie manuelle du N° Compte requise (20 chiffres).';

  /** Date du jour pour l'attribut max du champ date de naissance. */
  get today(): string {
    const d = new Date();
    return d.toISOString().split('T')[0];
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
    private router: Router,
    private http: HttpClient,
    private clientService: ClientService,
    private parcours: IncendieParcoursService
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.loadReferentiels();
    const saved = this.parcours.client;
    if (saved) {
      this.patchFromSaved(saved);
    }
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
    });

    // Gouvernorat (region) → recharge liste codePostal + réinitialise localité
    this.form.get('gouver')!.valueChanges.subscribe((val) => {
      this.codePostals = this.buildCodePostals(val);
      const cp = this.form.get('codePostal')!;
      const loc = this.form.get('localite')!;
      cp.setValue('');
      loc.setValue('');
      loc.disable();
    });

    // Code postal sélectionné → localité auto-remplie (readonly, legacy disabled=true)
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
    });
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

  private patchFromSaved(data: IncClientData): void {
    this.form.patchValue({
      typeDoc: data.typeDoc,
      identifiant: data.identifiant,
      ncompte: data.ncompte ?? '',
      nomClient: data.nomClient,
      prenomClient: data.prenomClient,
      dateNaissance: data.datNaissance ?? '',
      profession: data.profession ?? '',
      sexe: data.sexe,
      numAdr: data.numAdr ?? '',
      typeVoie: data.typeVoie ?? '',
      adrClient: data.adrClient,
      gouver: data.gouver ?? '',
      codePostal: data.codePostal ?? '',
      localite: data.localite ?? '',
      tel: data.tel,
      mail: data.mail ?? '',
    });
    if (data.localite) {
      this.form.get('localite')!.enable();
      this.form.get('localite')!.markAsPristine();
      this.form.get('localite')!.updateValueAndValidity({ emitEvent: false });
    }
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
    this.submitted = true;
    this.error = null;
    if (this.form.invalid) {
      this.error = 'Veuillez corriger les champs obligatoires avant de passer au Devis Incendie.';
      return;
    }
    const raw = this.form.getRawValue();
    const data: IncClientData = {
      typeDoc: raw.typeDoc as IncClientData['typeDoc'],
      identifiant: raw.identifiant,
      ncompte: raw.ncompte || undefined,
      nomClient: raw.nomClient,
      prenomClient: raw.prenomClient,
      datNaissance: raw.dateNaissance || undefined,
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
    this.router.navigate(['/incendie/devis']);
  }

  onReset(): void {
    this.submitted = false;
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
    });
    this.form.get('localite')!.disable();
    this.parcours.resetFrom('client');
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
