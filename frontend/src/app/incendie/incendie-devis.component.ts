import { Component, OnInit, OnDestroy, signal } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../core/services/auth.service';
import { IncendieService } from './incendie.service';
import { DevisIncendie, TypeNatureBien, TypePieceDocument } from '../types/bancassurance';
import { CommonModule } from '@angular/common';
import { getApiErrorMessage } from '../core/services/api-error';
import { IncendieParcoursService, IncDevisData } from './incendie-parcours.service';

/** Forme locale de GET /api/v1/admin/overview : chaque consommateur déclare sa propre interface, seul l'attribut `societes` est consommé ici. */
interface SocieteOverview {
  id: number;
  code: string;
}
interface AdminOverviewSocietes {
  societes: SocieteOverview[];
}

@Component({
  selector: 'app-incendie-devis',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './incendie-devis.component.html',
  styleUrl: './incendie-devis.component.css'
})
export class IncendieDevisComponent implements OnInit, OnDestroy {
  devisForm!: FormGroup;
  savedDevis: DevisIncendie | null = null;
  isLoading = false;
  submitted = false;
  /** Erreur de création du devis (notice intégrée, message harmonisé via getApiErrorMessage). */
  createError: string | null = null;

  // État pour le moteur de tarification (Réserve R1)
  moteurIndisponible = signal(false);
  tarificationResult: DevisIncendie | null = null;

  // Référentiels legacy (UI seulement - non persistés dans le schéma actuel)
  listNumplc: string[] = [];           // Polices disponibles (profil IST/ASI ou convention société)
  allGouverneras: string[] = [];       // Liste des gouvernorats
  allCodePostalByGouvernera: { code: string; localite: string }[] = []; // Codes postaux par gouvernorat
  selectedCodePostal: { code: string; localite: string } | null = null;

  // PPM rule: cod_societe === '002707PPM000' → champs durée/montant en lecture seule.
  // §9 : résolution par code EXACT de la société, source GET /api/v1/admin/overview (admin-only).
  // Jamais d'approximation numérique : PPM est vrai seulement si le code résolu est exactement '002707PPM000'.
  ppmEnResolution = signal(true);
  ppmCodeExact = signal(false);
  /** Indétermination documentée : l'endpoint admin/overview n'a pas répondu (403/404/erreur réseau).
   * Les champs restent ÉDITABLES (non-PPM par défaut, aucune fabrication) et l'utilisateur est informé. */
  ppmIndetermination: string | null = null;

  /** Date du jour au format YYYY-MM-DD pour l'attribut min du input dateEffet. */
  get todayString(): string {
    return new Date().toISOString().slice(0, 10);
  }

  typePieces = ['CIN', 'PASSEPORT'] as const;
  typeNatureBien = ['ENTREPOT_COMMERCIAL', 'HABITATION', 'LOCAL_COMMERCIAL', 'TERRAIN'] as const;

  constructor(
    private fb: FormBuilder,
    private service: IncendieService,
    private authService: AuthService,
    private http: HttpClient,
    private router: Router,
    private parcours: IncendieParcoursService
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.prefillFromClient();
    this.resolvePpmCodeExact();
  }

  /**
   * Pré-remplissage depuis l'étape 1 du parcours (IncClientData) : copie les champs
   * client réels saisis (nom/prenom/identifiant/dateNaissance/sexe/typePiece) et
   * dérive l'adresse du risque depuis l'adresse client (adrClient + localite).
   * Aucune valeur fictive : seuls les champs présents dans le parcours sont remplis.
   * CARTE_SEJOUR (étape 1) n'existe pas dans le typePiece devis (CIN/PASSEPORT) →
   * mappé sur CIN sans fabrication, écart documenté au rapport.
   */
  private prefillFromClient(): void {
    const c = this.parcours.client;
    if (!c) {
      return;
    }
    const typePiece = c.typeDoc === 'PASSEPORT' ? 'PASSEPORT' : 'CIN'; // CARTE_SEJOUR → CIN (documenté)
    const address = [c.numAdr, c.adrClient, c.localite].filter(Boolean).join(' ');
    this.devisForm.patchValue({
      typePiece,
      identifiant: c.identifiant,
      nomClient: c.nomClient,
      prenomClient: c.prenomClient,
      dateNaissance: c.datNaissance ?? '',
      sexe: c.sexe,
      adresseRisque: address || '',
      localisation: c.localite || '',
      gouvernerat: c.gouver || ''
    });
  }

  ngOnDestroy(): void {
    this.submitted = false;
  }

