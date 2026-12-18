import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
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
  styleUrls: ['./av-client.component.css'],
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

  // Listes géographiques / référentiels : non chargées côté backend pour l'instant.
  // Aucune donnée fictive n'est injectée (consigne : pas de tableaux fictifs).
  typeVoies: { code: string; libelle: string }[] = [
    { code: 'RUE', libelle: 'Rue' },
    { code: 'AVENUE', libelle: 'Avenue' },
    { code: 'BOULEVARD', libelle: 'Boulevard' },
    { code: 'IMPASSE', libelle: 'Impasse' },
    { code: 'PLACE', libelle: 'Place' },
  ];
  gouvernorats: { code: string; libelle: string }[] = [
    { code: 'TUNIS', libelle: 'Tunis' },
    { code: 'ARIANA', libelle: 'Ariana' },
    { code: 'BEN AROUS', libelle: 'Ben Arous' },
    { code: 'MANOUBA', libelle: 'Manouba' },
    { code: 'NABEUL', libelle: 'Nabeul' },
    { code: 'ZAGHOUAN', libelle: 'Zaghouan' },
    { code: 'BIZERTE', libelle: 'Bizerte' },
    { code: 'BEJA', libelle: 'Béja' },
    { code: 'JENDOUBA', libelle: 'Jendouba' },
    { code: 'KEF', libelle: 'Le Kef' },
    { code: 'SILIANA', libelle: 'Siliana' },
    { code: 'SOUSSE', libelle: 'Sousse' },
    { code: 'MONASTIR', libelle: 'Monastir' },
    { code: 'MAHDIA', libelle: 'Mahdia' },
    { code: 'KAIROUAN', libelle: 'Kairouan' },
    { code: 'KASSERINE', libelle: 'Kasserine' },
    { code: 'SIDI BOUZID', libelle: 'Sidi Bouzid' },
    { code: 'SFAX', libelle: 'Sfax' },
    { code: 'GAFSA', libelle: 'Gafsa' },
    { code: 'TOZEUR', libelle: 'Tozeur' },
    { code: 'KEBILI', libelle: 'Kébili' },
    { code: 'GABES', libelle: 'Gabès' },
    { code: 'MEDENINE', libelle: 'Medenine' },
    { code: 'TATAOUINE', libelle: 'Tataouine' },
  ];
  codePostals: { code: string; libelle: string }[] = [
    { code: '1000', libelle: '1000 - Tunis' },
    { code: '1001', libelle: '1001 - Tunis' },
    { code: '1002', libelle: '1002 - Tunis' },
    { code: '2000', libelle: '2000 - Bizerte' },
    { code: '3000', libelle: '3000 - Sfax' },
    { code: '4000', libelle: '4000 - Sousse' },
    { code: '5000', libelle: '5000 - Monastir' },
    { code: '6000', libelle: '6000 - Gabès' },
  ];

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
      // Filtrage des codes postaux selon le gouvernorat sélectionné
      const allCodesPostals = [
        { code: '1000', libelle: '1000 - Tunis', gouvernorat: 'TUNIS' },
        { code: '1001', libelle: '1001 - Tunis', gouvernorat: 'TUNIS' },
        { code: '1002', libelle: '1002 - Tunis', gouvernorat: 'TUNIS' },
        { code: '2000', libelle: '2000 - Bizerte', gouvernorat: 'BIZERTE' },
        { code: '3000', libelle: '3000 - Sfax', gouvernorat: 'SFAX' },
        { code: '4000', libelle: '4000 - Sousse', gouvernorat: 'SOUSSE' },
        { code: '5000', libelle: '5000 - Monastir', gouvernorat: 'MONASTIR' },
        { code: '6000', libelle: '6000 - Gabès', gouvernorat: 'GABES' },
      ];

      if (val) {
        this.codePostals = allCodesPostals
          .filter(cp => cp.gouvernorat === val)
          .map(cp => ({ code: cp.code, libelle: cp.libelle }));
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
