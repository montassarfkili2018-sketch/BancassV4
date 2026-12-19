import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { AvParcoursService, AvClientData, AvDevisData, R2_MOTEUR_MESSAGE } from './av-parcours.service';
import { AssistanceVoyageService } from './assistance-voyage.service';
import { getApiErrorMessage } from '../core/services/api-error';
import { AuthService, UtilisateurSession } from '../core/services/auth.service';
import { DevisAssistanceVoyage } from '../types/bancassurance';

/**
 * Page 2 du parcours Assistance Voyage — Devis / Adhésion.
 * Reproduit devis_Assistantvoyage.xhtml (formulaire devis legacy).
 *
 * Navigation : Tarifier (reste sur la page), Ajouter Assuré, Retour Client (étape 1),
 * Suivant Tarif (étape 3, même si moteur HTTP 501).
 * Données : lues/écrites via AvParcoursService (survit F5).
 * Aucun identifiant codé en dur ; aucune prime fictive.
 */
/** Police telle que renvoyée par le référentiel backend (GET /referentiels/polices → PoliceDto). */
interface PoliceRef { nPolice: string; libelle: string; }

@Component({
  selector: 'app-av-devis',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule],
  templateUrl: './av-devis.component.html',
  styleUrls: ['./av-devis.component.scss'],
})
export class AvDevisComponent implements OnInit, OnDestroy {
  form!: FormGroup;
  submitted = false;
  loading = false;
  error: string | null = null;
  tarifMoteurIndispo = false;
  tarifMessage: string | null = null;
  tarifError: string | null = null;

  /** T10 : message unifié Réserve R2 (constante partagée, identique sur les pages Devis et Tarif). */
  readonly r2Message = R2_MOTEUR_MESSAGE;

  /** Client de l'étape 1 (affichage lecture seule + identifiant client transmis). */
  client: AvClientData | null = null;

  /** Mots-clés legacy du formulaire devis. */
  couvertures = ['30000', '50000'] as const;
  typeContrats = ['INDIVIDUEL', 'FAMILLE'] as const;
  durees = [8, 16, 32, 60, 90, 365] as const;

  /** Date du jour pour l'attribut min du champ date de début (pas de date dans le passé). */
  get minDate(): string {
    const d = new Date();
    return d.toISOString().split('T')[0];
  }

  /** Polices : chargées depuis le référentiel backend (aucun libellé codé en dur). */
  polices: PoliceRef[] = [];
  policesChargees = false;
  policesErreur: string | null = null;

  /** Utilisateur de session (source réelle agence/société — jamais codée en dur). */
  get user(): UtilisateurSession | null {
    return this.auth.currentUser();
  }

  private subs = new Subscription();

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private parcours: AvParcoursService,
    private service: AssistanceVoyageService,
    private auth: AuthService,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.initForm();
    this.loadPolices();
    this.client = this.parcours.client;

    // Si client connu, pré‑remplir l'identifiant client (champ désactivé)
    if (this.client) {
      this.form.get('identifiantClient')!.setValue(this.client.identifiant);
      this.form.get('nomClient')!.setValue(this.client.nomClient);
      this.form.get('prenomClient')!.setValue(this.client.prenomClient);
      this.form.get('telephone')!.setValue(this.client.tel || '');
      this.form.get('personneAPrevenir')!.setValue(`${this.client.nomClient} ${this.client.prenomClient}`);
    }

    // Restaure les données devis si déjà saisies (F5 ou retour depuis Tarif)
    const saved = this.parcours.devis;
    if (saved) {
      this.patchFromSaved(saved);
    }

