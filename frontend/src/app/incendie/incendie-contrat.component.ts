import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { IncendieService } from './incendie.service';
import { IncendieParcoursService } from './incendie-parcours.service';
import { ContratIncendie, ContratIncendiePage, DevisIncendie } from '../types/bancassurance';
import { getApiErrorMessage } from '../core/services/api-error';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-incendie-contrat',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './incendie-contrat.component.html',
  styleUrl: './incendie-contrat.component.css'
})
export class IncendieContratComponent implements OnInit, OnDestroy {
  contratForm!: FormGroup;
  contratsPage: ContratIncendiePage = { contrats: [], totalItems: 0, page: 1, pageSize: 10, totalPages: 0 };
  isLoading = false;
  submitted = false;
  devisSelectionne: DevisIncendie | null = null;
  contratDetail: ContratIncendie | null = null;
  feedback = '';
  feedbackError = '';
  loadError = '';

  // ==== R-2 : recherche de devis existants, câblée sur l'endpoint réel
  // GET /api/v1/incendie/devis/page (IncendieService.getAllDevis) ====
  devisRecherche = '';
  devisResults: DevisIncendie[] = [];
  devisLoading = false;
  devisSearchError = '';
  // ==== R-2 : gabarit legacy du paginateur Contrat.xhtml (10/20/30/40/50) ====
  pageSize = 10;
  pageSizeOptions = [10, 20, 30, 40, 50];
  // ==== R-2 : nom du client de la colonne « Client » — résolution depuis le
  // devis source réel (GET /devis/{devisSourceId} : nomClient/prenomClient),
  // jamais inventé. L'API /api/v1/clients n'expose pas de recherche par id,
  // d'où le repli documenté « Indisponible » quand la résolution échoue. ====
  clientNameByDevis = new Map<number, string>();
  clientNamePending = new Set<number>();
  clientNameFailed = new Set<number>();

  statusOptions = ['VALIDE', 'REJETE'] as const;

  constructor(
    private fb: FormBuilder,
    private service: IncendieService,
    private parcours: IncendieParcoursService
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.loadContratsPage();
    // Parcours (étape 2) : si un devis a été créé dans le parcours Incendie,
    // on le présélectionne pour pré-remplir le formulaire — données réelles du
    // parcours (devisId persisté), jamais inventées.
    const devisId = this.parcours.devis?.devisId;
    if (devisId != null) {
      this.service.getDevis(devisId).subscribe({
        next: (devis) => this.onSelectDevis(devis),
        error: (err) => {
          // Devis source du parcours introuvable (ex. supprimé) : on ne
          // présélectionne rien, aucun faux remplissage.
          console.error('Impossible de présélectionner le devis du parcours :', err);
        }
      });
    }
  }

  ngOnDestroy(): void {
    this.submitted = false;
    this.clientNameByDevis.clear();
    this.clientNamePending.clear();
    this.clientNameFailed.clear();
  }

  /**
   * R-2 : nom du client de la colonne « Client » de la liste.
   * Le contrat ne porte que `clientId` (l'API /api/v1/clients n'exposant pas
   * de recherche par id) : le nom est donc résolu depuis le devis source
   * (`GET /devis/{devisSourceId}`), source de données réelle. Tant que la
   * résolution n'a pas abouti — ou a échoué — la colonne affiche
   * « Indisponible » : jamais de nom inventé ni de valeur par défaut.
   */
  clientNom(contrat: ContratIncendie): string {
    const devisId = contrat.devisSourceId;
    if (devisId != null && this.clientNameByDevis.has(devisId)) {
      const resolu = this.clientNameByDevis.get(devisId) as string;
      // Un nom résolu vide (devis sans nom/prénom client) → repli documenté.
      if (resolu) {
        return resolu;
      }
    }
    if (devisId != null && !this.clientNamePending.has(devisId) && !this.clientNameFailed.has(devisId)) {
      this.clientNamePending.add(devisId);
      this.service.getDevis(devisId).subscribe({
        next: (devis) => {
          this.clientNamePending.delete(devisId);
          const nom = (devis.nomClient || '').trim();
          const prenom = (devis.prenomClient || '').trim();
          this.clientNameByDevis.set(devisId, nom || prenom ? `${nom} ${prenom}`.trim() : '');
        },
        error: (err) => {
          console.error('Impossible de résoudre le client du contrat (devis source) :', err);
          this.clientNamePending.delete(devisId);
          this.clientNameFailed.add(devisId);
        }
      });
    }
    return 'Indisponible';
  }