  /**
   * Référentiels legacy (gouvernorats, codes postaux) : l'API V3 n'expose aucun
   * endpoint référentiel gouvernorats/codes postaux. Conformément au modèle AV
   * (notice-only) et à la contrainte « ne pas remplacer les données réelles par
   * des mocks » : listes VIDES + notice d'indisponibilité — aucune liste simulée.
   * La cascade legacy gouvernorat → code postal → localité reste câblée et
   * redeviendra active dès que les référentiels seront exposés par le backend.
   */
  referentielsIndisponible = signal(true);

  /** Met à jour la liste des codes postaux quand le gouvernorat change (legacy cascade). */
  onGouvernoratChange(_event: Event): void {
    this.selectedCodePostal = null;
    this.allCodePostalByGouvernera = []; // aucun référentiel exposé par l'API V3
    this.devisForm.get('codePostalRisque')?.patchValue('', { emitEvent: false });
    this.devisForm.get('localiteRisque')?.patchValue('');
  }

  /** Met à jour la localité quand le code postal change (legacy cascade). */
  onCodePostalChange(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const code = select.value;
    const found = this.allCodePostalByGouvernera.find(c => c.code === code);
    this.selectedCodePostal = found || null;
    if (found) {
      this.devisForm.patchValue({ localiteRisque: found.localite });
    }
  }

  /** Calcule la date d'expiration = dateEffet + années + mois - 1 jour (legacy updateDuree/updateDate). */
  updateDateExpiration(): void {
    const effDate = this.devisForm.get('dateEffet')?.value;
    const nbannee = this.devisForm.get('nbannee')?.value || 0;
    const nbmois = this.devisForm.get('nbmois')?.value || 0;

    if (effDate) {
      const date = new Date(effDate);
      date.setFullYear(date.getFullYear() + nbannee);
      date.setMonth(date.getMonth() + nbmois);
      date.setDate(date.getDate() - 1); // -1 jour comme dans le legacy
      this.devisForm.patchValue({ dateExpiration: date.toISOString().slice(0, 10) });
    }
  }

  initForm(): void {
    this.devisForm = this.fb.group({
      // --- ÉCRAN LEGACY 1 : Police (numpol / listnumplc) ---
      numpol: [''],

      // --- ÉCRAN LEGACY 2 : Référence crédit + WS lookup ---
      refCredit: [''],

      // --- Identifiant client (readonly + navigation client) ---
      identifiantClient: [''],

      // --- Champs communs devis ---
      typePiece: ['CIN', [Validators.required]],
      identifiant: ['', [Validators.required, Validators.minLength(4)]],
      nomClient: ['', [Validators.required, Validators.minLength(2)]],
      prenomClient: ['', [Validators.required, Validators.minLength(2)]],
      passeport: [''],
      dateNaissance: [''],
      sexe: ['M', [Validators.required]],
      profil: [''],

      // --- Nature du bien / Localisation ---
      natureBien: ['ENTREPOT_COMMERCIAL', [Validators.required]],
      localisation: ['', [Validators.required]],
      adresseRisque: [''],
      gouvernerat: [''],
      codePostalRisque: [''],
      localiteRisque: [{ value: '', disabled: true }],

      // --- Date d'effet + Durée (nbannee/nbmois) + Date expiration ---
      dateEffet: ['', [Validators.required]],
      nbannee: [{ value: 0, disabled: false }, [Validators.required, Validators.min(0), Validators.max(99)]],
      nbmois: [{ value: 0, disabled: false }, [Validators.required, Validators.min(0), Validators.max(11)]],
      dateExpiration: [{ value: '', disabled: true }],

      // --- Montant du prêt / Capital ---
      montantPret: [{ value: 0, disabled: false }, [Validators.required, Validators.min(0.001)]],
      valeurBatie: [0, [Validators.required, Validators.min(0)]],
      valeurBiens: [0, [Validators.required, Validators.min(0)]],

      // --- Durée contrat (années) + Capital assuré + Forme contrat ---
      dureeContrat: [12, [Validators.required, Validators.min(1)]],
      capitalAssure: [100000, [Validators.required, Validators.min(1000)]],
      formeContrat: [''] // Options: PREMIERE, CONFORT, ECONOMIE
    });

    // Appliquer la règle PPM au chargement
    this.applyPpmRule();

    // Synchroniser dateEffet/nbannee/nbmois → dateExpiration
    this.devisForm.get('dateEffet')?.valueChanges.subscribe(() => this.updateDateExpiration());
    this.devisForm.get('nbannee')?.valueChanges.subscribe(() => this.updateDateExpiration());
    this.devisForm.get('nbmois')?.valueChanges.subscribe(() => this.updateDateExpiration());
  }

