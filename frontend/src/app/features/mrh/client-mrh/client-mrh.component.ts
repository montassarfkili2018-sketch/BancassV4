import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { MrhParcoursService, MrhClientData } from '../mrh-parcours.service';

/**
 * Écran 1 du parcours MRH — Client.
 * Reproduit fidèlement clientMrh.xhtml (formulaire client legacy MRH).
 *
 * Champs legacy (clientMrh.xhtml) : Type de document (CIN / Passport /
 * Carte de séjour), N° document + Recherche, N° compte (20 chiffres,
 * obligatoire), Nom / Prénom, Date de naissance, Profession, N° adresse,
 * Type de voie, Adresse, Gouvernorat / Code postal / Localité (cascade),
 * Téléphone (8 chiffres), E-mail. Boutons : Rechercher, (WS N° compte),
 * Réinitialiser, Suivant → wizard MRH.
 *
 * Navigation : Suivant → /mrh/souscription ; Retour depuis le wizard → restauration.
 * Données : conservées dans MrhParcoursService (mémoire + sessionStorage, survive F5).
 * Aucune valeur fictive ; les référentiels absents du backend restent vides.
 */
@Component({
  selector: 'app-client-mrh',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './client-mrh.component.html',
  styleUrls: ['./client-mrh.component.css'],
})
export class ClientMrhComponent implements OnInit, OnDestroy {
  form!: FormGroup;
  submitted = false;
  searching = false;
  searchError: string | null = null;
  wsSearching = false;
  wsError: string | null = null;
  submitError: string | null = null;

  /** Date du jour au format YYYY-MM-DD pour l'attribut max du champ date de naissance. */
  get today(): string {
    const d = new Date();
    return d.toISOString().split('T')[0];
  }

  // Type de document (clientMrh.xhtml) : CIN / Passport / Carte de séjour.
  typeDocs: { code: string; libelle: string }[] = [
    { code: 'CIN', libelle: 'CIN' },
    { code: 'Passport', libelle: 'Passport' },
    { code: 'CarteSejour', libelle: 'Carte de séjour' },
  ];

  // Référentiels : non chargés côté backend pour l'instant.
  // Aucune donnée fictive n'est injectée — listes volontairement vides.
  professions: { code: string; libelle: string }[] = [];
  typeVoies: { code: string; libelle: string }[] = [];
  gouvernorats: { code: string; libelle: string }[] = [];
  codePostals: { code: string; libelle: string }[] = [];

  private subs = new Subscription();

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private parcours: MrhParcoursService
  ) {}

  ngOnInit(): void {
    this.initForm();
    // Restaure les données déjà saisies (F5 ou retour depuis le wizard)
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
      nom: ['', [Validators.required, Validators.pattern(/^[a-zA-ZÀ-ú\s' ]+$/)]],
      prenom: ['', [Validators.required, Validators.pattern(/^[a-zA-ZÀ-ú\s' ]+$/)]],
      dateNaissance: ['', [Validators.required]],
      profession: [''],
      numAdr: [''],
      typeVoie: ['', [Validators.required]],
      adresse: ['', [Validators.required]],
      gouver: [''],
      codePostal: [''],
      localite: [{ value: '', disabled: true }, [Validators.required]],
      tel: ['', [Validators.required, Validators.pattern(/^[0-9]{8}$/)]],
      mail: ['', [Validators.email]],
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

  private patchFromSaved(data: MrhClientData): void {
    this.form.patchValue({
      typeDoc: data.typeDoc,
      identifiant: data.identifiant,
      ncompte: data.ncompte || '',
      nom: data.nom,
      prenom: data.prenom,
      dateNaissance: data.dateNaissance,
      profession: data.profession || '',
      numAdr: data.numAdr || '',
      typeVoie: data.typeVoie || '',
      adresse: data.adresse || '',
      gouver: data.gouver || '',
      codePostal: data.codePostal || '',
      localite: data.localite || '',
      tel: data.tel || '',
      mail: data.mail || '',
    });
    if (data.localite) {
      this.form.get('localite')!.enable();
    }
  }

  /** Recherche par N° document (bouton « Rechercher »). Aucun appel simulé. */
  onRechercherDocument(): void {
    this.searchError = null;
    const identifiant = this.form.get('identifiant')!.value;
    if (!identifiant) return;
    this.searching = true;
    // Legacy : clientBean.rechercher(). Endpoint de recherche client MRH absent du
    // backend actuel — on le signale sans simuler de résultat ni de succès.
    this.searching = false;
    this.searchError = `Recherche client n° document "${identifiant}" : service de recherche non branché côté backend (à implémenter).`;
  }

  /** Recherche N° compte via Web Service (legacy assistanceVoiyageController.rechercherDepuisWS). */
  onRechercherWS(): void {
    this.wsError = null;
    const ncompte = this.form.get('ncompte')!.value;
    if (!ncompte) return;
    this.wsSearching = true;
    // Web service bancaire non branché côté backend — on le signale sans simuler.
    this.wsSearching = false;
    this.wsError = `Recherche WS n° compte "${ncompte}" : service Web Service non branché côté backend (à implémenter).`;
  }

  /** Bouton « Suivant » : enregistre les données client puis ouvre le wizard MRH. */
  onSubmit(): void {
    this.submitted = true;
    this.submitError = null;
    if (this.form.invalid) {
      this.submitError = 'Veuillez corriger les champs obligatoires avant de passer à l\'adhésion.';
      return;
    }

    const raw = this.form.getRawValue();
    const data: MrhClientData = {
      typeDoc: raw.typeDoc as 'CIN' | 'Passport' | 'CarteSejour',
      identifiant: raw.identifiant,
      ncompte: raw.ncompte,
      nom: raw.nom,
      prenom: raw.prenom,
      dateNaissance: raw.dateNaissance,
      profession: raw.profession || undefined,
      numAdr: raw.numAdr || undefined,
      typeVoie: raw.typeVoie || undefined,
      adresse: raw.adresse,
      gouver: raw.gouver || undefined,
      codePostal: raw.codePostal || undefined,
      localite: raw.localite || undefined,
      tel: raw.tel,
      mail: raw.mail || undefined,
    };

    this.parcours.setClient(data);
    this.router.navigate(['/mrh/souscription']);
  }

  /** Bouton « Réinitialiser » (legacy clientBean.cancel) : purge le formulaire et l'état. */
  onReset(): void {
    this.submitted = false;
    this.searchError = null;
    this.wsError = null;
    this.submitError = null;
    this.form.reset({
      typeDoc: 'CIN',
      identifiant: '',
      ncompte: '',
      nom: '',
      prenom: '',
      dateNaissance: '',
      profession: '',
      numAdr: '',
      typeVoie: '',
      adresse: '',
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