  initForm(): void {
    this.contratForm = this.fb.group({
      devisSourceId: [null],
      numeroContrat: [''],
      dateSouscription: [new Date().toISOString().slice(0, 10)],
      natureBien: ['ENTREPOT_COMMERCIAL', [Validators.required]],
      localisation: ['', [Validators.required]],
      dureeContrat: [12, [Validators.required, Validators.min(1)]],
      capitalAssure: [100000, [Validators.required, Validators.min(100000)]],
      etatSource: ['VALIDE'],
      observation: ['']
    });
  }

  loadContratsPage(page: number = 1): void {
    this.isLoading = true;
    this.loadError = '';
    this.service.getAllContrats({ page, pageSize: this.pageSize }).subscribe({
      next: (result) => {
        this.contratsPage = result;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Erreur lors du chargement des contrats :', err);
        this.loadError = getApiErrorMessage(err, 'Impossible de charger les contrats. Vérifiez que le backend est démarré.');
        this.isLoading = false;
      }
    });
  }

  currentContratPage(): number {
    return this.contratsPage.page || 1;
  }

  /** R-2 : gabarit legacy du paginateur (10/20/30/40/50) — rechargement page 1. */
  onPageSizeChange(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    if (!value || value < 1) {
      return;
    }
    this.pageSize = value;
    this.loadContratsPage(1);
  }

  /**
   * R-2 : recherche de devis existants câblée sur l'endpoint réel
   * GET /api/v1/incendie/devis/page (paramètre `q`). Les résultats sont
   * sélectibles : la sélection alimente `onSelectDevis` sans fabrication.
   * Aucune valeur fictive n'est affichée en cas d'indisponibilité API.
   */
  rechercherDevis(): void {
    this.devisSearchError = '';
    const q = this.devisRecherche.trim();
    if (!q) {
      this.devisResults = [];
      this.devisLoading = false;
      return;
    }
    this.devisLoading = true;
    this.service.getAllDevis({ q, page: 1, pageSize: 20 }).subscribe({
      next: (page) => {
        this.devisResults = page.devis ?? [];
        this.devisLoading = false;
      },
      error: (err) => {
        console.error('Erreur lors de la recherche de devis :', err);
        this.devisResults = [];
        this.devisLoading = false;
        this.devisSearchError = getApiErrorMessage(err, "Recherche de devis indisponible : impossible de contacter l'API (GET /devis/page).");
      }
    });
  }

  onSelectDevis(devis: DevisIncendie): void {
    this.devisSelectionne = devis;
    this.contratForm.patchValue({
      devisSourceId: devis.id,
      numeroContrat: devis.numeroPolice,
      natureBien: devis.natureBien,
      localisation: devis.localisation,
      dureeContrat: devis.dureeContrat,
      capitalAssure: devis.capitalAssure
    });
    // Pré-alimenter la résolution de la colonne « Client » avec le devis
    // sélectionné (données réelles, jamais inventées).
    if (devis.id != null) {
      const nom = (devis.nomClient || '').trim();
      const prenom = (devis.prenomClient || '').trim();
      if (nom || prenom) {
        this.clientNameByDevis.set(devis.id, `${nom} ${prenom}`.trim());
      }
    }
    this.feedback = '';
    this.feedbackError = '';
  }