  /**
   * Résolution §9 du code société EXACT : PPM si et seulement si code === '002707PPM000'.
   * Source unique : GET /api/v1/admin/overview (gardé admin) → .societes[].code.
   * En cas d'échec (403/404/réseau), aucune fabrication : les champs restent éditables
   * (non-PPM par défaut) et l'indétermination est documentée à l'écran + au rapport.
   */
  private resolvePpmCodeExact(): void {
    const user = this.authService.currentUser();
    if (!user?.societeId) {
      this.ppmEnResolution.set(false);
      this.ppmIndetermination = 'Société de session introuvable : la règle PPM ne peut pas être résolue — champs éditables par défaut (non-PPM, aucune valeur inventée).';
      return;
    }
    this.http.get<AdminOverviewSocietes>('/api/v1/admin/overview').subscribe({
      next: (res) => {
        const societes = res?.societes ?? [];
        const societe = societes.find(s => s.id === user.societeId);
        if (!societe) {
          this.ppmEnResolution.set(false);
          this.ppmIndetermination = `Société (id ${user.societeId}) absente de l'annuaire admin/overview : règle PPM non résolue — champs éditables par défaut (non-PPM, aucune valeur inventée).`;
          return;
        }
        this.ppmCodeExact.set(societe.code === '002707PPM000');
        this.ppmEnResolution.set(false);
        if (this.ppmCodeExact()) {
          this.ppmIndetermination = null;
        }
        this.applyPpmRule();
      },
      error: (err) => {
        this.ppmEnResolution.set(false);
        this.ppmCodeExact.set(false);
        this.ppmIndetermination = `Réserve PPM §9 — code société non résolvable : GET /api/v1/admin/overview a répondu ${err?.status ?? 'erreur réseau'} (endpoint réservé aux profils admin). La règle PPM (code '002707PPM000') n'est pas appliquée : champs éditables par défaut. Blocage documenté au rapport CORRECTION_1_1_INCENDIE_COMPLET_RAPPORT.`;
      }
    });
  }

  /** Applique la règle PPM (cod_societe === '002707PPM000' résolu par code exact) : lecture seule sur durée/montant. */
  private applyPpmRule(): void {
    const ppm = this.ppmCodeExact();
    if (ppm) {
      this.devisForm.get('nbannee')?.disable({ emitEvent: false });
      this.devisForm.get('nbmois')?.disable({ emitEvent: false });
      this.devisForm.get('montantPret')?.disable({ emitEvent: false });
    } else {
      this.devisForm.get('nbannee')?.enable({ emitEvent: false });
      this.devisForm.get('nbmois')?.enable({ emitEvent: false });
      this.devisForm.get('montantPret')?.enable({ emitEvent: false });
    }
  }

  /**
   * WS Référence crédit (legacy rechercherRefCreditDepuisWS / GetCreditInfobyContractCode).
   * R-1 : le mock setTimeout a été SUPPRIMÉ — aucun endpoint V3 ne fournit ce service STB.
   * Conformément au modèle AV (notice-only) : aucun résultat fictif n'est affiché ni patché ;
   * le bouton WS est désactivé en permanence dans la template et l'indisponibilité est signalée.
   */
  onRechercherRefCredit(): void {
    this.createError = "Service WS STB (GetCreditInfobyContractCode) non intégré dans l'API V3 : le montant du prêt et la durée ne peuvent pas être recherchés automatiquement. Saisir les valeurs manuellement. Aucun résultat fictif n'est affiché (R-1).";
  }

  /**
   * Navigation vers la page client (legacy navigateToClientPage) :
   * ouvre réellement la page 1 du parcours Incendie séparé (/incendie/client).
   */
  navigateToClientPage(): void {
    this.router.navigate(['/incendie', 'client']);
  }