    this.recalculerDateFin();
  }

  /** Charge la liste des polices depuis le référentiel backend (PoliceDto[] : nPolice/libelle). */
  private loadPolices(): void {
    this.policesErreur = null;
    this.http.get<PoliceRef[]>('/api/v1/referentiels/polices').subscribe({
      next: (polices) => {
        this.polices = (polices || [])
          .filter((p): p is PoliceRef => !!p && typeof p === 'object')
          .map((p) => ({ nPolice: String(p.nPolice ?? ''), libelle: String(p.libelle ?? p.nPolice ?? '') }));
        this.policesChargees = true;
      },
      error: (err) => {
        this.policesErreur = getApiErrorMessage(err, 'Impossible de charger les polices.');
        this.policesChargees = true;
        console.error('Erreur chargement polices:', err);
      }
    });
  }

  /** T9 : re-tenter le chargement des polices après une erreur. */
  onRechargerPolices(): void {
    this.loadPolices();
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  private initForm(): void {
    this.form = this.fb.group({
      police: ['', [Validators.required]],
      identifiantClient: [{ value: '', disabled: true }],
      nomClient: [''],
      prenomClient: [''],
      couverture: ['', [Validators.required]],
      typeContrat: ['', [Validators.required]],
      duree: ['', [Validators.required]],
      dateDebut: ['', [Validators.required]],
      dateFin: [{ value: '', disabled: true }],
      nombrePersonne: [1, [Validators.required, Validators.min(1), Validators.max(5)]],
      destination: ['', [Validators.required]],
      personneAPrevenir: [''],
      telephone: ['', [Validators.pattern(/^[0-9]{8}$/)]],
    });

    // Type contrat → ajuste nombre personne (un seul assuré si INDIVIDUEL)
    this.form.get('typeContrat')!.valueChanges.subscribe((val) => {
      const np = this.form.get('nombrePersonne')!;
      if (val === 'INDIVIDUEL') {
        np.setValue(1);
        np.disable();
      } else {
        np.enable();
        if (!np.value || np.value < 2) np.setValue(2);
      }
    });

    // Durée → recalcule date fin à partir de date début
    this.form.get('duree')!.valueChanges.subscribe(() => this.recalculerDateFin());

    // Date début → recalcule date fin et active le champ
    this.form.get('dateDebut')!.valueChanges.subscribe((val) => {
      const df = this.form.get('dateFin')!;
      if (val) {
        df.enable();
        this.recalculerDateFin();
      } else {
        df.setValue('');
        df.disable();
      }
    });
  }

  private patchFromSaved(data: AvDevisData): void {
    this.form.patchValue({
      police: data.police || '',
      couverture: data.couverture || '',
      typeContrat: data.typeContrat || '',
      duree: data.duree ? String(data.duree) : '',
      dateDebut: data.dateDebut || '',
      dateFin: data.dateFin || '',
      nombrePersonne: data.nombrePersonne ?? 1,
      destination: data.destination || '',
      personneAPrevenir: data.personneAPrevenir || '',
      telephone: data.telephone || '',
    });
    const np = this.form.get('nombrePersonne')!;
    if ((data.typeContrat || 'INDIVIDUEL') === 'INDIVIDUEL') {
      np.setValue(1);
      np.disable();
    } else {
      np.enable();
    }
    if (data.dateDebut || this.form.get('dateDebut')!.value) {
      const df = this.form.get('dateFin')!;
      df.enable();
      this.recalculerDateFin();
    }
  }

  /** Recalcule la date de fin = date début + durée. */
  private recalculerDateFin(): void {
    const debut = this.form.get('dateDebut')!.value;
    const duree = Number(this.form.get('duree')!.value);
    const df = this.form.get('dateFin')!;
    if (!debut || !duree) return;
    const d = new Date(debut + 'T00:00:00');
    d.setDate(d.getDate() + duree);
    df.setValue(d.toISOString().split('T')[0]);
  }

  /** Retour à la fiche client (étape 1) — données conservées. */
  onRetourClient(): void {
    this.parcours.resetFrom('devis');
    this.router.navigate(['/assistance-voyage/client']);
  }

  /** Ajouter un assuré (incrémente nombre personne, reste sur la page). */
  onAjouterAssure(): void {
    const np = this.form.get('nombrePersonne')!;
    if (np.disabled) return;
    const v = Math.min((np.value || 1) + 1, 5);
    np.setValue(v);
    this.recalculerDateFin();
  }

  /** Tarifier le devis (POST /devis/tarifier). HTTP 501 → moteur indisponible, pas de prime fictive.
   * Le résultat (prime confirmée ou indisponibilité R2) est transmis à l'étape Tarif
   * via AvParcoursService.setTarif() pour que la page 3 reçoive l'état réel, sans simulation.
   * Ne verrouille pas `submitted` : les boutons Tarifier/Suivant ne sont désactivés que pendant l'appel (loading). */
  onTarifier(): void {
    this.submitted = false;
    this.tarifError = null;
    if (this.form.invalid) {
      this.tarifMessage = 'Veuillez corriger les champs obligatoires avant tarification.';
      return;
    }

    const payload = this.buildTarifPayload();
    this.loading = true;
    this.tarifMoteurIndispo = false;
    this.tarifMessage = null;

    this.service.tarifier(payload).subscribe({
      next: (result) => {
        this.loading = false;
        const prime = (result as any)?.primeTotale ?? (result as any)?.prime;
        if (prime != null) {
          this.tarifMoteurIndispo = false;
          this.tarifMessage = `Prime calculée : ${prime} TND`;
          this.parcours.setTarif({ primeTotale: Number(prime), primeCalculee: true });
        } else {
          this.tarifMoteurIndispo = true;
          this.tarifMessage = null;
          this.parcours.setTarif({
            primeCalculee: false,
            moteurIndisponible: true,
            moteurMessage: R2_MOTEUR_MESSAGE,
          });
        }
      },
      error: (err) => {
        this.loading = false;
        const e = err as { status?: number };
        if (e?.status === 501) {
          // Réserve R2 : moteur tarifaire AV indisponible (grille officielle non chargée).
          // Aucune prime fictive n’est affichée ; l’enregistrement du devis reste disponible.
          this.tarifMoteurIndispo = true;
          this.tarifMessage = null;
          this.parcours.setTarif({
            primeCalculee: false,
            moteurIndisponible: true,
            moteurMessage: R2_MOTEUR_MESSAGE,
          });
          return;
        }
        console.error('Erreur lors du calcul de la prime :', err);
        this.tarifError = getApiErrorMessage(err, 'Erreur lors du calcul de la prime. Veuillez réessayer.');
        this.parcours.setTarif({ primeCalculee: false, moteurIndisponible: false, moteurMessage: this.tarifError });
      }
    });
  }

  /** Enregistre le devis (POST /devis) puis passe à l'étape Tarif (étape 3).
   * T3 : seul le backend attribue l'identifiant (AvDevisDto.id) consommé par la page
   * Tarif (enregistrement de la proposition, impression). La navigation n'a lieu qu'en
   * cas de succès ; en échec, l'utilisateur reste sur la page avec le message d'erreur.
   * Aucune valeur inventée : les champs absents du formulaire (formule, sourceProduitLibelle)
   * transitent volontairement vides — le DTO backend AV n'impose aucune validation référentielle. */
  onSuivantTarif(): void {
    this.submitted = true;
    this.error = null;
    if (this.form.invalid) {
      this.error = 'Veuillez corriger les champs obligatoires avant de passer au tarif.';
      return;
    }

    const raw = this.form.getRawValue();
    const data: AvDevisData = {
      police: raw.police || undefined,
      couverture: (raw.couverture as '30000' | '50000') || '50000',
      typeContrat: raw.typeContrat as string,
      duree: raw.duree ? Number(raw.duree) : undefined,
      dateDebut: raw.dateDebut,
      dateFin: raw.dateFin || undefined,
      nombrePersonne: raw.nombrePersonne,
      destination: raw.destination,
      personneAPrevenir: raw.personneAPrevenir || undefined,
      telephone: raw.telephone || undefined,
    };
    // Identifiant client transmis depuis l'étape 1
    if (this.client) {
      data.identifiantClient = this.client.identifiant;
      data.nomClient = this.client.nomClient;
      data.prenomClient = this.client.prenomClient;
    }

    // Garde-fou : la fiche client (étape 1) fournit l'identifiant, le sexe et la date
    // de naissance du souscripteur — sans elle, le devis ne peut pas être enregistré.
    if (!this.client) {
      this.error = 'Fiche client manquante : complétez l\'étape 1 avant d\'enregistrer le devis.';
      return;
    }
    // Le module AV ne gère que CIN et passeport (typePiece du backend) — la carte de
    // séjour n'est pas une pièce d'identité de voyage acceptée par le module.
    const typePiece = this.client.typeDoc === 'CIN' ? 'CIN' : this.client.typeDoc === 'Passport' ? 'PASSEPORT' : null;
    if (!typePiece) {
      this.error = 'Pièce non couverte : le module Assistance Voyage n\'accepte que CIN ou passeport (carte de séjour non gérée).';
      return;
    }

    const user = this.user;
    const payload = {
      typePiece,
      identifiant: this.client.identifiant,
      nomClient: raw.nomClient,
      prenomClient: raw.prenomClient,
      dateNaissance: this.client.dateNaissance || undefined,
      sexe: this.client.sexe,
      paysDestination: raw.destination,
      // Le formulaire n'a pas de champ de formule (formule de contrat) : champ volontairement
      // omis du payload, jamais inventé — le DTO backend AV (AvDevisCreateRequest) n'impose
      // pas de formule référentielle (champ optionnel, donc absent de la requête).
      dateDepart: raw.dateDebut,
      dateRetour: raw.dateFin || '',
      dureeJours: Number(raw.duree),
      capitalAssurance: Number(raw.couverture),
      // Prime réelle uniquement (moteur tarifaire) ; 0 = non calculée (Réserve R2), jamais simulée.
      primeTotale: this.parcours.tarif?.primeTotale ?? 0,
      etatSource: 'BROUILLON',
      sourceProduitLibelle: '',
      produitCode: 'ASSISTANCE_VOYAGE',
      agenceId: user?.agenceId,
      societeId: user?.societeId,
      numeroPolice: raw.police || undefined,
      nombrePersonnes: raw.nombrePersonne,
      personneAPrevenir: raw.personneAPrevenir || undefined,
      telephone: raw.telephone || undefined,
    } as DevisAssistanceVoyage;

    this.loading = true;
    this.service.saveDevis(payload).subscribe({
      next: (saved) => {
        this.loading = false;
        data.id = saved.id;
        this.parcours.setDevis(data);
        // Transmet à l'étape Tarif l'identifiant de devis + l'état tarifaire réel
        // (prime confirmée, indisponibilité R2 ou erreur moteur) sans simulation.
        const t = this.parcours.tarif;
        this.parcours.setTarif({
          primeCalculee: t?.primeCalculee ?? false,
          ...(t?.primeTotale != null ? { primeTotale: t.primeTotale } : {}),
          ...(t?.moteurIndisponible ? { moteurIndisponible: true, moteurMessage: t.moteurMessage } : {}),
          devisId: saved.id,
          numeroPolice: raw.police || undefined,
        });
        this.router.navigate(['/assistance-voyage/tarif']);
      },
      error: (err) => {
        this.loading = false;
        this.error = getApiErrorMessage(err, 'Échec de l\'enregistrement du devis.');
      },
    });
  }

  onReset(): void {
    this.submitted = false;
    this.error = null;
    this.tarifMoteurIndispo = false;
    this.tarifMessage = null;
    this.tarifError = null;
    this.form.reset({
      police: '',
      identifiantClient: '',
      nomClient: '',
      prenomClient: '',
      couverture: '',
      typeContrat: '',
      duree: '',
      dateDebut: '',
      dateFin: '',
      nombrePersonne: 1,
      destination: '',
      personneAPrevenir: '',
      telephone: '',
    });
    const np = this.form.get('nombrePersonne')!;
    np.disable();
    np.setValue(1);
    const df = this.form.get('dateFin')!;
    df.setValue('');
    df.disable();
    this.parcours.resetFrom('devis');
  }

  private buildTarifPayload(): any {
    const f = this.form.getRawValue();
    const user = this.auth.currentUser();
    return {
      couverture: f.couverture,
      typeContrat: f.typeContrat,
      duree: f.duree,
      dateDebut: f.dateDebut,
      dateFin: f.dateFin,
      nombrePersonne: f.nombrePersonne,
      destination: f.destination,
      personneAPrevenir: f.personneAPrevenir,
      telephone: f.telephone,
      identifiantClient: f.identifiantClient,
      agenceId: user?.agenceId,
      societeId: user?.societeId ?? undefined,
    };
  }
}