  onSubmit(): void {
    this.submitted = true;
    this.feedback = '';
    this.feedbackError = '';
    if (this.contratForm.invalid) {
      return;
    }

    // Garde : la création d'un contrat Incendie exige un devis existant avec un
    // client connu (le create schema du contrat POST /contrat exige clientId —
    // jamais inventé, jamais remplacé par 1 ; cf. rapport LOT 14.3).
    const devis = this.devisSelectionne;
    if (!devis || devis.clientId == null) {
      this.feedbackError = "Sélectionnez d'abord un devis existant ayant un client associé (recherche dans la section « Sélectionner un devis existant ») : le contrat Incendie requiert les valeurs du devis (agence, client, valeurs assurées).";
      return;
    }

    this.isLoading = true;
    const formValue = this.contratForm.value;

    const contrat: ContratIncendie = {
      id: undefined,
      // Le n° police du devis est porté par numeroPolice/numeroContrat ; le backend
      // génère le n° police du contrat s'il est absent.
      numeroPolice: formValue.numeroContrat || '',
      devisSourceId: devis.id as number,
      numeroContrat: formValue.numeroContrat || '',
      dateSouscription: formValue.dateSouscription,
      natureBien: formValue.natureBien,
      localisation: formValue.localisation,
      dureeContrat: formValue.dureeContrat,
      capitalAssure: formValue.capitalAssure,
      // Champs du create schema (POST /contrat) : valeurs assurées issues du devis.
      valeurBatie: devis.valeurBatie,
      valeurBiens: devis.valeurBiens,
      // Pas de grille tarifaire Incendie chargée (réserve R1) : 0 accepté (nonnegative).
      primeTtc: 0,
      etatSource: formValue.etatSource,
      observation: formValue.observation || undefined,
      // Clés étrangères réelles, issues du devis (lignes devis de l'API les exposent).
      agenceId: devis.agenceId,
      clientId: devis.clientId,
      produitCode: 'INCENDIE'
    };

    this.service.saveContrat(contrat).subscribe({
      next: (result) => {
        // Confirmation réelle : l'alert est remplacée par un message affichant les
        // n° générés par le backend (le backend force etatSource VALIDE et peut
        // régénérer numeroPolice).
        this.feedback = 'Contrat créé : n° contrat ' + result.numeroContrat +
          (result.numeroPolice ? ', police ' + result.numeroPolice : '') + '.';
        // Parcours (étape 5) : le contrat créé réellement est conservé dans le
        // parcours (miroir sessionStorage, survit à un F5) pour la traçabilité du
        // parcours — aucune valeur inventée, c'est le résultat renvoyé par l'API.
        this.parcours.setContrat({
          contrat: result,
          createdContratId: result.id,
          numeroPolice: result.numeroPolice
        });
        this.loadContratsPage();
        this.isLoading = false;
        this.submitted = false;
        this.contratForm.reset({
          devisSourceId: null,
          numeroContrat: '',
          dateSouscription: new Date().toISOString().slice(0, 10),
          natureBien: 'ENTREPOT_COMMERCIAL',
          localisation: '',
          dureeContrat: 12,
          capitalAssure: 100000,
          etatSource: 'VALIDE',
          observation: ''
        });
        this.devisSelectionne = null;
      },
      error: (err) => {
        console.error('Erreur lors de la création du contrat :', err);
        this.feedbackError = getApiErrorMessage(err, 'Erreur lors de la création du contrat.');
        this.isLoading = false;
      }
    });
  }

  /**
   * Mise à jour du statut d'un contrat précis (bouton de la ligne).
   * L'observation du formulaire est transmise en « commentaire » de l'API.
   */
  onUpdateStatus(contrat: ContratIncendie): void {
    this.feedback = '';
    this.feedbackError = '';
    if (contrat.id == null) {
      this.feedbackError = 'Sélectionnez d\'abord un contrat : l\'identifiant est absent (API indisponible ou ligne non chargée).';
      return;
    }
    const status = this.contratForm.value.etatSource || 'VALIDE';
    const commentaire = this.contratForm.value.observation || undefined;
    this.service.updateContratStatus(contrat.id, status, commentaire).subscribe({
      next: () => {
        this.feedback = "Statut du contrat n° " + contrat.numeroContrat + ' mis à jour (' + status + ').' ;
        this.loadContratsPage(this.currentContratPage());
      },
      error: (err) => {
        console.error('Erreur lors de la mise à jour du statut :', err);
        this.feedbackError = getApiErrorMessage(err, 'Erreur lors de la mise à jour du statut.');
      }
    });
  }

  /**
   * Détail d'un contrat (bouton « Voir ») : GET /contrat/{id}.
   * Un contrat n'est jamais présenté comme un devis.
   */
  voirContrat(contrat: ContratIncendie): void {
    this.feedbackError = '';
    if (contrat.id == null) {
      this.feedbackError = 'Identifiant du contrat absent : impossible de charger le détail.';
      return;
    }
    this.service.getContrat(contrat.id).subscribe({
      next: (detail) => {
        this.contratDetail = detail;
      },
      error: (err) => {
        console.error('Erreur lors du chargement du détail du contrat :', err);
        this.contratDetail = null;
        this.feedbackError = getApiErrorMessage(err, 'Impossible de charger le détail du contrat.');
      }
    });
  }

  onReset(): void {
    this.submitted = false;
    this.contratForm.reset({
      devisSourceId: null,
      numeroContrat: '',
      dateSouscription: new Date().toISOString().slice(0, 10),
      natureBien: 'ENTREPOT_COMMERCIAL',
      localisation: '',
      dureeContrat: 12,
      capitalAssure: 100000,
      etatSource: 'VALIDE',
      observation: ''
    });
    this.devisSelectionne = null;
    this.contratDetail = null;
    this.feedback = '';
    this.feedbackError = '';
  }
}