  /** Appel tarification (Réserve R1 - POST /devis/tarifier). */
  onTarifier(): void {
    this.moteurIndisponible.set(false);
    this.tarificationResult = null;
    this.createError = null;

    if (this.devisForm.invalid) {
      this.devisForm.markAllAsTouched();
      return;
    }

    const formValue = this.devisForm.value;
    const user = this.authService.currentUser();

    if (!user) {
      this.createError = 'Session utilisateur introuvable. Veuillez vous reconnecter.';
      return;
    }

    // Construire payload minimal pour tarification (incDevisCreateSchema fields + session FKs)
    const payload: DevisIncendie = {
      typePiece: formValue.typePiece,
      identifiant: formValue.identifiant,
      nomClient: formValue.nomClient,
      prenomClient: formValue.prenomClient,
      passeport: formValue.passeport,
      dateNaissance: formValue.dateNaissance,
      sexe: formValue.sexe,
      profil: formValue.profil,
      natureBien: formValue.natureBien,
      localisation: formValue.localisation,
      adresseRisque: formValue.adresseRisque,
      gouvernerat: formValue.gouvernerat,
      codePostalRisque: formValue.codePostalRisque,
      localiteRisque: formValue.localiteRisque,
      dateEffet: formValue.dateEffet,
      nbannee: formValue.nbannee,
      nbmois: formValue.nbmois,
      dateExpiration: formValue.dateExpiration,
      montantPret: formValue.montantPret,
      valeurBatie: formValue.valeurBatie,
      valeurBiens: formValue.valeurBiens,
      dureeContrat: formValue.dureeContrat,
      capitalAssure: formValue.capitalAssure,
      primeTtc: 0,
      etatSource: 'BROUILLON',
      observation: '',
      agenceId: user.agenceId,
      societeId: user.societeId,
      produitCode: 'INCENDIE'
    };

    this.isLoading = true;
    this.service.tarifier(payload).subscribe({
      next: (result) => {
        this.tarificationResult = result;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erreur tarification :', err);
        if (err.status === 501) {
          this.moteurIndisponible.set(true);
          this.createError = 'Moteur de tarification Indisponible (grilles officielles non chargées). Réserve R1 non levée.';
        } else {
          this.createError = getApiErrorMessage(err, 'Erreur lors de la tarification.');
        }
        this.isLoading = false;
      }
    });
  }

  onSubmit(): void {
    this.submitted = true;
    if (this.devisForm.invalid) {
      return;
    }

    this.isLoading = true;
    const formValue = this.devisForm.value;
    const user = this.authService.currentUser();

    if (!user) {
      this.createError = 'Session utilisateur introuvable. Veuillez vous reconnecter.';
      this.isLoading = false;
      return;
    }

    const devis: DevisIncendie = {
      typePiece: formValue.typePiece,
      identifiant: formValue.identifiant,
      nomClient: formValue.nomClient,
      prenomClient: formValue.prenomClient,
      passeport: formValue.passeport,
      dateNaissance: formValue.dateNaissance,
      sexe: formValue.sexe,
      profil: formValue.profil,
      natureBien: formValue.natureBien,
      localisation: formValue.localisation,
      adresseRisque: formValue.adresseRisque,
      gouvernerat: formValue.gouvernerat,
      codePostalRisque: formValue.codePostalRisque,
      localiteRisque: formValue.localiteRisque,
      dateEffet: formValue.dateEffet,
      nbannee: formValue.nbannee,
      nbmois: formValue.nbmois,
      dateExpiration: formValue.dateExpiration,
      montantPret: formValue.montantPret,
      valeurBatie: formValue.valeurBatie,
      valeurBiens: formValue.valeurBiens,
      dureeContrat: formValue.dureeContrat,
      capitalAssure: formValue.capitalAssure,
      primeTtc: 0,
      etatSource: 'BROUILLON',
      observation: '',
      agenceId: user.agenceId,
      societeId: user.societeId,
      produitCode: 'INCENDIE'
    };

    this.service.saveDevis(devis).subscribe({
      next: (result) => {
        this.savedDevis = result;
        this.createError = null;
        this.isLoading = false;
        // Parcours : conserve le devis créé (étape 2) pour les pages Tarif/Aliment/Contrat.
        const data: IncDevisData = {
          ...devis,
          devisId: result?.id,
          numeroPolice: result?.numeroPolice
        };
        this.parcours.setDevis(data);
        this.router.navigate(['/incendie', 'tarif']);
      },
      error: (err) => {
        console.error('Erreur lors de la création du devis :', err);
        this.createError = getApiErrorMessage(err, 'Erreur lors de la création du devis. Veuillez réessayer.');
        this.isLoading = false;
      }
    });
  }

  onReset(): void {
    this.submitted = false;
    this.createError = null;
    this.moteurIndisponible.set(false);
    this.tarificationResult = null;
    this.devisForm.reset({
      numpol: '',
      refCredit: '',
      identifiantClient: '',
      typePiece: 'CIN',
      identifiant: '',
      nomClient: '',
      prenomClient: '',
      passeport: '',
      dateNaissance: '',
      sexe: 'M',
      profil: '',
      natureBien: 'ENTREPOT_COMMERCIAL',
      localisation: '',
      adresseRisque: '',
      gouvernerat: '',
      codePostalRisque: '',
      localiteRisque: '',
      dateEffet: '',
      nbannee: 0,
      nbmois: 0,
      dateExpiration: '',
      montantPret: 0,
      valeurBatie: 0,
      valeurBiens: 0,
      dureeContrat: 12,
      capitalAssure: 100000,
      formeContrat: ''
    });
    this.applyPpmRule();
  }
}