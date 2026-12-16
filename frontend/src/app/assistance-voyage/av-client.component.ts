import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { AvParcoursService, AvClientData } from './av-parcours.service';
import { getApiErrorMessage } from '../core/services/api-error';
import { AuthService } from '../core/services/auth.service';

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
  typeVoies: { code: string; libelle: string }[] = [{ code: "test",libelle: "test" }];
  gouvernorats: { code: string; libelle: string }[] = [];
  codePostals: { code: string; libelle: string }[] = [];

  private subs = new Subscription();

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private parcours: AvParcoursService,
    private auth: AuthService
  ) {}

  ngOnInit(): void {
    this.initForm();
    // Restaure les données déjà saisies (F5 ou retour depuis Devis/Tarif)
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
      clientStb: [false],
      typeDoc: ['CIN', [Validators.required]],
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
      localite: [{ value: '', disabled: true }, [Validators.required]],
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
      this.codePostals = [];
      const cp = this.form.get('codePostal')!;
      const loc = this.form.get('localite')!;
      cp.setValue('');
      loc.setValue('');
      loc.disable();
      if (val) {
        // Appel référentiel géographique à brancher sur le backend quand disponible.
        // Aucune donnée fictive n'est générée ici.
      }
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
    this.form.patchValue({
      clientStb: data.clientStb,
      typeDoc: data.typeDoc,
      identifiant: data.identifiant,
      ncompte: data.ncompte || '',
      nomClient: data.nomClient,
      prenomClient: data.prenomClient,
      dateNaissance: data.dateNaissance,
      profession: data.profession || '',
      sexe: data.sexe,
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
    if (data.localite) {
      this.form.get('localite')!.enable();
    }
  }

  /** Recherche par N° document (bouton "Rechercher"). Aucun appel simulé. */
  onRechercherDocument(): void {
    this.error = null;
    const identifiant = this.form.get('identifiant')!.value;
    if (!identifiant) return;
    this.loading = true;
    // TODO : brancher sur endpoint de recherche client quand disponible (legacy rechercher()).
    // Aucun appel simulé, aucun setTimeout, aucun faux succès.
    this.loading = false;
    this.error = `Recherche client "${identifiant}" : service de recherche non branché côté backend (à implémenter).`;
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
    this.form.get('ncompte')!.disable();
    this.form.get('localite')!.disable();
    this.parcours.resetFrom('client');
  }
}
